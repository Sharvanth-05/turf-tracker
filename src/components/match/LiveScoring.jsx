"use client";

import { useEffect, useRef, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import {
  LuArrowLeftRight,
  LuChevronDown,
  LuCrown,
  LuPencil,
  LuRotateCcw,
  LuZap,
} from "react-icons/lu";
import {
  CustomPicker,
  LocationAvatar,
  PlayerAvatar,
} from "@/components/match/MatchPickers";
import { AnimatedNumber, WicketsIcon } from "@/components/stats/StatsCharts";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import { formatOvers, getOrdinal, RUN_OPTIONS } from "@/helpers/matchUtils";

const DISMISSAL_LABELS = {
  CAUGHT: "Caught",
  STUMPED: "Stumped",
  BOWLED: "Bowled",
  RUN_OUT: "Run Out",
  SELF_OUT: "Self-Out",
};

function getDeliveryTextClass(label) {
  if (label.startsWith("W") && !label.startsWith("WD")) {
    return "text-rose-600 dark:text-rose-400";
  }
  if (label === "6" || label.includes("+6")) {
    return "text-lime-700 dark:text-lime-400";
  }
  if (label === "4" || label.includes("+4")) {
    return "text-emerald-700 dark:text-emerald-400";
  }
  if (
    label.startsWith("WD") ||
    label.startsWith("NB") ||
    label.startsWith("DB")
  ) {
    return "text-amber-700 dark:text-amber-400";
  }
  return "text-neutral-700 dark:text-white";
}

export default function LiveScoring({
  captainA,
  captainB,
  battingSide,
  selectedLocation,
  locations = [],
  onChangeLocation,
  currentInnings,
  totalOvers,
  activeInnings,
  innings1 = null,
  innings1BattingRosterIds = [],
  innings1BowlingRosterIds = [],
  activeMaxWickets,
  wicketsRemaining,
  targetRuns,
  runsNeeded,
  ballsLeft,
  strikerId,
  setStrikerId,
  nonStrikerId,
  setNonStrikerId,
  onSwapStrike,
  bowlerId,
  setBowlerId,
  previousBowlerId,
  previousOverBowlerIds = [],
  batterOptions,
  bowlerOptions,
  outPlayerIds,
  bowlingRosterIds,
  currentOverBalls,
  pendingExtraType,
  setPendingExtraType,
  extraRunOut,
  setExtraRunOut,
  onRunTap,
  onWideTap,
  onExtraRecord,
  onOpenRunOut,
  onWicketTap,
  onExtraOutTap,
  onUndo,
  superOverCount = 0,
  onDeclare,
  onEditOverBowler,
  onChangeTotalOvers,
  playersById = {},
  jokerId = "",
}) {
  const strikerStats = activeInnings.playerStats[strikerId];
  const nonStrikerStats = activeInnings.playerStats[nonStrikerId];
  const bowlerStats = activeInnings.playerStats[bowlerId];
  const overScrollRef = useRef(null);
  const infoTimerRef = useRef(null);
  const [dismissalInfoMsg, setDismissalInfoMsg] = useState("");
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [showOversMenu, setShowOversMenu] = useState(false);
  const [editingOverNum, setEditingOverNum] = useState(null);

  useEffect(() => {
    return () => {
      if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    };
  }, []);

  function showDismissalInfo(text) {
    vibrate(8);
    setDismissalInfoMsg(text);
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    infoTimerRef.current = setTimeout(() => {
      setDismissalInfoMsg("");
    }, 2800);
  }
  const legalInCurrentOver = activeInnings.legalBalls % 6;
  const completedOverShown =
    legalInCurrentOver === 0 &&
    activeInnings.legalBalls > 0 &&
    currentOverBalls.filter((b) => b.isLegal).length === 6;
  const displayLegalInOver = completedOverShown ? 6 : legalInCurrentOver;
  const distinctBowlersInOver = new Set(
    currentOverBalls
      .filter((b) => b.isLegal && b.bowlerId)
      .map((b) => b.bowlerId),
  );
  const isBabyOver = distinctBowlersInOver.size > 1;
  // Bowler can only be changed BEFORE the over starts (0/6) or right BEFORE the 4th ball (3/6 = Baby Over)
  const canChangeBowler = legalInCurrentOver === 0 || legalInCurrentOver === 3;
  const midOverBowlerIds =
    legalInCurrentOver === 3 ? Array.from(distinctBowlersInOver) : [];
  const rawBlockedBowlerIds = Array.from(
    new Set([
      strikerId,
      nonStrikerId,
      previousBowlerId,
      ...previousOverBowlerIds,
      ...midOverBowlerIds,
    ]),
  ).filter(Boolean);
  const hasOtherInlineBowlers = bowlingRosterIds.some(
    (id) => !rawBlockedBowlerIds.includes(id),
  );
  // Always block previous-over bowler(s) whenever another bowler is available.
  // Only fall back to excluding active batters when ALL bowlers bowled in the last over (e.g., 2-player Baby Over).
  const blockedBowlerIds = hasOtherInlineBowlers
    ? rawBlockedBowlerIds
    : [strikerId, nonStrikerId].filter(Boolean);
  const oversBowledDecimal = activeInnings.legalBalls / 6;
  const currentRunRate =
    oversBowledDecimal > 0
      ? (activeInnings.runs / oversBowledDecimal).toFixed(2)
      : "0.00";
  const requiredRunRate =
    currentInnings === 2 && ballsLeft > 0
      ? (Math.max(0, runsNeeded) / (ballsLeft / 6)).toFixed(2)
      : null;
  const newBowlerPickedForNextOver =
    completedOverShown && bowlerId && !previousOverBowlerIds.includes(bowlerId);
  const activeOverNumber =
    completedOverShown && !newBowlerPickedForNextOver
      ? Math.max(1, Math.floor(activeInnings.legalBalls / 6))
      : Math.min(totalOvers, Math.floor(activeInnings.legalBalls / 6) + 1);
  const currentBowlerName = playersById[bowlerId]?.name ?? "";

  const bowlingRows = bowlingRosterIds
    .map((id) => {
      const stats = activeInnings.playerStats[id];
      const player = playersById[id];
      if (!player || !stats) return null;
      if (
        stats.ballsBowled === 0 &&
        stats.runsConceded === 0 &&
        stats.wickets === 0
      ) {
        return null;
      }
      const oversDecimal =
        Math.floor(stats.ballsBowled / 6) + (stats.ballsBowled % 6) / 6;
      const economy =
        oversDecimal > 0
          ? (stats.runsConceded / oversDecimal).toFixed(1)
          : "0.0";
      return { id, player, stats, economy };
    })
    .filter(Boolean);

  const outBatterRows = activeInnings.outPlayerIds
    .map((id) => {
      const player = playersById[id];
      const stats = activeInnings.playerStats[id];
      if (!player) return null;
      const runs = stats?.runs ?? 0;
      const balls = stats?.ballsFaced ?? 0;
      const fours = stats?.fours ?? 0;
      const sixes = stats?.sixes ?? 0;
      const sr = balls > 0 ? Math.round((runs / balls) * 100) : 0;
      const detail = activeInnings.dismissalDetails?.[id] ?? {
        type: activeInnings.dismissals?.[id] ?? "BOWLED",
        fielderId: null,
        bowlerId: null,
        isKeeperCatch: false,
      };
      const dismissalType = detail.type;
      const isKeeperCatch = Boolean(detail.isKeeperCatch);
      const dismissal = DISMISSAL_LABELS[dismissalType] ?? "Out";
      const attributedPlayer =
        dismissalType === "CAUGHT" || dismissalType === "STUMPED"
          ? detail.fielderId
            ? (playersById[detail.fielderId] ?? null)
            : null
          : dismissalType === "BOWLED"
            ? detail.bowlerId
              ? (playersById[detail.bowlerId] ?? null)
              : null
            : null;
      return {
        id,
        player,
        runs,
        balls,
        fours,
        sixes,
        sr,
        dismissal,
        dismissalType,
        isKeeperCatch,
        attributedPlayer,
      };
    })
    .filter(Boolean);

  useEffect(() => {
    if (overScrollRef.current && currentOverBalls.length > 0) {
      overScrollRef.current.scrollTo({
        left: overScrollRef.current.scrollWidth,
        behavior: "smooth",
      });
    }
  }, [currentOverBalls.length]);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Scoreboard (Black 3D inset-shadow highlight card — inverted in dark mode) */}
      <section className="rounded-3xl border border-neutral-200 bg-neutral-950 p-4 text-white inset-shadow-[0_0_12px] inset-shadow-neutral-200 dark:border-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-neutral-900/50">
        {/* Top Row: Team A Captain | Wickets Left | Team B Captain */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-col items-start">
            <div className="mb-0.5 flex items-center gap-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-900">
                Team A
              </span>
              <span
                className={`rounded px-1 py-px text-[8px] font-extrabold uppercase tracking-wide ${
                  battingSide === "SIDE_A"
                    ? "bg-lime-400 text-lime-950"
                    : "bg-neutral-800 text-neutral-400 dark:bg-neutral-300 dark:text-neutral-900"
                }`}
              >
                {battingSide === "SIDE_A" ? "Bat" : "Bowl"}
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-1.5">
              {captainA && <PlayerAvatar player={captainA} size="size-7" />}
              <span
                className={`flex min-w-0 items-center gap-1 truncate text-xs font-bold ${
                  battingSide === "SIDE_A"
                    ? "text-lime-400 dark:text-neutral-900"
                    : "text-neutral-200 dark:text-neutral-900"
                }`}
              >
                <span className="truncate">{captainA?.name ?? "Team A"}</span>
                <LuCrown className="size-3 shrink-0 text-amber-400 dark:text-amber-600" />
              </span>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-neutral-700 bg-neutral-900 px-2.5 py-0.5 text-[11px] font-bold text-neutral-200 dark:border-neutral-400 dark:bg-neutral-200 dark:text-neutral-900">
            {wicketsRemaining} wkt{wicketsRemaining === 1 ? "" : "s"} left
          </span>

          <div className="flex min-w-0 flex-col items-end">
            <div className="mb-0.5 flex items-center gap-1">
              <span
                className={`rounded px-1 py-px text-[8px] font-extrabold uppercase tracking-wide ${
                  battingSide === "SIDE_B"
                    ? "bg-lime-400 text-lime-950"
                    : "bg-neutral-800 text-neutral-400 dark:bg-neutral-300 dark:text-neutral-900"
                }`}
              >
                {battingSide === "SIDE_B" ? "Bat" : "Bowl"}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-900">
                Team B
              </span>
            </div>
            <div className="flex min-w-0 items-center justify-end gap-1.5">
              <span
                className={`flex min-w-0 items-center gap-1 truncate text-xs font-bold ${
                  battingSide === "SIDE_B"
                    ? "text-lime-400 dark:text-neutral-900"
                    : "text-neutral-200 dark:text-neutral-900"
                }`}
              >
                <LuCrown className="size-3 shrink-0 text-indigo-400 dark:text-indigo-600" />
                <span className="truncate">{captainB?.name ?? "Team B"}</span>
              </span>
              {captainB && <PlayerAvatar player={captainB} size="size-7" />}
            </div>
          </div>
        </div>

        {/* Center Highlight Score with CRR (left) and RRR (right) */}
        <div className="my-4 flex flex-col items-center text-center">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex min-w-14 flex-col items-start text-left">
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-600">
                CRR
              </span>
              <span className="text-sm font-black tabular-nums text-lime-400 dark:text-lime-700">
                {currentRunRate}
              </span>
            </div>

            <span className="text-6xl font-black leading-none tracking-tight text-white dark:text-neutral-950">
              <AnimatedNumber value={activeInnings.runs} duration={1100} />/
              <AnimatedNumber value={activeInnings.wickets} duration={1100} />
            </span>

            <div className="flex min-w-14 flex-col items-end text-right">
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-600">
                RRR
              </span>
              <span className="text-sm font-black tabular-nums text-amber-400 dark:text-amber-700">
                {requiredRunRate ?? "—"}
              </span>
            </div>
          </div>
          {currentInnings === 2 && (
            <p className="mt-2.5 inline-block rounded-xl bg-lime-400 px-3 py-1 text-xs font-bold text-lime-950">
              Target {targetRuns} · Need {runsNeeded} off {ballsLeft} ball
              {ballsLeft === 1 ? "" : "s"}
            </p>
          )}
        </div>

        {/* Bottom Row: Location + Undo | Bowler Status | Overs */}
        <div className="flex items-end justify-between gap-2">
          <div className="relative flex shrink-0 items-center gap-2">
            {selectedLocation && (
              <button
                type="button"
                onClick={() => {
                  vibrate(9);
                  setShowLocationMenu((prev) => !prev);
                }}
                aria-label="Change ground"
                aria-expanded={showLocationMenu}
                className="flex items-center gap-0.5 rounded-xl pr-1 transition-transform active:scale-95"
              >
                <LocationAvatar location={selectedLocation} size="size-8" />
                {locations.length > 1 && (
                  <LuChevronDown
                    className={`size-3.5 text-neutral-300 transition-transform dark:text-neutral-700 ${
                      showLocationMenu ? "rotate-180" : ""
                    }`}
                  />
                )}
              </button>
            )}
            {showLocationMenu && locations.length > 0 && (
              <>
                <button
                  type="button"
                  aria-label="Close ground picker"
                  onClick={() => setShowLocationMenu(false)}
                  className="fixed inset-0 z-30 cursor-default bg-transparent"
                />
                <div className="absolute bottom-full left-0 z-40 mb-2 w-52 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                    Switch Ground
                  </p>
                  <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
                    {locations.map((loc) => {
                      const active = loc.id === selectedLocation?.id;
                      return (
                        <li key={loc.id}>
                          <button
                            type="button"
                            onClick={() => {
                              vibrate(12);
                              onChangeLocation?.(loc.id);
                              setShowLocationMenu(false);
                            }}
                            className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs font-bold transition-colors ${
                              active
                                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                : "text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                            }`}
                          >
                            <LocationAvatar location={loc} size="size-6" />
                            <span className="truncate">{loc.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={onUndo}
              className="flex h-8 items-center gap-1 rounded-xl border border-neutral-700 bg-neutral-900 px-2.5 text-xs font-semibold text-neutral-100 transition-transform active:scale-95 dark:border-neutral-400 dark:bg-neutral-200 dark:text-neutral-900"
            >
              <LuRotateCcw className="size-3.5" />
              <span>Undo</span>
            </button>
          </div>

          {currentBowlerName && (
            <p className="min-w-0 flex-1 truncate px-1 pb-1 text-center text-[10px] font-semibold text-neutral-300 dark:text-neutral-900">
              {currentBowlerName} bowling {getOrdinal(activeOverNumber)} ov
            </p>
          )}

          <div className="relative shrink-0 text-right leading-none">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-900">
              Overs
            </span>
            <button
              type="button"
              onClick={() => {
                if (superOverCount > 0 || !onChangeTotalOvers) return;
                vibrate(9);
                setShowOversMenu((prev) => !prev);
              }}
              aria-label="Change total overs"
              aria-expanded={showOversMenu}
              className="inline-flex items-center gap-0.5 text-lg font-black text-white active:scale-95 dark:text-neutral-950"
            >
              <span>
                {formatOvers(activeInnings.legalBalls)}/{totalOvers}
              </span>
              {superOverCount === 0 && onChangeTotalOvers && (
                <LuChevronDown
                  className={`size-3.5 text-neutral-400 transition-transform dark:text-neutral-700 ${
                    showOversMenu ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>
            {showOversMenu && onChangeTotalOvers && (
              <>
                <button
                  type="button"
                  aria-label="Close overs picker"
                  onClick={() => setShowOversMenu(false)}
                  className="fixed inset-0 z-30 cursor-default bg-transparent"
                />
                <div className="absolute right-0 bottom-full z-40 mb-2 w-28 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
                  <p className="px-2 py-1 text-left text-[9px] font-bold uppercase tracking-wide text-neutral-400">
                    Total Overs
                  </p>
                  <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
                    {Array.from(
                      {
                        length:
                          Math.max(20, Number(totalOvers) + 5) -
                          Math.max(1, Math.ceil(activeInnings.legalBalls / 6)) +
                          1,
                      },
                      (_, i) =>
                        Math.max(1, Math.ceil(activeInnings.legalBalls / 6)) +
                        i,
                    ).map((ov) => (
                      <li key={ov}>
                        <button
                          type="button"
                          onClick={() => {
                            vibrate(12);
                            onChangeTotalOvers(ov);
                            setShowOversMenu(false);
                          }}
                          className={`w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                            Number(totalOvers) === ov
                              ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                              : "text-neutral-800 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                          }`}
                        >
                          {ov} {ov === 1 ? "Over" : "Overs"}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Striker / Non-Striker / Bowler Custom Pickers */}
      <section className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-neutral-200 p-2.5 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex items-end gap-1.5">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-baseline justify-between gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-lime-700 dark:text-lime-400">
                Striker *
              </span>
              <span className="text-sm font-black leading-none text-neutral-900 dark:text-white">
                <AnimatedNumber
                  value={strikerStats ? strikerStats.runs : 0}
                  duration={1000}
                />
                <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                  (
                  <AnimatedNumber
                    value={strikerStats ? strikerStats.ballsFaced : 0}
                    duration={1000}
                  />
                  )
                </span>
              </span>
            </div>
            <CustomPicker
              value={strikerId}
              options={batterOptions}
              disabledValues={[...outPlayerIds, nonStrikerId].filter(Boolean)}
              onChange={setStrikerId}
              placeholder="Striker"
              compact
            />
          </div>

          <button
            type="button"
            disabled={!nonStrikerId}
            onClick={onSwapStrike}
            aria-label="Swap strike"
            title="Swap strike"
            className="mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-700 dark:bg-neutral-900 bg-white text-neutral-700 transition-transform active:scale-90 disabled:opacity-35"
          >
            <LuArrowLeftRight className="size-4 dark:text-white" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-baseline justify-between gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-300">
                Non-Striker
              </span>
              <span className="text-sm font-black leading-none text-neutral-900 dark:text-white">
                <AnimatedNumber
                  value={nonStrikerStats ? nonStrikerStats.runs : 0}
                  duration={1000}
                />
                <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                  (
                  <AnimatedNumber
                    value={nonStrikerStats ? nonStrikerStats.ballsFaced : 0}
                    duration={1000}
                  />
                  )
                </span>
              </span>
            </div>
            <CustomPicker
              value={nonStrikerId}
              options={[
                {
                  value: "",
                  label: "Solo",
                  sublabel: "No non-striker",
                },
                ...batterOptions,
              ]}
              disabledValues={[...outPlayerIds, strikerId].filter(Boolean)}
              onChange={setNonStrikerId}
              placeholder="Solo"
              compact
            />
          </div>
        </div>

        <div className="flex items-end gap-2.5">
          <div className="w-[48%] shrink-0">
            <div className="mb-1 flex items-baseline justify-between gap-1">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-300">
                <span>Bowler</span>
                {(isBabyOver || legalInCurrentOver === 3) && (
                  <span className="rounded bg-purple-100 px-1 py-px text-[8px] font-extrabold text-purple-800">
                    Baby
                  </span>
                )}
              </span>
              <span className="text-sm font-black leading-none text-neutral-900 dark:text-white">
                <AnimatedNumber
                  value={bowlerStats ? bowlerStats.runsConceded : 0}
                  duration={1000}
                />
                /
                <AnimatedNumber
                  value={bowlerStats ? bowlerStats.wickets : 0}
                  duration={1000}
                />
              </span>
            </div>
            <CustomPicker
              value={bowlerId}
              options={bowlerOptions}
              disabled={!canChangeBowler}
              disabledValues={
                bowlingRosterIds.length > 1 ? blockedBowlerIds : []
              }
              onChange={setBowlerId}
              placeholder="Bowler"
              compact
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-300">
                {isBabyOver ? "Baby Over" : "This Over"}
              </span>
              <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-300">
                {displayLegalInOver}/6
              </span>
            </div>
            <div
              ref={overScrollRef}
              className="flex h-9 items-center gap-2.5 overflow-x-auto whitespace-nowrap px-0.5"
            >
              {currentOverBalls.length === 0 ? (
                <span className="text-[11px] text-neutral-400">—</span>
              ) : (
                currentOverBalls.map((ball, idx) => (
                  <span
                    key={`${idx}-${ball.label}-${ball.runs}`}
                    className={`shrink-0 text-sm font-black  ${getDeliveryTextClass(
                      ball.label,
                    )}`}
                  >
                    {ball.label}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Separate Card: NB / DB / Run Out filter toggles */}
      <section className="flex items-center gap-2 rounded-2xl border border-neutral-200 p-2 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-800/40">
        <button
          type="button"
          onClick={() => {
            setExtraRunOut(false);
            setPendingExtraType(pendingExtraType === "NB" ? null : "NB");
          }}
          className={`flex-1 rounded-xl border py-2 text-xs font-bold transition-all active:scale-95 ${
            pendingExtraType === "NB"
              ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
              : "border-neutral-300 bg-transparent text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          }`}
        >
          NB
        </button>

        <button
          type="button"
          onClick={() => {
            setExtraRunOut(false);
            setPendingExtraType(pendingExtraType === "DB" ? null : "DB");
          }}
          className={`flex-1 rounded-xl border py-2 text-xs font-bold transition-all active:scale-95 ${
            pendingExtraType === "DB"
              ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
              : "border-neutral-300 bg-transparent text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          }`}
        >
          DB
        </button>

        <button
          type="button"
          disabled={activeInnings.wickets >= activeMaxWickets}
          onClick={() => onOpenRunOut(pendingExtraType, 0)}
          className="flex-1 rounded-xl border border-rose-500 bg-rose-600 py-2 text-xs font-bold text-white transition-all active:scale-95 disabled:opacity-40"
        >
          Run Out
        </button>

        <button
          type="button"
          onClick={onDeclare}
          className="flex-1 rounded-xl border border-purple-600 bg-purple-600 py-2 text-xs font-bold text-white transition-all active:scale-95"
        >
          Declare
        </button>
      </section>

      {/* Scoring Keypad */}
      <section className="rounded-3xl border border-neutral-200 p-3 backdrop-blur-xs dark:border-neutral-700">
        {/* Row 1: 0, 1, 2 | Row 2: 3, 4, 6 */}
        <div className="mb-2 grid grid-cols-3 gap-2">
          {RUN_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() =>
                pendingExtraType
                  ? extraRunOut
                    ? onOpenRunOut(pendingExtraType, r)
                    : onExtraRecord(pendingExtraType, r, false)
                  : onRunTap(r)
              }
              className={`flex h-12 items-center justify-center rounded-xl border text-lg font-bold transition-transform active:scale-90 ${
                r === 6
                  ? "border-lime-300 dark:border-lime-800 bg-lime-400/90 text-lime-950 inset-shadow-[0_0_5px] inset-shadow-lime-700"
                  : r === 4
                    ? "border-neutral-200 bg-neutral-800 text-neutral-100 inset-shadow-[0_0_5px] inset-shadow-neutral-200 dark:inset-shadow-neutral-700 dark:border-neutral-700 dark:bg-white dark:text-neutral-900"
                    : "border-neutral-200 bg-white text-neutral-900 dark:text-white dark:border-neutral-700 dark:bg-neutral-900"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Row 3: WD & OUT */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={Boolean(pendingExtraType)}
            onClick={onWideTap}
            className="flex h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white text-xs font-bold text-neutral-800 transition-transform active:scale-90 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            WD
          </button>
          <button
            type="button"
            disabled={
              !pendingExtraType && activeInnings.wickets >= activeMaxWickets
            }
            onClick={() =>
              pendingExtraType ? onExtraOutTap(pendingExtraType) : onWicketTap()
            }
            className="flex h-11 items-center justify-center rounded-xl border border-rose-500 bg-rose-600 text-xs font-bold text-white transition-transform active:scale-90 disabled:opacity-40"
          >
            {pendingExtraType ? `${pendingExtraType}+W` : "OUT"}
          </button>
        </div>
      </section>

      {/* Live Bowling Scorecard */}
      {bowlingRows.length > 0 && (
        <section className="rounded-3xl border border-neutral-200 p-3.5 backdrop-blur-xs dark:border-neutral-700">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
            <BiCricketBall className="size-4 text-neutral-800 dark:text-white" />
            <span>Bowling Scorecard</span>
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                <tr>
                  <th className="px-2.5 py-2">Bowler</th>
                  <th className="px-2 py-2 text-right">Ov</th>
                  <th className="px-2 py-2 text-right">R</th>
                  <th className="px-2 py-2 text-right">W</th>
                  <th className="px-2.5 py-2 text-right">Eco</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {bowlingRows.map(({ id, player, stats, economy }) => (
                  <tr key={id}>
                    <td className="px-2.5 py-2">
                      <span className="flex items-center gap-1.5">
                        <PlayerAvatar player={player} size="size-6" />
                        <span className="max-w-25 truncate font-semibold text-neutral-900 dark:text-neutral-200">
                          {player.name}
                        </span>
                        {id === jokerId && (
                          <span className="rounded bg-purple-100 px-1 py-px text-[9px] font-bold text-purple-800">
                            J
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right text-neutral-600 dark:text-neutral-400">
                      {formatOvers(stats.ballsBowled)}
                    </td>
                    <td className="px-2 py-2 text-right font-semibold text-neutral-900 dark:text-neutral-200">
                      {stats.runsConceded}
                    </td>
                    <td className="px-2 py-2 text-right font-black text-lime-700 dark:text-lime-400">
                      {stats.wickets}
                    </td>
                    <td className="px-2.5 py-2 text-right text-neutral-600 dark:text-neutral-400">
                      {economy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live Batting Scorecard (OUT batters ONLY) */}
      {outBatterRows.length > 0 && (
        <section className="rounded-3xl border border-neutral-200 p-3.5 backdrop-blur-xs dark:border-neutral-700">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
              <GiCricketBat className="size-4 text-neutral-800 dark:text-white" />
              <span>Out Batters</span>
            </h3>
            {dismissalInfoMsg && (
              <span className="animate-card-in truncate rounded-full border border-neutral-900 bg-neutral-900 px-2.5 py-0.5 text-[10px] font-bold text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800">
                {dismissalInfoMsg}
              </span>
            )}
          </div>
          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                <tr>
                  <th className="px-2.5 py-2">Batter</th>
                  <th className="px-1.5 py-2">Out</th>
                  <th className="px-1.5 py-2 text-right">R(B)</th>
                  <th className="px-1.5 py-2 text-right">SR</th>
                  <th className="px-1.5 py-2 text-right">4&apos;s</th>
                  <th className="px-2.5 py-2 text-right">6&apos;s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {outBatterRows.map(
                  ({
                    id,
                    player,
                    runs,
                    balls,
                    fours,
                    sixes,
                    sr,
                    dismissal,
                    dismissalType,
                    isKeeperCatch,
                    attributedPlayer,
                  }) => {
                    const actionText =
                      dismissalType === "CAUGHT"
                        ? isKeeperCatch
                          ? "Keeper caught by"
                          : "Caught by"
                        : dismissalType === "STUMPED"
                          ? "Stump by"
                          : dismissalType === "BOWLED"
                            ? "Bowled by"
                            : dismissal;

                    return (
                      <tr key={id}>
                        <td className="px-2.5 py-2">
                          <span className="flex items-center gap-1.5">
                            <PlayerAvatar player={player} size="size-6" />
                            <span className="max-w-20 truncate font-semibold text-neutral-900 dark:text-white">
                              {player.name}
                            </span>
                            {id === jokerId && (
                              <span className="rounded bg-purple-100 px-1 py-px text-[9px] font-bold text-purple-800">
                                J
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-1.5 py-2 text-[11px] font-semibold text-red-600 dark:text-red-400">
                          {dismissalType === "CAUGHT" ||
                          dismissalType === "STUMPED" ||
                          dismissalType === "BOWLED" ? (
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                              <span>
                                {dismissalType === "CAUGHT" && isKeeperCatch
                                  ? "WK caught"
                                  : actionText}
                              </span>
                              {attributedPlayer ? (
                                <button
                                  type="button"
                                  title={`${actionText} ${attributedPlayer.name}`}
                                  aria-label={`${actionText} ${attributedPlayer.name}`}
                                  onClick={() =>
                                    showDismissalInfo(
                                      `${actionText} ${attributedPlayer.name}`,
                                    )
                                  }
                                  className="shrink-0 rounded-full ring-1 ring-neutral-200 transition-transform active:scale-90 dark:ring-neutral-700"
                                >
                                  <PlayerAvatar
                                    player={attributedPlayer}
                                    size="size-5"
                                  />
                                </button>
                              ) : (
                                <span className="text-[10px] text-neutral-400">
                                  ?
                                </span>
                              )}
                            </span>
                          ) : dismissalType === "RUN_OUT" ? (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                              <LuZap className="size-3.5 shrink-0 text-amber-500" />
                              <span>Run out</span>
                            </span>
                          ) : dismissalType === "SELF_OUT" ? (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                              <WicketsIcon className="size-3.5 shrink-0 text-rose-500" />
                              <span>Self out</span>
                            </span>
                          ) : (
                            <span>{dismissal}</span>
                          )}
                        </td>
                        <td className="px-1.5 py-2 text-right font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                          {runs}
                          <span className="text-[10px] font-normal text-neutral-400">
                            ({balls})
                          </span>
                        </td>
                        <td className="px-1.5 py-2 text-right text-neutral-600 dark:text-neutral-300">
                          {sr}
                        </td>
                        <td className="px-1.5 py-2 text-right font-bold text-fuchsia-700 dark:text-fuchsia-400">
                          {fours}
                        </td>
                        <td className="px-2.5 py-2 text-right font-bold text-emerald-700 dark:text-emerald-400">
                          {sixes}
                        </td>
                      </tr>
                    );
                  },
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Partnerships Card */}
      {(activeInnings.partnerships?.length ?? 0) > 0 && (
        <section className="rounded-3xl border border-neutral-200 p-3.5 dark:border-neutral-700">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
            <LuArrowLeftRight className="size-3.5 text-neutral-800 dark:text-white" />
            <span>Partnerships</span>
          </h3>
          <ul className="flex flex-col gap-2.5">
            {[...activeInnings.partnerships].reverse().map((p, idx) => {
              const p1Id = p.batterIds[0] ?? null;
              const p2Id = p.batterIds[1] ?? null;
              const p1 = p1Id ? playersById[p1Id] : null;
              const p2 = p2Id ? playersById[p2Id] : null;
              const p1Runs = p1Id ? (p.batterRuns?.[p1Id] ?? 0) : 0;
              const p2Runs = p2Id ? (p.batterRuns?.[p2Id] ?? 0) : 0;
              const p1Balls = p1Id ? (p.batterBalls?.[p1Id] ?? 0) : 0;
              const p2Balls = p2Id ? (p.batterBalls?.[p2Id] ?? 0) : 0;
              const maxSideRuns = Math.max(1, p1Runs, p2Runs, p.runs);
              const leftPct = Math.min(100, (p1Runs / maxSideRuns) * 100);
              const rightPct = Math.min(100, (p2Runs / maxSideRuns) * 100);

              return (
                <li
                  key={`${idx}-${p.batterIds.join("-")}-${p.runs}-${p.balls}`}
                  className={`flex flex-col gap-2 rounded-2xl border px-3 py-2.5 text-xs ${
                    idx === 0 && !p.isOut
                      ? "border-lime-300 bg-lime-50/70 dark:border-lime-700/60 dark:bg-lime-950/30"
                      : "border-neutral-200 bg-neutral-50/60 dark:border-neutral-700 dark:bg-neutral-800/60"
                  }`}
                >
                  {/* Top row: Total partnership runs (balls) centered */}
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="text-xs font-black tabular-nums text-neutral-900 dark:text-white">
                      {p.runs}
                      <span className="ml-0.5 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                        ({p.balls})
                      </span>
                    </span>
                    {idx === 0 && !p.isOut && (
                      <span className="shrink-0 rounded bg-lime-400 px-1 py-px text-[8px] font-black uppercase text-lime-950">
                        Live
                      </span>
                    )}
                  </div>

                  {/* Main row: Left Player | Center Split Horizontal Bar | Right Player */}
                  <div className="flex items-center gap-2">
                    {/* Left Player */}
                    <div className="flex w-[31%] min-w-0 items-center gap-1.5">
                      {p1 && <PlayerAvatar player={p1} size="size-6" />}
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold leading-tight text-neutral-900 dark:text-white">
                          {p1?.name ?? "—"}
                        </p>
                        <p className="text-[10px] font-bold tabular-nums text-lime-700 dark:text-lime-400">
                          {p1Runs}
                          <span className="font-normal text-neutral-400">
                            ({p1Balls})
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Center Split Bar: grows left for Player 1, right for Player 2 */}
                    <div className="flex flex-1 items-center">
                      <div className="flex h-2.5 flex-1 justify-end overflow-hidden rounded-l-full bg-neutral-200/80 dark:bg-neutral-700/70">
                        <div
                          className="h-full rounded-l-full bg-lime-500 transition-all duration-500"
                          style={{ width: `${leftPct}%` }}
                        />
                      </div>
                      <div className="h-4 w-0.5 shrink-0 bg-neutral-400 dark:bg-neutral-500" />
                      <div className="flex h-2.5 flex-1 justify-start overflow-hidden rounded-r-full bg-neutral-200/80 dark:bg-neutral-700/70">
                        <div
                          className="h-full rounded-r-full bg-neutral-900 transition-all duration-500 dark:bg-white"
                          style={{ width: `${rightPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Right Player */}
                    <div className="flex w-[31%] min-w-0 items-center justify-end gap-1.5 text-right">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold leading-tight text-neutral-900 dark:text-white">
                          {p2?.name ?? "—"}
                        </p>
                        <p className="text-[10px] font-bold tabular-nums text-neutral-900 dark:text-neutral-200">
                          {p2Runs}
                          <span className="font-normal text-neutral-400">
                            ({p2Balls})
                          </span>
                        </p>
                      </div>
                      {p2 && <PlayerAvatar player={p2} size="size-6" />}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Completed Overs Summary Cards (every completed over, newest first) */}
      {activeInnings.completedOversSummary?.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {[...activeInnings.completedOversSummary].reverse().map((ov) => {
            const bowlers = ov.bowlerIds
              .map((id) => playersById[id])
              .filter(Boolean);
            const batters = ov.batterIds
              .map((id) => playersById[id])
              .filter(Boolean);
            return (
              <section
                key={`completed-ov-${ov.overNumber}`}
                className="rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h3 className="shrink-0 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
                      Over {ov.overNumber}
                    </h3>
                    {bowlers.map((b) => (
                      <span
                        key={b.id}
                        className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 py-0.5 pr-2 pl-0.5 text-[11px] font-bold text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                      >
                        <PlayerAvatar player={b} size="size-5" />
                        <span className="max-w-24 truncate">{b.name}</span>
                      </span>
                    ))}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="text-[11px] font-black text-neutral-900 dark:text-white">
                      {ov.runs}R · {ov.wickets}W
                    </span>
                    {onEditOverBowler && (
                      <button
                        type="button"
                        aria-label={`Edit bowler for over ${ov.overNumber}`}
                        onClick={() => {
                          vibrate(9);
                          setEditingOverNum((cur) =>
                            cur === ov.overNumber ? null : ov.overNumber,
                          );
                        }}
                        className="flex size-6 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 active:scale-90 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                      >
                        <LuPencil className="size-3" />
                      </button>
                    )}
                  </div>
                </div>

                {editingOverNum === ov.overNumber && onEditOverBowler && (
                  <div className="mb-2.5">
                    <CustomPicker
                      value={ov.bowlerIds[0] ?? ""}
                      options={bowlerOptions}
                      onChange={(newId) => {
                        onEditOverBowler(ov.overNumber, newId);
                        setEditingOverNum(null);
                      }}
                      placeholder="Select correct bowler"
                      compact
                    />
                  </div>
                )}

                {batters.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                      Faced:
                    </span>
                    {batters.map((bat) => (
                      <span
                        key={bat.id}
                        className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 py-0.5 pr-2 pl-0.5 text-[11px] font-semibold text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                      >
                        <PlayerAvatar player={bat} size="size-5" />
                        <span className="max-w-24 truncate">{bat.name}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {ov.balls.map((ball, idx) => (
                    <span
                      key={`ov-${ov.overNumber}-${idx}-${ball.label}-${ball.runs}`}
                      className={`rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs font-black dark:border-neutral-700 dark:bg-neutral-800 ${getDeliveryTextClass(
                        ball.label,
                      )}`}
                    >
                      {ball.label}
                    </span>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Carry over 1st Innings Scorecard during 2nd Innings */}
      {currentInnings === 2 && innings1 && (
        <section className="rounded-3xl border border-neutral-200 p-3.5 dark:border-neutral-700">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
              1st Innings Summary
            </h3>
            <span className="rounded-lg bg-neutral-100 px-2 py-0.5 text-xs font-black text-neutral-900 dark:bg-neutral-800 dark:text-white">
              {innings1.runs}/{innings1.wickets} (
              {formatOvers(innings1.legalBalls)})
            </span>
          </div>

          {/* 1st Innings Extras Bowled */}
          <div className="mb-3 grid grid-cols-4 gap-1.5 text-center">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
              <p className="text-sm font-black text-neutral-900 dark:text-white">
                {innings1.extras?.noBalls ?? 0}
              </p>
              <p className="text-[8px] font-bold uppercase text-neutral-500">
                NB
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
              <p className="text-sm font-black text-neutral-900 dark:text-white">
                {innings1.extras?.wides ?? 0}
              </p>
              <p className="text-[8px] font-bold uppercase text-neutral-500">
                WD
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
              <p className="text-sm font-black text-neutral-900 dark:text-white">
                {innings1.extras?.deadBalls ?? 0}
              </p>
              <p className="text-[8px] font-bold uppercase text-neutral-500">
                DB
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
              <p className="text-sm font-black text-amber-600 dark:text-amber-400">
                {innings1.illegalBalls ?? 0}
              </p>
              <p className="text-[8px] font-bold uppercase text-neutral-500">
                Illegal
              </p>
            </div>
          </div>

          <div className="mb-3 overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                <tr>
                  <th className="px-2.5 py-1.5">Batter</th>
                  <th className="px-1.5 py-1.5 text-right">R(B)</th>
                  <th className="px-1.5 py-1.5 text-right">4&apos;s</th>
                  <th className="px-2.5 py-1.5 text-right">6&apos;s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {innings1BattingRosterIds.map((pid) => {
                  const p = playersById[pid];
                  const st = innings1.playerStats?.[pid];
                  if (!p) return null;
                  const didBat =
                    (st?.ballsFaced ?? 0) > 0 ||
                    (st?.runs ?? 0) > 0 ||
                    innings1.outPlayerIds?.includes(pid);
                  const isOut = innings1.outPlayerIds?.includes(pid);
                  return (
                    <tr key={`i1-bat-${pid}`}>
                      <td className="px-2.5 py-1.5 font-semibold text-neutral-900 dark:text-white">
                        <span className="flex items-center gap-1.5">
                          <PlayerAvatar player={p} size="size-5" />
                          <span className="truncate">{p.name}</span>
                        </span>
                      </td>
                      <td className="px-1.5 py-1.5 text-right font-bold text-neutral-900 dark:text-white">
                        {didBat ? (
                          <>
                            {st?.runs ?? 0}
                            {!isOut ? "*" : ""}
                            <span className="ml-0.5 text-[10px] font-normal text-neutral-400">
                              ({st?.ballsFaced ?? 0})
                            </span>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-1.5 py-1.5 text-right font-bold text-fuchsia-700 dark:text-fuchsia-400">
                        {didBat ? (st?.fours ?? 0) : "-"}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {didBat ? (st?.sixes ?? 0) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                <tr>
                  <th className="px-2.5 py-1.5">Bowler</th>
                  <th className="px-1.5 py-1.5 text-right">Ov</th>
                  <th className="px-1.5 py-1.5 text-right">R</th>
                  <th className="px-2.5 py-1.5 text-right">W</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {innings1BowlingRosterIds
                  .filter((pid) => {
                    const st = innings1.playerStats?.[pid];
                    return st && (st.ballsBowled > 0 || st.runsConceded > 0);
                  })
                  .map((pid) => {
                    const p = playersById[pid];
                    const st = innings1.playerStats?.[pid];
                    if (!p || !st) return null;
                    return (
                      <tr key={`i1-bowl-${pid}`}>
                        <td className="px-2.5 py-1.5 font-semibold text-neutral-900 dark:text-white">
                          <span className="flex items-center gap-1.5">
                            <PlayerAvatar player={p} size="size-5" />
                            <span className="truncate">{p.name}</span>
                          </span>
                        </td>
                        <td className="px-1.5 py-1.5 text-right text-neutral-600 dark:text-neutral-400">
                          {formatOvers(st.ballsBowled)}
                        </td>
                        <td className="px-1.5 py-1.5 text-right font-semibold text-neutral-900 dark:text-white">
                          {st.runsConceded}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-black text-lime-700 dark:text-lime-400">
                          {st.wickets}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
