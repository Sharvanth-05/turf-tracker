"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LuPanelBottomClose, LuPanelBottomOpen } from "react-icons/lu";
import { PiArrowLeftBold } from "react-icons/pi";
import BallBounceOverlay from "@/components/match/BallBounceOverlay";
import DuckOutOverlay from "@/components/match/DuckOutOverlay";
import LiveScoring from "@/components/match/LiveScoring";
import { LocationAvatar, PlayerAvatar } from "@/components/match/MatchPickers";
import MatchSetup from "@/components/match/MatchSetup";
import MatchSummary from "@/components/match/MatchSummary";
import NewBatterModal from "@/components/match/NewBatterModal";
import NewBowlerModal from "@/components/match/NewBowlerModal";
import OpeningLineupModal from "@/components/match/OpeningLineupModal";
import OverUpOverlay from "@/components/match/OverUpOverlay";
import RunOutBatterModal from "@/components/match/RunOutBatterModal";
import WicketTypeModal from "@/components/match/WicketTypeModal";
import {
  loadLiveMatchSnapshot,
  saveLiveMatchSnapshot,
  useLiveMatch,
} from "@/components/providers/LiveMatchProvider";
import HoldDeleteModal, {
  downloadJsonFile,
  slugifyFilename,
  vibrate,
} from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import {
  computeInnings,
  formatOvers,
  getBowlerOverMap,
  getCurrentOverBalls,
  getPreviousOverBowlerIds,
  mergePlayerPerformances,
} from "@/helpers/matchUtils";
import {
  addMatch,
  deleteMatch,
  exportMatchData,
  getDefaultLocationId,
  getLastTeams,
  getLocations,
  getMatches,
  getPlayers,
  saveLastTeams,
} from "@/helpers/storage";

const HOLD_DECLARE_MS = 5000;

function HoldDeclareButton({
  label,
  teamName,
  captain,
  variant = "give",
  onComplete,
}) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const completedRef = useRef(false);

  const cancelHold = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
    completedRef.current = false;
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startHold = (e) => {
    e.preventDefault();
    if (holding) return;
    vibrate(10);
    setHolding(true);
    completedRef.current = false;
    startRef.current = performance.now();

    const tick = (now) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / HOLD_DECLARE_MS);
      setProgress(pct);
      if (pct >= 1) {
        if (!completedRef.current) {
          completedRef.current = true;
          vibrate([25, 20, 40]);
          setHolding(false);
          setProgress(0);
          onComplete();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const remainingSec = Math.max(
    1,
    Math.ceil(((1 - progress) * HOLD_DECLARE_MS) / 1000),
  );
  const isGive = variant === "give";

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative flex select-none flex-col items-center justify-center overflow-hidden rounded-xl border px-2 py-2.5 text-center transition-transform active:scale-[0.98] ${
        isGive
          ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300"
          : "border-lime-300 bg-lime-400/90 text-lime-950 dark:border-lime-600 dark:bg-lime-400 dark:text-lime-950"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 transition-none ${
          isGive
            ? "bg-red-500/25 dark:bg-red-400/30"
            : "bg-lime-700/25 dark:bg-lime-900/25"
        }`}
        style={{ width: `${progress * 100}%` }}
      />
      <span className="relative z-10 text-xs font-black">{label}</span>
      <span className="relative z-10 mt-1 flex max-w-full items-center gap-1.5">
        {captain && <PlayerAvatar player={captain} size="size-5" />}
        <span className="truncate text-[10px] font-bold">{teamName}</span>
      </span>
      <span className="relative z-10 mt-1 text-[9px] font-semibold uppercase tracking-wide opacity-75">
        {holding ? `Hold ${remainingSec}s…` : "Hold 5s"}
      </span>
    </button>
  );
}

export default function Match() {
  const {
    setIsMatchLive,
    isFooterHidden,
    setIsFooterHidden,
    toggleFooter,
    requestNavigate,
  } = useLiveMatch();
  const [hydrated, setHydrated] = useState(false);
  const [players, setPlayers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [previousMatch, setPreviousMatch] = useState(null);

  // Phase: "setup" | "scoring" | "summary"
  const [phase, setPhase] = useState("setup");

  // Setup state
  const [locationId, setLocationId] = useState("");
  const [timeSlot, setTimeSlot] = useState("AFTER_6PM");
  const [captainAId, setCaptainAId] = useState("");
  const [captainBId, setCaptainBId] = useState("");
  const [jokerId, setJokerId] = useState("");
  const [sideAIds, setSideAIds] = useState([]);
  const [sideBIds, setSideBIds] = useState([]);
  const [totalOvers, setTotalOvers] = useState(5);
  const [tossWinnerSide, setTossWinnerSide] = useState("SIDE_A");
  const [tossDecision, setTossDecision] = useState("BAT");
  const [setupError, setSetupError] = useState("");

  // Scoring state
  const [firstInningsSide, setFirstInningsSide] = useState("SIDE_A");
  const [currentInnings, setCurrentInnings] = useState(1);
  const [superOverCount, setSuperOverCount] = useState(0);
  const [innings1Balls, setInnings1Balls] = useState([]);
  const [innings2Balls, setInnings2Balls] = useState([]);
  const [strikerId, setStrikerId] = useState("");
  const [nonStrikerId, setNonStrikerId] = useState("");
  const [bowlerId, setBowlerId] = useState("");
  const [newBatterPrompt, setNewBatterPrompt] = useState(null); // { dismissedId, slot, optionIds } | null
  const [runOutPrompt, setRunOutPrompt] = useState(null); // { extraType, initialRuns } | null
  const [showWicketTypeModal, setShowWicketTypeModal] = useState(false);
  const [showOpeningLineup, setShowOpeningLineup] = useState(false);
  const [newBowlerOverNumber, setNewBowlerOverNumber] = useState(null);
  const [pendingBowlerOverNumber, setPendingBowlerOverNumber] = useState(null);
  const [previousBowlerId, setPreviousBowlerId] = useState("");
  const [pendingExtraType, setPendingExtraType] = useState(null); // "NB" | "DB" | null
  const [extraRunOut, setExtraRunOut] = useState(false);
  const [runRules, setRunRules] = useState({
    wideRun: false,
    noBallRun: false,
  });
  const [ballAnim, setBallAnim] = useState(null);
  const [overUpAnim, setOverUpAnim] = useState(null);
  const [duckAnim, setDuckAnim] = useState(null);
  const animTimerRef = useRef(null);
  const overUpTimerRef = useRef(null);
  const duckTimerRef = useRef(null);

  // Summary state (post-match cost split is on hold for now)
  const [matchStartedAt, setMatchStartedAt] = useState(null);
  const [savedMatchId, setSavedMatchId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeclareModal, setShowDeclareModal] = useState(false);
  const [declaredWinnerSide, setDeclaredWinnerSide] = useState(null);

  useEffect(() => {
    const loadedPlayers = getPlayers();
    const loadedLocations = getLocations();
    const loadedMatches = getMatches();
    const lastTeams = getLastTeams();
    setPlayers(loadedPlayers);
    setLocations(loadedLocations);
    setPreviousMatch(lastTeams ?? loadedMatches[0] ?? null);

    // Restore an in-progress live match when coming back from another page
    const snapshot = loadLiveMatchSnapshot();
    if (snapshot && snapshot.phase === "scoring") {
      setLocationId(snapshot.locationId ?? "");
      setTimeSlot(snapshot.timeSlot ?? "AFTER_6PM");
      setCaptainAId(snapshot.captainAId ?? "");
      setCaptainBId(snapshot.captainBId ?? "");
      setJokerId(snapshot.jokerId ?? "");
      setSideAIds(snapshot.sideAIds ?? []);
      setSideBIds(snapshot.sideBIds ?? []);
      setTotalOvers(snapshot.totalOvers ?? 5);
      setTossWinnerSide(snapshot.tossWinnerSide ?? "SIDE_A");
      setTossDecision(snapshot.tossDecision ?? "BAT");
      setFirstInningsSide(snapshot.firstInningsSide ?? "SIDE_A");
      setCurrentInnings(snapshot.currentInnings ?? 1);
      setSuperOverCount(snapshot.superOverCount ?? 0);
      setInnings1Balls(snapshot.innings1Balls ?? []);
      setInnings2Balls(snapshot.innings2Balls ?? []);
      setStrikerId(snapshot.strikerId ?? "");
      setNonStrikerId(snapshot.nonStrikerId ?? "");
      setBowlerId(snapshot.bowlerId ?? "");
      setPreviousBowlerId(snapshot.previousBowlerId ?? "");
      setRunRules(snapshot.runRules ?? { wideRun: false, noBallRun: false });
      setMatchStartedAt(snapshot.matchStartedAt ?? new Date().toISOString());
      setPhase("scoring");
      setIsMatchLive(true);
    } else {
      setTimeSlot(new Date().getHours() >= 18 ? "AFTER_6PM" : "BEFORE_6PM");
      const savedDefaultLocId = getDefaultLocationId();
      const defaultLoc =
        (savedDefaultLocId &&
          loadedLocations.find((loc) => loc.id === savedDefaultLocId)) ||
        loadedLocations[0];
      if (defaultLoc) setLocationId(defaultLoc.id);
      if (loadedPlayers[0]) {
        setCaptainAId(loadedPlayers[0].id);
        setSideAIds([loadedPlayers[0].id]);
      }
      if (loadedPlayers[1]) {
        setCaptainBId(loadedPlayers[1].id);
        setSideBIds([loadedPlayers[1].id]);
      }
    }
    setHydrated(true);
  }, [setIsMatchLive]);

  // Keep live match state synced to sessionStorage & context
  useEffect(() => {
    if (!hydrated) return;
    if (phase === "scoring") {
      setIsMatchLive(true);
      saveLiveMatchSnapshot({
        phase,
        locationId,
        timeSlot,
        captainAId,
        captainBId,
        jokerId,
        sideAIds,
        sideBIds,
        totalOvers,
        tossWinnerSide,
        tossDecision,
        firstInningsSide,
        currentInnings,
        superOverCount,
        innings1Balls,
        innings2Balls,
        strikerId,
        nonStrikerId,
        bowlerId,
        previousBowlerId,
        runRules,
        matchStartedAt,
      });
    } else {
      setIsMatchLive(false);
      saveLiveMatchSnapshot(null);
    }
  }, [
    hydrated,
    phase,
    setIsMatchLive,
    locationId,
    timeSlot,
    captainAId,
    captainBId,
    jokerId,
    sideAIds,
    sideBIds,
    totalOvers,
    tossWinnerSide,
    tossDecision,
    firstInningsSide,
    currentInnings,
    superOverCount,
    innings1Balls,
    innings2Balls,
    strikerId,
    nonStrikerId,
    bowlerId,
    previousBowlerId,
    runRules,
    matchStartedAt,
  ]);

  useEffect(() => {
    return () => {
      setIsFooterHidden(false);
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
      if (overUpTimerRef.current) clearTimeout(overUpTimerRef.current);
      if (duckTimerRef.current) clearTimeout(duckTimerRef.current);
    };
  }, [setIsFooterHidden]);

  // Auto-hide bottom bar only while live scoring is in progress
  useEffect(() => {
    if (phase === "scoring") {
      setIsFooterHidden(true);
    } else {
      setIsFooterHidden(false);
    }
  }, [phase, setIsFooterHidden]);

  const playersById = useMemo(() => {
    const map = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const selectedLocation = useMemo(
    () => locations.find((loc) => loc.id === locationId) ?? null,
    [locations, locationId],
  );

  const captainA = playersById[captainAId] ?? null;
  const captainB = playersById[captainBId] ?? null;
  const jokerPlayer = playersById[jokerId] ?? null;
  const sideAName = captainA ? `Team ${captainA.name}` : "Team A";
  const sideBName = captainB ? `Team ${captainB.name}` : "Team B";

  const effectiveSideAIds = useMemo(() => {
    const ids = [...sideAIds];
    if (jokerId && !ids.includes(jokerId)) ids.push(jokerId);
    return ids;
  }, [sideAIds, jokerId]);

  const effectiveSideBIds = useMemo(() => {
    const ids = [...sideBIds];
    if (jokerId && !ids.includes(jokerId)) ids.push(jokerId);
    return ids;
  }, [sideBIds, jokerId]);

  const allMatchPlayerIds = useMemo(
    () => Array.from(new Set([...effectiveSideAIds, ...effectiveSideBIds])),
    [effectiveSideAIds, effectiveSideBIds],
  );

  const secondInningsSide = firstInningsSide === "SIDE_A" ? "SIDE_B" : "SIDE_A";
  const battingSide =
    currentInnings === 1 ? firstInningsSide : secondInningsSide;
  const bowlingSide = battingSide === "SIDE_A" ? "SIDE_B" : "SIDE_A";

  const battingRosterIds =
    battingSide === "SIDE_A" ? effectiveSideAIds : effectiveSideBIds;
  const bowlingRosterIds =
    bowlingSide === "SIDE_A" ? effectiveSideAIds : effectiveSideBIds;

  const firstInningsMaxWickets =
    firstInningsSide === "SIDE_A"
      ? effectiveSideAIds.length
      : effectiveSideBIds.length;
  const secondInningsMaxWickets =
    secondInningsSide === "SIDE_A"
      ? effectiveSideAIds.length
      : effectiveSideBIds.length;

  const innings1 = useMemo(
    () => computeInnings(innings1Balls, null, firstInningsMaxWickets, runRules),
    [innings1Balls, firstInningsMaxWickets, runRules],
  );
  const innings2 = useMemo(
    () =>
      computeInnings(
        innings2Balls,
        innings1.runs,
        secondInningsMaxWickets,
        runRules,
      ),
    [innings2Balls, innings1.runs, secondInningsMaxWickets, runRules],
  );

  const activeInnings = currentInnings === 1 ? innings1 : innings2;
  const activeMaxWickets =
    currentInnings === 1 ? firstInningsMaxWickets : secondInningsMaxWickets;
  const activeDeliveries = currentInnings === 1 ? innings1Balls : innings2Balls;
  const currentOverBalls = useMemo(
    () => getCurrentOverBalls(activeDeliveries),
    [activeDeliveries],
  );
  const bowlerOverMap = useMemo(
    () => getBowlerOverMap(activeDeliveries),
    [activeDeliveries],
  );
  const previousOverBowlerIds = useMemo(
    () => getPreviousOverBowlerIds(activeDeliveries),
    [activeDeliveries],
  );
  const activeTotalOvers =
    superOverCount > 0 ? 1 : Math.max(1, Number(totalOvers) || 1);
  const maxLegalBalls = activeTotalOvers * 6;
  const wicketsRemaining = Math.max(
    0,
    activeMaxWickets - activeInnings.wickets,
  );

  // Initialize / repair batters & bowler when switching innings or rosters
  useEffect(() => {
    if (phase !== "scoring") return;
    if (newBatterPrompt || duckAnim || overUpAnim) return;

    const notOutIds = battingRosterIds.filter(
      (id) => !activeInnings.outPlayerIds.includes(id),
    );

    let nextStriker = strikerId;
    if (!notOutIds.includes(nextStriker)) {
      nextStriker = notOutIds[0] ?? "";
      setStrikerId(nextStriker);
    }

    let nextNonStriker = nonStrikerId;
    if (
      nextNonStriker &&
      (!notOutIds.includes(nextNonStriker) || nextNonStriker === nextStriker)
    ) {
      nextNonStriker = "";
    }
    if (nextNonStriker !== nonStrikerId) {
      setNonStrikerId(nextNonStriker);
    }

    const validBowlers = bowlingRosterIds.filter(
      (id) => id !== nextStriker && id !== nextNonStriker,
    );
    if (
      !bowlingRosterIds.includes(bowlerId) ||
      ((bowlerId === nextStriker || bowlerId === nextNonStriker) &&
        validBowlers.length > 0)
    ) {
      setBowlerId(validBowlers[0] ?? bowlingRosterIds[0] ?? "");
    }
  }, [
    phase,
    newBatterPrompt,
    duckAnim,
    overUpAnim,
    battingRosterIds,
    bowlingRosterIds,
    activeInnings.outPlayerIds,
    strikerId,
    nonStrikerId,
    bowlerId,
  ]);

  const availableNextBatters = useMemo(() => {
    if (!newBatterPrompt) return [];
    return newBatterPrompt.optionIds
      .map((id) => playersById[id])
      .filter(Boolean);
  }, [newBatterPrompt, playersById]);

  const locationOptions = useMemo(
    () =>
      locations.map((loc) => ({
        value: loc.id,
        label: loc.name,
        sublabel: `Day ₹${loc.rateBefore6PM}/hr · Night ₹${loc.rateAfter6PM}/hr`,
        avatar: <LocationAvatar location={loc} />,
      })),
    [locations],
  );

  const playerPickerOptions = useMemo(
    () =>
      players.map((p) => ({
        value: p.id,
        label: p.name,
        badge: p.id === jokerId ? "J" : null,
        avatar: <PlayerAvatar player={p} />,
      })),
    [players, jokerId],
  );

  const batterOptions = useMemo(
    () =>
      battingRosterIds
        .map((id) => playersById[id])
        .filter(Boolean)
        .map((p) => ({
          value: p.id,
          label: p.name,
          sublabel: activeInnings.outPlayerIds.includes(p.id) ? "Out" : null,
          badge: p.id === jokerId ? "J" : null,
          avatar: <PlayerAvatar player={p} size="size-6" />,
        })),
    [battingRosterIds, playersById, jokerId, activeInnings.outPlayerIds],
  );

  const bowlerOptions = useMemo(
    () =>
      bowlingRosterIds
        .map((id) => playersById[id])
        .filter(Boolean)
        .map((p) => {
          const overs = bowlerOverMap[p.id] ?? [];
          return {
            value: p.id,
            label: p.name,
            sublabel: overs.length > 0 ? `Ov ${overs.join(", ")}` : null,
            badge: p.id === jokerId ? "J" : null,
            avatar: <PlayerAvatar player={p} size="size-6" />,
          };
        }),
    [bowlingRosterIds, playersById, jokerId, bowlerOverMap],
  );

  const winnerInfo = useMemo(() => {
    const firstTeamName = firstInningsSide === "SIDE_A" ? sideAName : sideBName;
    const secondTeamName =
      secondInningsSide === "SIDE_A" ? sideAName : sideBName;

    if (declaredWinnerSide === "SIDE_A" || declaredWinnerSide === "SIDE_B") {
      return {
        side: declaredWinnerSide,
        name: declaredWinnerSide === "SIDE_A" ? sideAName : sideBName,
        margin: "by declaration",
      };
    }

    if (innings1.runs > innings2.runs) {
      const diff = innings1.runs - innings2.runs;
      return {
        side: firstInningsSide,
        name: firstTeamName,
        margin: `by ${diff} run${diff === 1 ? "" : "s"}`,
      };
    }
    if (innings2.runs > innings1.runs) {
      const wktsLeft = Math.max(0, secondInningsMaxWickets - innings2.wickets);
      return {
        side: secondInningsSide,
        name: secondTeamName,
        margin:
          wktsLeft > 0
            ? `by ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"}`
            : `chasing ${innings1.runs}`,
      };
    }
    return {
      side: "TIE",
      name: "Match Tied",
      margin: `${innings1.runs} - ${innings2.runs}`,
    };
  }, [
    firstInningsSide,
    secondInningsSide,
    sideAName,
    sideBName,
    innings1,
    innings2,
    secondInningsMaxWickets,
    declaredWinnerSide,
  ]);

  function triggerBallAnimation(label, kind) {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);

    let ballClass = "text-lime-500";
    let badgeClass = "bg-neutral-900 text-white";

    if (kind === "wicket") {
      ballClass = "text-rose-500";
      badgeClass = "bg-rose-600 text-white";
    } else if (kind === "boundary") {
      ballClass = "text-emerald-500";
      badgeClass = "bg-lime-400 text-lime-950";
    } else if (kind === "extra") {
      ballClass = "text-amber-500";
      badgeClass = "bg-amber-400 text-amber-950";
    }

    setBallAnim({
      id: Date.now() + Math.random(),
      label,
      ballClass,
      badgeClass,
    });

    animTimerRef.current = setTimeout(() => {
      setBallAnim(null);
    }, 700);
  }

  function triggerTransitionAnimation(variant, title, subtitle, onDone) {
    if (overUpTimerRef.current) clearTimeout(overUpTimerRef.current);
    vibrate(variant === "match" ? [50, 40, 90, 40, 120] : [45, 40, 80]);
    setOverUpAnim({
      id: Date.now() + Math.random(),
      variant,
      title,
      subtitle,
    });
    overUpTimerRef.current = setTimeout(() => {
      setOverUpAnim(null);
      if (typeof onDone === "function") onDone();
    }, 1850);
  }

  function triggerDuckAnimation(player, ballsFaced, onDone) {
    if (duckTimerRef.current) clearTimeout(duckTimerRef.current);
    vibrate([60, 40, 60, 40, 100]);
    setDuckAnim({
      id: Date.now() + Math.random(),
      player,
      ballsFaced,
    });
    duckTimerRef.current = setTimeout(() => {
      setDuckAnim(null);
      if (typeof onDone === "function") onDone();
    }, 2800);
  }

  function handleUsePreviousTeams() {
    if (!previousMatch) return;
    const validPlayerIds = new Set(players.map((p) => p.id));
    const validLoc = locations.find(
      (loc) => loc.id === previousMatch.locationId,
    );
    if (validLoc) setLocationId(validLoc.id);
    if (previousMatch.totalOvers) setTotalOvers(previousMatch.totalOvers);

    const prevJoker =
      previousMatch.jokerId && validPlayerIds.has(previousMatch.jokerId)
        ? previousMatch.jokerId
        : "";
    setJokerId(prevJoker);

    const prevCapA =
      previousMatch.sideA?.captainId &&
      validPlayerIds.has(previousMatch.sideA.captainId)
        ? previousMatch.sideA.captainId
        : "";
    const prevCapB =
      previousMatch.sideB?.captainId &&
      validPlayerIds.has(previousMatch.sideB.captainId)
        ? previousMatch.sideB.captainId
        : "";
    setCaptainAId(prevCapA);
    setCaptainBId(prevCapB);

    const prevSideA = (previousMatch.sideA?.playerIds ?? []).filter(
      (id) => validPlayerIds.has(id) && id !== prevJoker,
    );
    const prevSideB = (previousMatch.sideB?.playerIds ?? []).filter(
      (id) => validPlayerIds.has(id) && id !== prevJoker,
    );
    setSideAIds(prevSideA);
    setSideBIds(prevSideB);
    if (
      previousMatch.winnerSide === "SIDE_A" ||
      previousMatch.winnerSide === "SIDE_B"
    ) {
      setTossWinnerSide(previousMatch.winnerSide);
    }
    setSetupError("");
    vibrate(25);
  }

  function handlePopulateRandomTeams({
    sideACount,
    sideBCount,
    includeJoker,
    excludedIds = [],
  }) {
    const pool = players.filter((p) => !excludedIds.includes(p.id));
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    let cursor = 0;
    const nextJokerId = includeJoker && pool[cursor] ? pool[cursor++].id : "";
    const nextSideA = pool.slice(cursor, cursor + sideACount).map((p) => p.id);
    cursor += sideACount;
    const nextSideB = pool.slice(cursor, cursor + sideBCount).map((p) => p.id);

    setJokerId(nextJokerId);
    setSideAIds(nextSideA);
    setSideBIds(nextSideB);
    setCaptainAId(nextSideA[0] ?? "");
    setCaptainBId(nextSideB[0] ?? "");
    setSetupError("");
    vibrate([15, 25, 18]);
  }

  function handleSelectCaptain(side, playerId) {
    setSetupError("");
    if (playerId && playerId === jokerId) {
      setJokerId("");
    }
    if (side === "A") {
      setCaptainAId(playerId);
      if (playerId) {
        setSideAIds((prev) =>
          prev.includes(playerId) ? prev : [...prev, playerId],
        );
        setSideBIds((prev) => prev.filter((id) => id !== playerId));
      }
      if (captainBId === playerId) setCaptainBId("");
    } else {
      setCaptainBId(playerId);
      if (playerId) {
        setSideBIds((prev) =>
          prev.includes(playerId) ? prev : [...prev, playerId],
        );
        setSideAIds((prev) => prev.filter((id) => id !== playerId));
      }
      if (captainAId === playerId) setCaptainAId("");
    }
  }

  function assignPlayerToSide(playerId, side) {
    if (playerId === captainAId && side !== "A") return;
    if (playerId === captainBId && side !== "B") return;
    setSetupError("");

    if (side === "J") {
      if (jokerId === playerId) {
        setJokerId("");
        return;
      }
      setJokerId(playerId);
      setSideAIds((prev) => prev.filter((id) => id !== playerId));
      setSideBIds((prev) => prev.filter((id) => id !== playerId));
      return;
    }

    if (jokerId === playerId) setJokerId("");

    if (side === "A") {
      setSideAIds((prev) =>
        prev.includes(playerId) ? prev : [...prev, playerId],
      );
      setSideBIds((prev) => prev.filter((id) => id !== playerId));
    } else if (side === "B") {
      setSideBIds((prev) =>
        prev.includes(playerId) ? prev : [...prev, playerId],
      );
      setSideAIds((prev) => prev.filter((id) => id !== playerId));
    } else {
      setSideAIds((prev) => prev.filter((id) => id !== playerId));
      setSideBIds((prev) => prev.filter((id) => id !== playerId));
    }
  }

  function handleStartMatch() {
    if (!selectedLocation) {
      setSetupError("Please select a turf location first.");
      return;
    }
    if (!captainAId || !captainBId || captainAId === captainBId) {
      setSetupError("Please choose two different captains.");
      return;
    }
    if (effectiveSideAIds.length < 2 || effectiveSideBIds.length < 2) {
      setSetupError("Both teams need at least 2 players to start.");
      return;
    }
    if (sideAIds.length !== sideBIds.length) {
      setSetupError(
        "Both teams must have equal players. Balance A & B or assign a Joker.",
      );
      return;
    }
    const oversNum = Number(totalOvers);
    if (!oversNum || oversNum < 1) {
      setSetupError("Total overs must be at least 1.");
      return;
    }

    const battingFirst =
      tossDecision === "BAT"
        ? tossWinnerSide
        : tossWinnerSide === "SIDE_A"
          ? "SIDE_B"
          : "SIDE_A";

    const firstRoster =
      battingFirst === "SIDE_A" ? effectiveSideAIds : effectiveSideBIds;
    const firstBowlingRoster =
      battingFirst === "SIDE_A" ? effectiveSideBIds : effectiveSideAIds;
    const initStriker = firstRoster[0] ?? "";
    const initNonStriker = firstRoster[1] ?? "";
    const initBowler =
      firstBowlingRoster.find(
        (id) => id !== initStriker && id !== initNonStriker,
      ) ??
      firstBowlingRoster[0] ??
      "";

    const startedIso = new Date().toISOString();
    setMatchStartedAt(startedIso);
    saveLastTeams({
      locationId,
      timeSlot,
      totalOvers: oversNum,
      jokerId: jokerId || null,
      winnerSide: null,
      sideA: {
        captainId: captainAId,
        displayName: sideAName,
        playerIds: effectiveSideAIds,
      },
      sideB: {
        captainId: captainBId,
        displayName: sideBName,
        playerIds: effectiveSideBIds,
      },
    });
    setFirstInningsSide(battingFirst);
    setCurrentInnings(1);
    setSuperOverCount(0);
    setInnings1Balls([]);
    setInnings2Balls([]);
    setStrikerId(initStriker);
    setNonStrikerId(initNonStriker);
    setBowlerId(initBowler);
    setPreviousBowlerId("");
    setNewBatterPrompt(null);
    setRunOutPrompt(null);
    setNewBowlerOverNumber(null);
    setPendingBowlerOverNumber(null);
    setShowOpeningLineup(true);
    setPendingExtraType(null);
    setExtraRunOut(false);
    setSavedMatchId(null);
    setSetupError("");
    setPhase("scoring");
    vibrate(30);
  }

  function advanceAfterSecondInnings(
    inn2Runs,
    inn1Runs,
    finalBalls2 = innings2Balls,
  ) {
    if (inn2Runs === inn1Runs) {
      // Tie → loop into Super Over! Team that batted 2nd bats 1st in the Super Over.
      const nextSuperOverNumber = superOverCount + 1;
      const soFirstSide = secondInningsSide;
      const soRoster =
        soFirstSide === "SIDE_A" ? effectiveSideAIds : effectiveSideBIds;
      const soBowlingRoster =
        soFirstSide === "SIDE_A" ? effectiveSideBIds : effectiveSideAIds;
      const nextStriker = soRoster[0] ?? "";
      const nextNonStriker = soRoster[1] ?? "";
      const nextBowler =
        soBowlingRoster.find(
          (id) => id !== nextStriker && id !== nextNonStriker,
        ) ??
        soBowlingRoster[0] ??
        "";

      setFirstInningsSide(soFirstSide);
      setSuperOverCount(nextSuperOverNumber);
      setCurrentInnings(1);
      setInnings1Balls([]);
      setInnings2Balls([]);
      setStrikerId(nextStriker);
      setNonStrikerId(nextNonStriker);
      setBowlerId(nextBowler);
      setPreviousBowlerId("");
      setNewBatterPrompt(null);
      setNewBowlerOverNumber(null);
      setPendingBowlerOverNumber(null);

      triggerTransitionAnimation(
        "super",
        "Super Over!",
        `Super Over #${nextSuperOverNumber}`,
        () => setShowOpeningLineup(true),
      );
      return;
    }

    autoSaveCompletedMatch(innings1Balls, finalBalls2);
    setPhase("summary");
    triggerTransitionAnimation("match", "Match Up!", "Match Complete");
  }

  function advanceToSecondInnings() {
    const nextRoster =
      secondInningsSide === "SIDE_A" ? effectiveSideAIds : effectiveSideBIds;
    const nextBowlingRoster =
      secondInningsSide === "SIDE_A" ? effectiveSideBIds : effectiveSideAIds;
    const nextStriker = nextRoster[0] ?? "";
    const nextNonStriker = nextRoster[1] ?? "";
    const nextBowler =
      nextBowlingRoster.find(
        (id) => id !== nextStriker && id !== nextNonStriker,
      ) ??
      nextBowlingRoster[0] ??
      "";
    setStrikerId(nextStriker);
    setNonStrikerId(nextNonStriker);
    setBowlerId(nextBowler);
    setPreviousBowlerId("");
    setNewBatterPrompt(null);
    setNewBowlerOverNumber(null);
    setPendingBowlerOverNumber(null);
    setCurrentInnings(2);
    triggerTransitionAnimation(
      "innings",
      "Innings Up!",
      superOverCount > 0 ? "Super Over Chase" : "2nd Innings Begins",
      () => setShowOpeningLineup(true),
    );
  }

  function handleDeclare() {
    vibrate(15);
    setPendingExtraType(null);
    setExtraRunOut(false);
    setNewBatterPrompt(null);
    setRunOutPrompt(null);
    setShowDeclareModal(true);
  }

  function handleConfirmDeclareInnings() {
    vibrate(30);
    setShowDeclareModal(false);
    advanceToSecondInnings();
  }

  function handleConfirmDeclareMatch({
    winnerSide = null,
    endAsTie = false,
  } = {}) {
    vibrate(30);
    setShowDeclareModal(false);
    if (winnerSide === "SIDE_A" || winnerSide === "SIDE_B") {
      setDeclaredWinnerSide(winnerSide);
      autoSaveCompletedMatch(innings1Balls, innings2Balls, winnerSide);
      setPhase("summary");
      triggerTransitionAnimation("match", "Match Up!", "Declared!");
      return;
    }
    if (endAsTie) {
      setDeclaredWinnerSide(null);
      autoSaveCompletedMatch(innings1Balls, innings2Balls);
      setPhase("summary");
      triggerTransitionAnimation("match", "Match Up!", "Match Tied");
      return;
    }
    setDeclaredWinnerSide(null);
    advanceAfterSecondInnings(innings2.runs, innings1.runs);
  }

  function handleEditOverBowler(targetOverNumber, newBowlerId) {
    if (!newBowlerId) return;
    vibrate(15);
    const updateBalls = (balls) => {
      let legalSeen = 0;
      return balls.map((ball) => {
        const overNum = Math.floor(legalSeen / 6) + 1;
        if (ball.isLegal) legalSeen += 1;
        if (overNum === targetOverNumber) {
          return { ...ball, bowlerId: newBowlerId };
        }
        return ball;
      });
    };

    if (currentInnings === 1) {
      const next = updateBalls(innings1Balls);
      setInnings1Balls(next);
      const prevIds = getPreviousOverBowlerIds(next);
      setPreviousBowlerId(prevIds[prevIds.length - 1] ?? "");
    } else {
      const next = updateBalls(innings2Balls);
      setInnings2Balls(next);
      const prevIds = getPreviousOverBowlerIds(next);
      setPreviousBowlerId(prevIds[prevIds.length - 1] ?? "");
    }
  }

  function recordDelivery(delivery, animLabel, animKind) {
    if (
      overUpAnim ||
      duckAnim ||
      newBowlerOverNumber !== null ||
      newBatterPrompt !== null
    ) {
      return;
    }
    if (delivery.isWicket && activeInnings.wickets >= activeMaxWickets) {
      return;
    }

    vibrate(animKind === "wicket" ? [35, 30, 50] : 22);

    const enrichedDelivery = {
      ...delivery,
      nonStrikerId: delivery.nonStrikerId ?? nonStrikerId,
    };
    const nextBalls = [...activeDeliveries, enrichedDelivery];
    const nextState =
      currentInnings === 1
        ? computeInnings(nextBalls, null, firstInningsMaxWickets, runRules)
        : computeInnings(
            nextBalls,
            innings1.runs,
            secondInningsMaxWickets,
            runRules,
          );

    if (currentInnings === 1) {
      setInnings1Balls(nextBalls);
    } else {
      setInnings2Balls(nextBalls);
    }

    const dismissedId = delivery.dismissedBatterId || strikerId;
    const dismissedStats = nextState.playerStats[dismissedId];
    const isDuck = delivery.isWicket && (dismissedStats?.runs ?? 0) === 0;

    const runAfterDuck = (fn) => {
      if (isDuck) {
        triggerDuckAnimation(
          playersById[dismissedId] ?? null,
          dismissedStats?.ballsFaced ?? 0,
          fn,
        );
      } else {
        fn();
      }
    };

    if (!isDuck) {
      triggerBallAnimation(
        nextState.allOut ? "ALL OUT!" : animLabel,
        nextState.allOut ? "wicket" : animKind,
      );
    }

    const inningsEnded =
      nextState.allOut ||
      nextState.legalBalls >= maxLegalBalls ||
      (currentInnings === 2 && nextState.chased);

    if (inningsEnded) {
      setPendingExtraType(null);
      setExtraRunOut(false);
      setNewBatterPrompt(null);
      runAfterDuck(() => {
        if (currentInnings === 1) {
          advanceToSecondInnings();
        } else {
          advanceAfterSecondInnings(nextState.runs, innings1.runs, nextBalls);
        }
      });
      return;
    }

    // Handle strike rotation & new batter/bowler prompts when innings continues
    const shouldRotateForRuns = delivery.runs % 2 === 1;
    const shouldRotateForOver =
      delivery.isLegal &&
      nextState.legalBalls > 0 &&
      nextState.legalBalls % 6 === 0;

    const dismissedWasNonStriker = dismissedId === nonStrikerId;
    const survivingId = dismissedWasNonStriker ? strikerId : nonStrikerId;

    const remainingOptionIds = delivery.isWicket
      ? battingRosterIds.filter(
          (id) =>
            id && !nextState.outPlayerIds.includes(id) && id !== survivingId,
        )
      : [];
    const wicketNeedsNewBatter = remainingOptionIds.length > 0;

    const applyPostBall = () => {
      if (shouldRotateForOver) {
        const completedOver = Math.floor(nextState.legalBalls / 6);
        setPreviousBowlerId(bowlerId);
        triggerTransitionAnimation(
          "over",
          "Over Up!",
          `Over ${completedOver} Complete`,
          () => {
            if (wicketNeedsNewBatter) {
              setPendingBowlerOverNumber(completedOver + 1);
            } else {
              setNewBowlerOverNumber(completedOver + 1);
            }
          },
        );
      }

      if (delivery.isWicket) {
        const shouldSwapAfterWicket =
          Boolean(survivingId) && shouldRotateForRuns !== shouldRotateForOver;
        if (wicketNeedsNewBatter) {
          setNewBatterPrompt({
            dismissedId,
            slot: dismissedWasNonStriker ? "NON_STRIKER" : "STRIKER",
            optionIds: remainingOptionIds,
            swapEndsAfterSelect: shouldSwapAfterWicket,
          });
        } else if (survivingId) {
          // Solo batting: surviving batter takes strike alone
          setStrikerId(survivingId);
          setNonStrikerId("");
        }
      } else if (nonStrikerId && shouldRotateForRuns !== shouldRotateForOver) {
        // XOR: swap striker/non-striker on 1/3 runs or end of over (cancels if both!)
        setStrikerId(nonStrikerId);
        setNonStrikerId(strikerId);
      }
    };

    runAfterDuck(applyPostBall);
  }

  function handleSelectNewBatter(newBatterId) {
    vibrate(20);
    const nextStriker =
      newBatterPrompt?.slot === "NON_STRIKER" ? strikerId : newBatterId;
    const nextNonStriker =
      newBatterPrompt?.slot === "NON_STRIKER" ? newBatterId : nonStrikerId;
    if (newBatterPrompt?.swapEndsAfterSelect && nextNonStriker) {
      setStrikerId(nextNonStriker);
      setNonStrikerId(nextStriker);
    } else {
      setStrikerId(nextStriker);
      setNonStrikerId(nextNonStriker);
    }
    setNewBatterPrompt(null);
    if (pendingBowlerOverNumber !== null) {
      setNewBowlerOverNumber(pendingBowlerOverNumber);
      setPendingBowlerOverNumber(null);
    }
  }

  function handleConfirmOpeningLineup({
    strikerId: nextStriker,
    nonStrikerId: nextNonStriker,
    bowlerId: nextBowler,
  }) {
    vibrate(25);
    setStrikerId(nextStriker);
    setNonStrikerId(nextNonStriker);
    setBowlerId(nextBowler);
    setShowOpeningLineup(false);
  }

  function handleSelectNewBowler(nextBowlerId) {
    vibrate(20);
    setBowlerId(nextBowlerId);
    setNewBowlerOverNumber(null);
  }

  function handleSwapStrike() {
    if (!nonStrikerId) return;
    vibrate(15);
    setStrikerId(nonStrikerId);
    setNonStrikerId(strikerId);
  }

  function handleRunTap(runs) {
    setPendingExtraType(null);
    setExtraRunOut(false);
    recordDelivery(
      {
        type: "RUN",
        runs,
        isLegal: true,
        isWicket: false,
        isRunOut: false,
        label: String(runs),
        batterId: strikerId,
        bowlerId,
      },
      runs === 0 ? "DOT BALL" : `+${runs}`,
      runs >= 4 ? "boundary" : "run",
    );
  }

  function handleWicketTap() {
    if (activeInnings.wickets >= activeMaxWickets) return;
    vibrate(25);
    setPendingExtraType(null);
    setExtraRunOut(false);
    setShowWicketTypeModal(true);
  }

  function handleConfirmWicketType({
    dismissalType,
    fielderId,
    isKeeperCatch = false,
    isWide = false,
  }) {
    setShowWicketTypeModal(false);
    const labelMap = {
      CAUGHT: isKeeperCatch ? "W (KC)" : "W",
      STUMPED: isWide ? "WD+ST" : "W (ST)",
      BOWLED: "W",
      SELF_OUT: "W (HW)",
    };
    const titleMap = {
      CAUGHT: isKeeperCatch ? "KEEPER CATCH!" : "CAUGHT OUT!",
      STUMPED: isWide ? "WIDE + STUMPED!" : "STUMPED!",
      BOWLED: "BOWLED!",
      SELF_OUT: "SELF OUT!",
    };

    recordDelivery(
      {
        type: isWide ? "WD_STUMP" : "WICKET",
        dismissalType,
        fielderId,
        isKeeperCatch: Boolean(isKeeperCatch),
        isWide: Boolean(isWide),
        runs: 0,
        isLegal: !isWide,
        isWicket: true,
        isRunOut: dismissalType === "SELF_OUT",
        dismissedBatterId: strikerId,
        label: labelMap[dismissalType] ?? "W",
        batterId: strikerId,
        bowlerId,
      },
      titleMap[dismissalType] ?? "WICKET!",
      "wicket",
    );
  }

  function handleExtraOutTap(extraType) {
    // On NB or DB, normal OUT is NOT out — recorded as NB+W / DB+W, ball NOT counted!
    setPendingExtraType(null);
    setExtraRunOut(false);
    recordDelivery(
      {
        type: `${extraType}_W`,
        runs: 0,
        isLegal: false,
        isWicket: false,
        isRunOut: false,
        label: `${extraType}+W`,
        batterId: strikerId,
        bowlerId,
      },
      `${extraType}+W · NOT OUT`,
      "extra",
    );
  }

  function handleWideTap() {
    setPendingExtraType(null);
    setExtraRunOut(false);
    recordDelivery(
      {
        type: "WD",
        runs: 0,
        isLegal: false,
        isWicket: false,
        isRunOut: false,
        label: "WD",
        batterId: strikerId,
        bowlerId,
      },
      "WIDE (0)",
      "extra",
    );
  }

  function handleExtraRecord(
    extraType,
    runs,
    isRunOut,
    dismissedBatterIdOverride = null,
  ) {
    const canRunOut = isRunOut && activeInnings.wickets < activeMaxWickets;
    const labelParts = [extraType];
    if (runs > 0) labelParts.push(`+${runs}`);
    if (canRunOut) labelParts.push("RO");

    const title =
      extraType === "NB"
        ? canRunOut
          ? `NB RUN OUT${runs > 0 ? ` +${runs}` : ""}`
          : runs > 0
            ? `NO BALL +${runs}`
            : "NO BALL"
        : canRunOut
          ? `DEAD BALL RO${runs > 0 ? ` +${runs}` : ""}`
          : runs > 0
            ? `DEAD BALL +${runs}`
            : "DEAD BALL";

    recordDelivery(
      {
        type: extraType,
        runs,
        isLegal: false,
        isWicket: canRunOut,
        isRunOut: canRunOut,
        dismissedBatterId: canRunOut
          ? dismissedBatterIdOverride || strikerId
          : null,
        label: labelParts.join(" "),
        batterId: strikerId,
        bowlerId,
      },
      title,
      canRunOut ? "wicket" : "extra",
    );
    setPendingExtraType(null);
    setExtraRunOut(false);
  }

  function handleOpenRunOut(extraType, initialRuns = 0) {
    if (activeInnings.wickets >= activeMaxWickets) return;
    vibrate(20);
    setRunOutPrompt({ extraType, initialRuns });
  }

  function handleConfirmRunOut({ dismissedRole, runs }) {
    if (!runOutPrompt) return;
    const dismissedId =
      dismissedRole === "NON_STRIKER" && nonStrikerId
        ? nonStrikerId
        : strikerId;
    const extraType = runOutPrompt.extraType;
    setRunOutPrompt(null);

    if (extraType) {
      handleExtraRecord(extraType, runs, true, dismissedId);
      return;
    }

    // Normal legal-ball Run Out (ball counts, bowler NOT credited with wicket)
    const labelParts = ["RO"];
    if (runs > 0) labelParts.push(`+${runs}`);
    recordDelivery(
      {
        type: "RUN_OUT",
        runs,
        isLegal: true,
        isWicket: true,
        isRunOut: true,
        dismissedBatterId: dismissedId,
        label: labelParts.join(" "),
        batterId: strikerId,
        bowlerId,
      },
      runs > 0 ? `RUN OUT +${runs}` : "RUN OUT!",
      "wicket",
    );
    setPendingExtraType(null);
    setExtraRunOut(false);
  }

  function handleUndo() {
    vibrate(15);
    setPendingExtraType(null);
    setExtraRunOut(false);
    setNewBatterPrompt(null);
    setRunOutPrompt(null);
    setShowWicketTypeModal(false);
    setNewBowlerOverNumber(null);
    setPendingBowlerOverNumber(null);
    setShowOpeningLineup(false);
    if (overUpTimerRef.current) clearTimeout(overUpTimerRef.current);
    if (duckTimerRef.current) clearTimeout(duckTimerRef.current);
    setOverUpAnim(null);
    setDuckAnim(null);

    const restoreFromBalls = (nextBalls) => {
      const lastBall = nextBalls[nextBalls.length - 1];
      if (lastBall?.bowlerId) {
        setBowlerId(lastBall.bowlerId);
      }
      if (lastBall?.batterId) {
        // Restore exact striker & non-striker who faced the previous ball
        setStrikerId(lastBall.batterId);
        if (lastBall.nonStrikerId) {
          setNonStrikerId(lastBall.nonStrikerId);
        }
      }
      const prevIds = getPreviousOverBowlerIds(nextBalls);
      setPreviousBowlerId(prevIds[prevIds.length - 1] ?? "");
    };

    if (currentInnings === 1) {
      const nextBalls = innings1Balls.slice(0, -1);
      setInnings1Balls(nextBalls);
      restoreFromBalls(nextBalls);
    } else if (innings2Balls.length > 0) {
      const nextBalls = innings2Balls.slice(0, -1);
      setInnings2Balls(nextBalls);
      restoreFromBalls(nextBalls);
    } else {
      setCurrentInnings(1);
      restoreFromBalls(innings1Balls);
    }
  }

  function buildMatchPayload(
    balls1Override = innings1Balls,
    balls2Override = innings2Balls,
    winnerSideOverride = null,
  ) {
    const finalInn1 = computeInnings(
      balls1Override,
      null,
      firstInningsMaxWickets,
      runRules,
    );
    const finalInn2 = computeInnings(
      balls2Override,
      finalInn1.runs,
      secondInningsMaxWickets,
      runRules,
    );
    const sideAInnings = firstInningsSide === "SIDE_A" ? finalInn1 : finalInn2;
    const sideBInnings = firstInningsSide === "SIDE_B" ? finalInn1 : finalInn2;
    const resolvedWinnerSide =
      winnerSideOverride === "SIDE_A" || winnerSideOverride === "SIDE_B"
        ? winnerSideOverride
        : sideAInnings.runs > sideBInnings.runs
          ? "SIDE_A"
          : sideBInnings.runs > sideAInnings.runs
            ? "SIDE_B"
            : "TIE";
    const endedAtIso = new Date().toISOString();
    const startedAtIso = matchStartedAt ?? endedAtIso;
    const durationMinutes = Math.max(
      1,
      Math.round(
        (new Date(endedAtIso).getTime() - new Date(startedAtIso).getTime()) /
          60000,
      ),
    );

    const playerPerformances = mergePlayerPerformances(
      finalInn1.playerStats,
      finalInn2.playerStats,
      allMatchPlayerIds,
      finalInn1.dismissals,
      finalInn2.dismissals,
      finalInn1.catches,
      finalInn2.catches,
      finalInn1.stumpings,
      finalInn2.stumpings,
      finalInn1.keeperCatches,
      finalInn2.keeperCatches,
    );

    const innings1Performances = mergePlayerPerformances(
      finalInn1.playerStats,
      {},
      allMatchPlayerIds,
      finalInn1.dismissals,
      {},
      finalInn1.catches,
      {},
      finalInn1.stumpings,
      {},
      finalInn1.keeperCatches,
      {},
    );

    const innings2Performances = mergePlayerPerformances(
      {},
      finalInn2.playerStats,
      allMatchPlayerIds,
      {},
      finalInn2.dismissals,
      {},
      finalInn2.catches,
      {},
      finalInn2.stumpings,
      {},
      finalInn2.keeperCatches,
    );

    return {
      date: endedAtIso,
      startedAt: startedAtIso,
      endedAt: endedAtIso,
      durationMinutes,
      locationId,
      timeSlot,
      durationHours: 0,
      totalCost: 0,
      totalOvers: Number(totalOvers),
      tossWinnerSide,
      firstInningsSide,
      winnerSide: resolvedWinnerSide,
      jokerId: jokerId || null,
      runRules,
      sideA: {
        captainId: captainAId,
        displayName: sideAName,
        playerIds: effectiveSideAIds,
        score: sideAInnings.runs,
        wickets: sideAInnings.wickets,
      },
      sideB: {
        captainId: captainBId,
        displayName: sideBName,
        playerIds: effectiveSideBIds,
        score: sideBInnings.runs,
        wickets: sideBInnings.wickets,
      },
      playerPerformances,
      innings1Performances,
      innings2Performances,
      innings1Balls: balls1Override,
      innings2Balls: balls2Override,
    };
  }

  function autoSaveCompletedMatch(
    balls1Override = innings1Balls,
    balls2Override = innings2Balls,
    winnerSideOverride = null,
  ) {
    if (savedMatchId) return;
    const payload = buildMatchPayload(
      balls1Override,
      balls2Override,
      winnerSideOverride,
    );
    const updated = addMatch(payload);
    setSavedMatchId(updated[0]?.id ?? null);
    saveLastTeams(payload);
    setPreviousMatch(payload);
  }

  function handleDownloadCurrentMatch() {
    const json = savedMatchId
      ? exportMatchData(savedMatchId)
      : JSON.stringify(
          { exportedAt: new Date().toISOString(), match: buildMatchPayload() },
          null,
          2,
        );
    const filename = `${slugifyFilename(`${sideAName}-vs-${sideBName}`, "match")}-turf-tracker.json`;
    downloadJsonFile(json, filename);
  }

  function handleConfirmDiscard() {
    if (savedMatchId) {
      deleteMatch(savedMatchId);
      setSavedMatchId(null);
    }
    setShowDeleteModal(false);
    setNewBatterPrompt(null);
    setSuperOverCount(0);
    setInnings1Balls([]);
    setInnings2Balls([]);
    setCurrentInnings(1);
    setDeclaredWinnerSide(null);
    setTimeSlot(new Date().getHours() >= 18 ? "AFTER_6PM" : "BEFORE_6PM");
    setPhase("setup");
  }

  function handleNewMatch() {
    setSavedMatchId(null);
    setNewBatterPrompt(null);
    setSuperOverCount(0);
    setInnings1Balls([]);
    setInnings2Balls([]);
    setCurrentInnings(1);
    setDeclaredWinnerSide(null);
    setTimeSlot(new Date().getHours() >= 18 ? "AFTER_6PM" : "BEFORE_6PM");
    setPhase("setup");
  }

  const targetRuns = innings1.runs + 1;
  const runsNeeded = Math.max(0, targetRuns - innings2.runs);
  const ballsLeft = Math.max(0, maxLegalBalls - innings2.legalBalls);

  return (
    <main
      className={`relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 ${
        phase === "setup" ? "pb-36" : "pb-32"
      }`}
    >
      <BallBounceOverlay trigger={ballAnim} />
      <OverUpOverlay trigger={overUpAnim} />
      <DuckOutOverlay trigger={duckAnim} />

      {/* Sticky Page Top Bar */}
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between bg-white px-4 pt-4 pb-2.5 dark:bg-neutral-900">
        <button
          type="button"
          onClick={() => requestNavigate("/", "Home")}
          className="flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-800 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
        >
          <PiArrowLeftBold className="size-3.5" />
          <span>Home</span>
        </button>

        <h1
          className={`${cookie.className} text-3xl text-neutral-900 dark:text-white`}
        >
          {phase === "setup"
            ? "New Match"
            : phase === "scoring"
              ? "Live Match"
              : "Match Summary"}
        </h1>

        <div className="flex items-center gap-1.5">
          {phase === "scoring" && (
            <button
              type="button"
              onClick={toggleFooter}
              aria-label={
                isFooterHidden
                  ? "Show bottom navigation"
                  : "Hide bottom navigation"
              }
              title={isFooterHidden ? "Show bottom bar" : "Hide bottom bar"}
              className="flex size-8 items-center justify-center rounded-xl border border-neutral-200 bg-white/75 text-neutral-700 backdrop-blur-xs transition-transform active:scale-90 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            >
              {isFooterHidden ? (
                <LuPanelBottomOpen className="size-4" />
              ) : (
                <LuPanelBottomClose className="size-4" />
              )}
            </button>
          )}

          {phase !== "summary" && (
            <span className="rounded-xl border border-neutral-200 px-2.5 py-1.5 text-xs font-bold text-neutral-800 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
              {phase === "setup"
                ? `${totalOvers} Ov`
                : superOverCount > 0
                  ? `SO #${superOverCount} · Inn ${currentInnings}`
                  : `Inn ${currentInnings}`}
            </span>
          )}
        </div>
      </div>

      {phase === "setup" && (
        <MatchSetup
          hydrated={hydrated}
          locations={locations}
          players={players}
          locationId={locationId}
          setLocationId={setLocationId}
          locationOptions={locationOptions}
          selectedLocation={selectedLocation}
          timeSlot={timeSlot}
          setTimeSlot={setTimeSlot}
          captainAId={captainAId}
          captainBId={captainBId}
          captainA={captainA}
          captainB={captainB}
          jokerId={jokerId}
          jokerPlayer={jokerPlayer}
          sideAName={sideAName}
          sideBName={sideBName}
          sideAIds={sideAIds}
          sideBIds={sideBIds}
          allMatchPlayerIds={allMatchPlayerIds}
          playerPickerOptions={playerPickerOptions}
          onSelectCaptain={handleSelectCaptain}
          onAssignPlayer={assignPlayerToSide}
          totalOvers={totalOvers}
          setTotalOvers={setTotalOvers}
          tossWinnerSide={tossWinnerSide}
          setTossWinnerSide={setTossWinnerSide}
          tossDecision={tossDecision}
          setTossDecision={setTossDecision}
          setupError={setupError}
          onStartMatch={handleStartMatch}
          previousMatch={previousMatch}
          onUsePreviousTeams={handleUsePreviousTeams}
          onPopulateRandomTeams={handlePopulateRandomTeams}
          runRules={runRules}
          setRunRules={setRunRules}
        />
      )}

      {phase === "scoring" && (
        <LiveScoring
          captainA={captainA}
          captainB={captainB}
          battingSide={battingSide}
          selectedLocation={selectedLocation}
          locations={locations}
          onChangeLocation={setLocationId}
          currentInnings={currentInnings}
          totalOvers={activeTotalOvers}
          activeInnings={activeInnings}
          innings1={innings1}
          innings1BattingRosterIds={
            firstInningsSide === "SIDE_A"
              ? effectiveSideAIds
              : effectiveSideBIds
          }
          innings1BowlingRosterIds={
            firstInningsSide === "SIDE_A"
              ? effectiveSideBIds
              : effectiveSideAIds
          }
          activeMaxWickets={activeMaxWickets}
          wicketsRemaining={wicketsRemaining}
          targetRuns={targetRuns}
          runsNeeded={runsNeeded}
          ballsLeft={ballsLeft}
          strikerId={strikerId}
          setStrikerId={setStrikerId}
          nonStrikerId={nonStrikerId}
          setNonStrikerId={setNonStrikerId}
          onSwapStrike={handleSwapStrike}
          bowlerId={bowlerId}
          setBowlerId={setBowlerId}
          previousBowlerId={previousBowlerId}
          previousOverBowlerIds={previousOverBowlerIds}
          batterOptions={batterOptions}
          bowlerOptions={bowlerOptions}
          outPlayerIds={activeInnings.outPlayerIds}
          bowlingRosterIds={bowlingRosterIds}
          currentOverBalls={currentOverBalls}
          pendingExtraType={pendingExtraType}
          setPendingExtraType={setPendingExtraType}
          extraRunOut={extraRunOut}
          setExtraRunOut={setExtraRunOut}
          onRunTap={handleRunTap}
          onWideTap={handleWideTap}
          onExtraRecord={handleExtraRecord}
          onOpenRunOut={handleOpenRunOut}
          onWicketTap={handleWicketTap}
          onExtraOutTap={handleExtraOutTap}
          onUndo={handleUndo}
          superOverCount={superOverCount}
          onDeclare={handleDeclare}
          onEditOverBowler={handleEditOverBowler}
          onChangeTotalOvers={setTotalOvers}
          playersById={playersById}
          jokerId={jokerId}
        />
      )}

      {phase === "summary" && (
        <MatchSummary
          winnerInfo={winnerInfo}
          winningCaptain={
            winnerInfo.side === "SIDE_A"
              ? captainA
              : winnerInfo.side === "SIDE_B"
                ? captainB
                : null
          }
          superOverCount={superOverCount}
          onDownloadMatch={handleDownloadCurrentMatch}
          onRequestDelete={() => {
            vibrate(30);
            setShowDeleteModal(true);
          }}
          onNewMatch={handleNewMatch}
          scorecardData={{
            firstInningsSide,
            sideAName,
            sideBName,
            innings1,
            innings2,
            sideAPlayerIds: effectiveSideAIds,
            sideBPlayerIds: effectiveSideBIds,
            playersById,
            jokerId,
          }}
        />
      )}

      {phase === "scoring" && showOpeningLineup && !overUpAnim && (
        <OpeningLineupModal
          inningsNumber={currentInnings}
          battingSideName={battingSide === "SIDE_A" ? sideAName : sideBName}
          bowlingSideName={bowlingSide === "SIDE_A" ? sideAName : sideBName}
          batterOptions={batterOptions}
          bowlerOptions={bowlerOptions}
          initialStrikerId={strikerId}
          initialNonStrikerId={nonStrikerId}
          initialBowlerId={bowlerId}
          onConfirm={handleConfirmOpeningLineup}
        />
      )}

      {showWicketTypeModal && !overUpAnim && !duckAnim && (
        <WicketTypeModal
          striker={playersById[strikerId] ?? null}
          bowler={playersById[bowlerId] ?? null}
          bowlingPlayers={bowlingRosterIds
            .filter((id) => id !== strikerId && id !== nonStrikerId)
            .map((id) => playersById[id])
            .filter(Boolean)}
          jokerId={jokerId}
          onConfirm={handleConfirmWicketType}
          onCancel={() => setShowWicketTypeModal(false)}
        />
      )}

      {runOutPrompt && !overUpAnim && !duckAnim && (
        <RunOutBatterModal
          extraType={runOutPrompt.extraType}
          striker={playersById[strikerId] ?? null}
          nonStriker={playersById[nonStrikerId] ?? null}
          strikerStats={activeInnings.playerStats[strikerId]}
          nonStrikerStats={activeInnings.playerStats[nonStrikerId]}
          jokerId={jokerId}
          initialRuns={runOutPrompt.initialRuns}
          onSelect={handleConfirmRunOut}
          onCancel={() => setRunOutPrompt(null)}
        />
      )}

      {newBatterPrompt &&
        availableNextBatters.length > 0 &&
        !overUpAnim &&
        !duckAnim && (
          <NewBatterModal
            dismissedName={playersById[newBatterPrompt.dismissedId]?.name}
            availableBatters={availableNextBatters}
            jokerId={jokerId}
            onSelect={handleSelectNewBatter}
          />
        )}

      {newBowlerOverNumber !== null &&
        !newBatterPrompt &&
        !overUpAnim &&
        !duckAnim && (
          <NewBowlerModal
            nextOverNumber={newBowlerOverNumber}
            availableBowlers={bowlingRosterIds
              .filter(
                (id) =>
                  bowlingRosterIds.length <= 2 ||
                  (id !== strikerId && id !== nonStrikerId),
              )
              .map((id) => playersById[id])
              .filter(Boolean)}
            previousBowlerId={previousBowlerId}
            previousOverBowlerIds={previousOverBowlerIds}
            bowlerOverMap={bowlerOverMap}
            jokerId={jokerId}
            playerStats={activeInnings.playerStats}
            onSelect={handleSelectNewBowler}
          />
        )}

      {showDeclareModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            currentInnings === 1 ? "Declare 1st Innings" : "Declare Match"
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
            {currentInnings === 1 ? (
              <>
                <h3 className="text-base font-black text-neutral-900 dark:text-white">
                  Declare 1st Innings?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  Close the 1st innings at{" "}
                  <strong className="text-neutral-900 dark:text-white">
                    {innings1.runs}/{innings1.wickets} (
                    {formatOvers(innings1.legalBalls)})
                  </strong>
                  . The 2nd innings will begin with a target of{" "}
                  <strong className="text-neutral-900 dark:text-white">
                    {innings1.runs + 1}
                  </strong>
                  .
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      vibrate(9);
                      setShowDeclareModal(false);
                    }}
                    className="rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-800 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeclareInnings}
                    className="rounded-xl border border-purple-600 bg-purple-600 py-2.5 text-xs font-bold text-white active:scale-95"
                  >
                    Declare Innings
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-base font-black text-neutral-900 dark:text-white">
                  Declare Match?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  Current score:{" "}
                  <strong className="text-neutral-900 dark:text-white">
                    {innings1.runs}/{innings1.wickets}
                  </strong>{" "}
                  vs{" "}
                  <strong className="text-neutral-900 dark:text-white">
                    {innings2.runs}/{innings2.wickets}
                  </strong>
                  . Choose who gets the win, or{" "}
                  {innings2.runs === innings1.runs
                    ? "start a Super Over / end as a tie."
                    : "end the match now."}
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <HoldDeclareButton
                      label="Give Win"
                      variant="give"
                      teamName={
                        firstInningsSide === "SIDE_A" ? sideAName : sideBName
                      }
                      captain={
                        firstInningsSide === "SIDE_A" ? captainA : captainB
                      }
                      onComplete={() =>
                        handleConfirmDeclareMatch({
                          winnerSide: firstInningsSide,
                        })
                      }
                    />
                    <HoldDeclareButton
                      label="Take Win"
                      variant="take"
                      teamName={
                        secondInningsSide === "SIDE_A" ? sideAName : sideBName
                      }
                      captain={
                        secondInningsSide === "SIDE_A" ? captainA : captainB
                      }
                      onComplete={() =>
                        handleConfirmDeclareMatch({
                          winnerSide: secondInningsSide,
                        })
                      }
                    />
                  </div>

                  {innings2.runs === innings1.runs && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleConfirmDeclareMatch({ endAsTie: true })
                        }
                        className="rounded-xl border border-neutral-900 bg-neutral-900 py-2 text-xs font-bold text-white active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                      >
                        End as Tie
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDeclareMatch()}
                        className="rounded-xl border border-purple-600 bg-purple-600 py-2 text-xs font-bold text-white active:scale-95"
                      >
                        Start Super Over
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      vibrate(9);
                      setShowDeclareModal(false);
                    }}
                    className="rounded-xl border border-neutral-200 bg-white py-2 text-xs font-semibold text-neutral-600 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showDeleteModal && (
        <HoldDeleteModal
          title={`Delete ${sideAName} vs ${sideBName}?`}
          description="Deleting this match will remove its entire scorecard and turf cost entry. Are you sure you want to proceed?"
          downloadLabel="Download Match Data"
          onDownload={handleDownloadCurrentMatch}
          onCancel={() => setShowDeleteModal(false)}
          onConfirmDelete={handleConfirmDiscard}
        />
      )}
    </main>
  );
}
