"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat, GiGloves } from "react-icons/gi";
import {
  LuArrowDownWideNarrow,
  LuArrowUpNarrowWide,
  LuChevronDown,
  LuClipboardList,
  LuClock,
  LuCrown,
  LuHistory,
  LuMapPin,
  LuMoon,
  LuSun,
  LuTrophy,
  LuUsers,
} from "react-icons/lu";
import {
  PiArrowLeftBold,
  PiChartBarBold,
  PiDownloadSimpleBold,
  PiTrashBold,
} from "react-icons/pi";
import {
  CustomPicker,
  LocationAvatar,
  PlayerAvatar,
} from "@/components/match/MatchPickers";
import {
  AnimatedNumber,
  DismissalBarChart,
  HorizontalBar,
  RadialRing,
  ScoreTrendChart,
  WicketsIcon,
} from "@/components/stats/StatsCharts";
import HoldDeleteModal, {
  downloadJsonFile,
  slugifyFilename,
  vibrate,
} from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import { formatOvers } from "@/helpers/matchUtils";
import {
  computeLocationStats,
  computeOverallTotals,
  computePlayerStats,
  computeRoleRank,
  formatMatchDate,
  getMatchUniquePlayerIds,
} from "@/helpers/statsUtils";
import {
  deleteMatch,
  exportMatchData,
  getDefaultLocationId,
  getLocations,
  getMatches,
  getMePlayerId,
  getPlayers,
  getSessionHoursMap,
  setDefaultLocationId,
} from "@/helpers/storage";

const TABS = [
  { id: "players", label: "Players", Icon: LuUsers },
  { id: "matches", label: "Matches", Icon: PiChartBarBold },
  { id: "teams", label: "Teams", Icon: LuTrophy },
  { id: "venues", label: "Venues", Icon: LuMapPin },
];

const INNINGS_FILTERS = [
  { id: "overall", label: "Overall", title: "Overall" },
  { id: "hitting", label: "Hitting", title: "Hitting (1st Innings)" },
  { id: "chasing", label: "Chasing", title: "Chasing (2nd Innings)" },
];

function RoleIcon({ roleTag, className = "size-3.5 text-neutral-600" }) {
  if (roleTag === "Batsman") return <GiCricketBat className={className} />;
  if (roleTag === "Bowler") return <BiCricketBall className={className} />;
  return (
    <span className="inline-flex items-center gap-0.5">
      <GiCricketBat className={className} />
      <BiCricketBall className={className} />
    </span>
  );
}

function formatMatchTime(isoDate) {
  if (!isoDate) return "";
  try {
    return new Date(isoDate).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function Stats() {
  const [hydrated, setHydrated] = useState(false);
  const [players, setPlayers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [matches, setMatches] = useState([]);
  const [activeTab, setActiveTab] = useState("players");
  const [inningsFilter, setInningsFilter] = useState("overall");
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [selectedLocationId, setSelectedLocationId] = useState("");
  const [defaultLocationId, setDefaultLocationIdState] = useState("");
  const [sessionHoursMap, setSessionHoursMap] = useState({});
  const [mePlayerId, setMePlayerId] = useState("");
  const [expandedMatchId, setExpandedMatchId] = useState(null);
  const [matchToDelete, setMatchToDelete] = useState(null);
  const [matchSortOrder, setMatchSortOrder] = useState("desc"); // "desc" = newest first

  useEffect(() => {
    const loadedPlayers = getPlayers();
    const loadedLocations = getLocations();
    const loadedMatches = getMatches();
    const savedMeId = getMePlayerId();
    setPlayers(loadedPlayers);
    setLocations(loadedLocations);
    setMatches(loadedMatches);
    setMePlayerId(savedMeId);
    const paramPlayerId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("player")
        : null;
    if (paramPlayerId && loadedPlayers.some((p) => p.id === paramPlayerId)) {
      setSelectedPlayerId(paramPlayerId);
      setActiveTab("players");
    } else if (savedMeId && loadedPlayers.some((p) => p.id === savedMeId)) {
      setSelectedPlayerId(savedMeId);
    }
    const savedDefaultLocId = getDefaultLocationId();
    setDefaultLocationIdState(savedDefaultLocId);
    setSessionHoursMap(getSessionHoursMap());
    const defaultLoc =
      (savedDefaultLocId &&
        loadedLocations.find((loc) => loc.id === savedDefaultLocId)) ||
      loadedLocations[0];
    if (defaultLoc) setSelectedLocationId(defaultLoc.id);
    setHydrated(true);
  }, []);

  const playersById = useMemo(() => {
    const map = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const locationsById = useMemo(() => {
    const map = {};
    for (const loc of locations) map[loc.id] = loc;
    return map;
  }, [locations]);

  const totals = useMemo(() => computeOverallTotals(matches), [matches]);
  const locationStats = useMemo(
    () => computeLocationStats(locations, matches, 2, sessionHoursMap),
    [locations, matches, sessionHoursMap],
  );
  const locationOptions = useMemo(
    () =>
      locations.map((loc) => ({
        value: loc.id,
        label: loc.name,
        sublabel: `₹${loc.rateBefore6PM} / ₹${loc.rateAfter6PM} per hr`,
        avatar: <LocationAvatar location={loc} />,
      })),
    [locations],
  );
  const selectedVenueStat = useMemo(
    () =>
      locationStats.find((item) => item.location.id === selectedLocationId) ??
      locationStats[0] ??
      null,
    [locationStats, selectedLocationId],
  );

  const selectedPlayer = playersById[selectedPlayerId] ?? null;
  const playerStats = useMemo(
    () =>
      selectedPlayerId
        ? computePlayerStats(selectedPlayerId, matches, inningsFilter)
        : null,
    [selectedPlayerId, matches, inningsFilter],
  );
  const roleRank = useMemo(
    () => computeRoleRank(selectedPlayer, players, matches),
    [selectedPlayer, players, matches],
  );

  const playerOptions = useMemo(
    () =>
      players.map((p) => ({
        value: p.id,
        label: p.name,
        sublabel: p.id === mePlayerId ? `Me · ${p.roleTag}` : p.roleTag,
        avatar: <PlayerAvatar player={p} />,
      })),
    [players, mePlayerId],
  );

  const sideTotal = totals.sideAWins + totals.sideBWins;
  const sideAPct = sideTotal > 0 ? (totals.sideAWins / sideTotal) * 100 : 50;

  const groupedMatches = useMemo(() => {
    const sorted = [...matches].sort((a, b) => {
      const tA = new Date(a.date ?? 0).getTime();
      const tB = new Date(b.date ?? 0).getTime();
      return matchSortOrder === "desc" ? tB - tA : tA - tB;
    });

    const groups = [];
    const byDate = new Map();
    for (const match of sorted) {
      const label = formatMatchDate(match.date) || "Unknown Date";
      if (!byDate.has(label)) {
        const group = { label, items: [] };
        byDate.set(label, group);
        groups.push(group);
      }
      byDate.get(label).items.push(match);
    }
    return groups;
  }, [matches, matchSortOrder]);

  function handleDownloadMatch(match) {
    const json = exportMatchData(match.id);
    const filename = `${slugifyFilename(
      `${match.sideA?.displayName ?? "team-a"}-vs-${match.sideB?.displayName ?? "team-b"}`,
      "match",
    )}-turf-tracker.json`;
    downloadJsonFile(json, filename);
  }

  function handleConfirmDeleteMatch() {
    if (!matchToDelete) return;
    const updated = deleteMatch(matchToDelete.id);
    setMatches(updated);
    if (expandedMatchId === matchToDelete.id) {
      setExpandedMatchId(null);
    }
    setMatchToDelete(null);
  }

  const activeTabLabel =
    TABS.find((t) => t.id === activeTab)?.label ?? "Players";

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32">
      {/* Sticky Top Bar: Back | Dynamic Page Title | 4 Tab Icons */}
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between gap-2 bg-white px-4 pt-4 pb-2.5 dark:bg-neutral-900">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            aria-label="Home"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-800 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <PiArrowLeftBold className="size-3.5" />
          </Link>

          <h1
            className={`${cookie.className} truncate text-3xl leading-none text-neutral-900 dark:text-white`}
          >
            {activeTabLabel} Stats
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-2xl border border-neutral-200/80 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900">
          {TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  vibrate(9);
                  setActiveTab(id);
                }}
                className={`flex size-8 items-center justify-center rounded-xl border transition-all duration-200 active:scale-90 ${
                  isActive
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {!hydrated ? (
        <p className="rounded-2xl border border-neutral-200 p-6 text-center text-xs text-neutral-500">
          Loading stats...
        </p>
      ) : (
        <>
          {/* TAB 1: PLAYER STATS */}
          {activeTab === "players" && (
            <div className="flex flex-col gap-3.5">
              {players.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center">
                  <p className="text-xs font-semibold text-neutral-600">
                    No players yet.
                  </p>
                  <Link
                    href="/players"
                    className="mt-3 inline-block rounded-xl border border-lime-200 bg-lime-400/90 px-4 py-2 text-xs font-bold text-lime-950"
                  >
                    Add Players
                  </Link>
                </div>
              ) : (
                <>
                  <div className="relative z-30 flex items-center gap-2">
                    <div className="w-[38%] shrink-0">
                      <CustomPicker
                        value={selectedPlayerId}
                        options={playerOptions}
                        onChange={setSelectedPlayerId}
                        placeholder="Player"
                        compact
                      />
                    </div>

                    <div className="grid flex-1 grid-cols-3 items-center gap-0.5 rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900">
                      {INNINGS_FILTERS.map((f) => {
                        const isActive = inningsFilter === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            aria-label={f.title}
                            title={f.title}
                            onClick={() => {
                              vibrate(9);
                              setInningsFilter(f.id);
                            }}
                            className={`rounded-lg border px-1.5 py-2 text-[11px] font-bold whitespace-nowrap transition-all duration-200 active:scale-95 ${
                              isActive
                                ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                                : "border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                            }`}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!selectedPlayer && (
                    <div className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center">
                      <LuUsers className="mx-auto mb-2 size-7 text-neutral-400" />
                      <p className="text-sm font-bold text-neutral-800">
                        Select a player
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Choose a player from the dropdown above to view stats,
                        or mark yourself as{" "}
                        <span className="font-bold text-neutral-700">Me</span>{" "}
                        in Players to load yours automatically.
                      </p>
                      {!mePlayerId && (
                        <Link
                          href="/players"
                          className="mt-3 inline-block rounded-xl border border-neutral-900 bg-neutral-900 px-4 py-2 text-xs font-bold text-white"
                        >
                          Set Me in Players
                        </Link>
                      )}
                    </div>
                  )}

                  {selectedPlayer && playerStats && (
                    <div
                      key={`${selectedPlayerId}-${inningsFilter}`}
                      className="animate-card-in flex flex-col gap-3.5"
                    >
                      {/* Selected Player Identity Strip */}
                      <section className="flex items-center gap-3.5 rounded-3xl border border-neutral-200 p-3.5 dark:border-neutral-700">
                        <PlayerAvatar player={selectedPlayer} size="size-14" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <RoleIcon
                              roleTag={selectedPlayer.roleTag}
                              className="size-4 shrink-0 text-neutral-700 dark:text-neutral-300"
                            />
                            <h2 className="truncate text-lg font-black text-neutral-900 dark:text-white">
                              {selectedPlayer.name}
                            </h2>
                          </div>
                          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                            {playerStats.matchesPlayed} match
                            {playerStats.matchesPlayed === 1 ? "" : "es"} played
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="flex flex-col rounded-xl bg-red-100 dark:bg-red-500 px-2.5 py-2 text-center">
                            <span className="text-xl font-black leading-none text-red-700 dark:text-white">
                              <AnimatedNumber value={playerStats.notOuts} />
                            </span>
                            <span className="text-[9px] font-bold uppercase text-red-800 dark:text-red-300">
                              N/O
                            </span>
                          </span>
                          <span className="flex flex-col rounded-xl bg-lime-100 dark:bg-lime-400/90 px-3 py-2 text-center">
                            <span className="text-xl font-black leading-none text-lime-700 dark:text-lime-950">
                              <AnimatedNumber value={playerStats.highScore} />
                            </span>
                            <span className="text-[9px] font-bold uppercase text-lime-800">
                              Best
                            </span>
                          </span>
                        </div>
                      </section>

                      {/* Player-Scoped Summary (No card, huge numbers) */}
                      <div className="grid grid-cols-3 py-2 text-center">
                        <div>
                          <p className="text-[65px] font-black leading-none text-neutral-900 dark:text-neutral-200">
                            <AnimatedNumber value={playerStats.matchesPlayed} />
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Matches
                          </p>
                        </div>
                        <div>
                          <p className="text-[65px] font-black leading-none text-lime-600 dark:text-lime-400">
                            <AnimatedNumber value={playerStats.totalRuns} />
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Total Runs
                          </p>
                        </div>
                        <div>
                          <p className="text-[65px] font-bold leading-none text-neutral-900 dark:text-neutral-200">
                            <AnimatedNumber value={playerStats.totalWickets} />
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Wickets
                          </p>
                        </div>
                      </div>

                      {/* Batted / Bowled vs Matches Played Pills */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="flex items-center justify-between rounded-2xl border border-neutral-200 px-3.5 py-2.5 dark:border-neutral-700 dark:bg-neutral-900">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            <GiCricketBat className="size-3.5 text-neutral-800 dark:text-white" />
                            <span>Batted</span>
                          </span>
                          <span className="text-sm font-black text-neutral-900 dark:text-white">
                            {playerStats.matchesBatted}
                            <span className="font-semibold text-neutral-400">
                              {" "}
                              / {playerStats.matchesPlayed}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center justify-between rounded-2xl border border-neutral-200 px-3.5 py-2.5 dark:border-neutral-700 dark:bg-neutral-900">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            <BiCricketBall className="size-3.5 text-neutral-800 dark:text-white" />
                            <span>Bowled</span>
                          </span>
                          <span className="text-sm font-black text-neutral-900 dark:text-white">
                            {playerStats.matchesBowled}
                            <span className="font-semibold text-neutral-400">
                              {" "}
                              / {playerStats.matchesPlayed}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* ===== GROUP 1: BATTING STATS ===== */}
                      <section className="rounded-3xl border border-neutral-200 p-4 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-900/40">
                        <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
                          <GiCricketBat className="size-4 text-neutral-800 dark:text-white" />
                          <span>Batting</span>
                        </h3>

                        <div className="mb-2 grid grid-cols-3 gap-2 text-center">
                          <div className="flex flex-col items-center justify-center rounded-2xl inset-shadow-[0_0_10px] inset-shadow-neutral-50/75 border border-neutral-200 bg-black p-2.5 dark:border-neutral-800 dark:bg-neutral-100 dark:inset-shadow-neutral-900/50">
                            <p className="text-2xl font-black text-white dark:text-neutral-900">
                              <AnimatedNumber value={playerStats.totalRuns} />
                            </p>
                            <p className="text-[10px] -mt-1 font-bold uppercase text-neutral-400 dark:text-neutral-600">
                              Runs
                            </p>
                          </div>
                          <div className="flex flex-col items-center justify-center rounded-2xl inset-shadow-[0_0_10px] inset-shadow-neutral-50/75 border border-neutral-200 bg-black p-2.5 dark:border-neutral-800 dark:bg-neutral-100 dark:inset-shadow-neutral-900/50">
                            <p className="text-2xl font-black text-white dark:text-neutral-900">
                              {playerStats.hasBattingAverage ? (
                                <AnimatedNumber
                                  value={playerStats.battingAverage}
                                  decimals={1}
                                />
                              ) : (
                                "—"
                              )}
                            </p>
                            <p className="text-[10px] -mt-1 font-bold uppercase text-neutral-400 dark:text-neutral-600">
                              Avg
                            </p>
                          </div>
                          <div className="flex flex-col items-center justify-center rounded-2xl inset-shadow-[0_0_10px] inset-shadow-neutral-50/75 border border-neutral-200 bg-black p-2.5 dark:border-neutral-800 dark:bg-neutral-100 dark:inset-shadow-neutral-900/50">
                            <p className="text-2xl font-black text-white dark:text-neutral-900">
                              <AnimatedNumber value={playerStats.strikeRate} />
                            </p>
                            <p className="text-[10px] font-bold -mt-1 uppercase text-neutral-400 dark:text-neutral-600">
                              SR
                            </p>
                          </div>
                        </div>

                        <ScoreTrendChart
                          scoreLog={playerStats.scoreLog}
                          animKey={`${selectedPlayerId}-${inningsFilter}`}
                        />
                      </section>

                      {/* 50's & 100's + Best Partnership (side by side) */}
                      {(() => {
                        const hp = playerStats.highestPartnershipDetail;
                        const partnerId = hp?.batterIds?.find(
                          (id) => id !== selectedPlayerId,
                        );
                        const partner = partnerId
                          ? (playersById[partnerId] ?? null)
                          : null;
                        const selfRuns = Number(
                          hp?.batterRuns?.[selectedPlayerId] ?? 0,
                        );
                        const selfBalls = Number(
                          hp?.batterBalls?.[selectedPlayerId] ?? 0,
                        );
                        const partnerRuns = partnerId
                          ? Number(hp?.batterRuns?.[partnerId] ?? 0)
                          : 0;
                        const partnerBalls = partnerId
                          ? Number(hp?.batterBalls?.[partnerId] ?? 0)
                          : 0;
                        const hasValidPartnership = Boolean(hp && partner);
                        return (
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="grid grid-cols-2 gap-2">
                              <section className="flex flex-col justify-between rounded-3xl border border-amber-200/80 p-3 inset-shadow-[0_-28px_18px_-18px] inset-shadow-amber-100/80 dark:border-amber-700/40 dark:inset-shadow-amber-900/40">
                                <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                                  <span>50&apos;s</span>
                                </div>
                                <p className="text-4xl font-black leading-none text-amber-900 dark:text-amber-300">
                                  <AnimatedNumber
                                    value={playerStats.totalFifties ?? 0}
                                  />
                                </p>
                                <p className="mt-1 truncate text-[9px] font-medium text-amber-700/80 dark:text-amber-400/70">
                                  50+ runs
                                </p>
                              </section>

                              <section className="flex flex-col justify-between rounded-3xl border border-violet-200/80 p-3 inset-shadow-[0_-28px_18px_-18px] inset-shadow-violet-100/80 dark:border-violet-700/40 dark:inset-shadow-violet-900/40">
                                <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-400">
                                  <span>100&apos;s</span>
                                </div>
                                <p className="text-4xl font-black leading-none text-violet-900 dark:text-violet-300">
                                  <AnimatedNumber
                                    value={playerStats.totalHundreds ?? 0}
                                  />
                                </p>
                                <p className="mt-1 truncate text-[9px] font-medium text-violet-700/80 dark:text-violet-400/70">
                                  100+ runs
                                </p>
                              </section>
                            </div>

                            <section className="flex flex-col justify-between rounded-3xl border border-neutral-200 p-3 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-900/40">
                              <div className="flex items-center justify-between gap-1">
                                <p className="truncate text-[9px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                                  Best Partnership
                                </p>
                                {hasValidPartnership && hp.extras > 0 && (
                                  <span className="shrink-0 text-[9px] font-semibold text-neutral-400">
                                    +{hp.extras} ext
                                  </span>
                                )}
                              </div>

                              {hasValidPartnership ? (
                                <>
                                  <p className="mt-1 text-2xl font-black leading-none text-neutral-900 dark:text-white">
                                    <AnimatedNumber value={hp.runs} />
                                    <span className="ml-0.5 text-xs font-semibold text-neutral-400">
                                      ({hp.balls})
                                    </span>
                                  </p>
                                  <div className="mt-2 flex items-center justify-between gap-1.5">
                                    <div className="flex min-w-0 items-center gap-1">
                                      <PlayerAvatar
                                        player={selectedPlayer}
                                        size="size-6"
                                      />
                                      <span className="truncate text-[10px] font-bold text-neutral-800 dark:text-neutral-200">
                                        {selfRuns}({selfBalls})
                                      </span>
                                    </div>
                                    <div className="flex min-w-0 items-center gap-1">
                                      <span className="truncate text-[10px] font-bold text-neutral-800 dark:text-neutral-200">
                                        {partnerRuns}({partnerBalls})
                                      </span>
                                      <PlayerAvatar
                                        player={partner}
                                        size="size-6"
                                      />
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <p className="mt-2 text-2xl font-black leading-none text-neutral-400">
                                  —
                                </p>
                              )}
                            </section>
                          </div>
                        );
                      })()}

                      {/* Balls Faced + Won With Team (side by side) */}
                      <div
                        className={`grid gap-2.5 ${inningsFilter === "overall" ? "grid-cols-2" : "grid-cols-1"}`}
                      >
                        <section className="flex flex-col justify-between rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-900/40">
                          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            <BiCricketBall className="size-3.5 text-neutral-800 dark:text-neutral-200" />
                            <span>Balls Faced</span>
                          </div>
                          <div>
                            <p className="text-5xl font-black leading-none text-neutral-900 dark:text-neutral-200">
                              <AnimatedNumber
                                value={playerStats.totalBallsFaced}
                              />
                            </p>
                            <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                              Legal deliveries
                            </p>
                          </div>
                        </section>

                        {inningsFilter === "overall" && (
                          <section className="flex flex-col justify-between rounded-3xl border dark:border-lime-800/35 border-green-800/10 p-3.5 inset-shadow-[0_-28px_18px_-18px] dark:inset-shadow-lime-950/50 inset-shadow-green-50">
                            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                              <LuTrophy className="size-3.5 text-lime-600" />
                              <span>Won With Team</span>
                            </div>
                            <div>
                              <p className="text-5xl font-black leading-none dark:text-lime-500 text-lime-800">
                                <AnimatedNumber
                                  value={playerStats.winningTeamMatches}
                                />
                              </p>
                              <p className="mt-1 text-[11px] font-semibold text-lime-700">
                                {Math.round(playerStats.teamWinRate)}% win rate
                              </p>
                            </div>
                          </section>
                        )}
                      </div>

                      {/* 4-Column Row: 6's (emerald), 4's (fuchsia), Dots (neutral-300), 1's (cyan) */}
                      <div className="grid grid-cols-4 gap-2">
                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-emerald-100/75 px-2 py-4 text-center text-emerald-900 inset-shadow-[0_-28px_25px_-25px] inset-shadow-emerald-100/80 dark:border-emerald-800/40 dark:text-emerald-500 dark:inset-shadow-emerald-800/40">
                          <p className="text-3xl font-black leading-none">
                            <AnimatedNumber value={playerStats.totalSixes} />
                          </p>
                          <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-500 dark:text-emerald-300/50">
                            6&apos;s
                          </p>
                        </section>

                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-fuchsia-100/50 px-2 py-4 text-center text-fuchsia-900 inset-shadow-[0_-28px_25px_-25px] inset-shadow-fuchsia-100/80 dark:border-fuchsia-400/25 dark:text-fuchsia-400 dark:inset-shadow-fuchsia-300/50">
                          <p className="text-3xl font-black leading-none">
                            <AnimatedNumber value={playerStats.totalFours} />
                          </p>
                          <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-fuchsia-400 dark:text-fuchsia-300/50">
                            4&apos;s
                          </p>
                        </section>

                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-neutral-100 px-2 py-4 text-center text-neutral-700 inset-shadow-[0_-28px_25px_-25px] inset-shadow-neutral-200 dark:border-neutral-700 dark:text-white dark:inset-shadow-neutral-500">
                          <p className="text-3xl font-black leading-none">
                            <AnimatedNumber value={playerStats.totalDots} />
                          </p>
                          <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-400">
                            Dots
                          </p>
                        </section>

                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-cyan-100/75 px-2 py-4 text-center text-cyan-900 inset-shadow-[0_-28px_25px_-25px] inset-shadow-cyan-100/80 dark:border-cyan-200/30 dark:text-cyan-400 dark:inset-shadow-cyan-300/30">
                          <p className="text-3xl font-black leading-none">
                            <AnimatedNumber value={playerStats.totalSingles} />
                          </p>
                          <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-500 dark:text-cyan-300/50">
                            1&apos;s
                          </p>
                        </section>
                      </div>

                      {/* Red 3D Out Breakdown Card (Batting) */}
                      <section className="rounded-3xl border dark:border-red-300/10 border-red-700/10 p-4 text-white inset-shadow-[0_-28px_18px_-18px] dark:inset-shadow-red-400/10 inset-shadow-red-50">
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="flex items-center gap-0.5 text-xs font-bold uppercase tracking-wide text-red-400">
                            <WicketsIcon className="size-4 text-red-400" />
                            <span>Out</span>
                          </h3>
                          <span className="text-sm font-black leading-none text-red-400">
                            <AnimatedNumber
                              value={
                                (playerStats.dismissalCounts?.CAUGHT ?? 0) +
                                (playerStats.dismissalCounts?.STUMPED ?? 0) +
                                (playerStats.dismissalCounts?.BOWLED ?? 0) +
                                (playerStats.dismissalCounts?.RUN_OUT ?? 0) +
                                (playerStats.dismissalCounts?.SELF_OUT ?? 0)
                              }
                            />
                          </span>
                        </div>
                        <DismissalBarChart
                          dismissalCounts={playerStats.dismissalCounts}
                        />
                      </section>

                      {/* ===== GROUP 2: BOWLING STATS ===== */}
                      <section className="rounded-3xl border border-neutral-200 p-4 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-200 dark:border-neutral-700 dark:inset-shadow-neutral-900/40">
                        <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
                          <BiCricketBall className="size-4 text-neutral-800 dark:text-white" />
                          <span>Bowling</span>
                        </h3>

                        <div className="grid grid-cols-4 gap-2 text-center">
                          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2 dark:border-neutral-700 dark:bg-neutral-800/70">
                            <p className="text-lg font-black text-neutral-900 dark:text-neutral-200">
                              {playerStats.totalWickets}
                            </p>
                            <p className="text-[9px] font-bold uppercase text-neutral-500 dark:text-neutral-400">
                              Wickets
                            </p>
                          </div>
                          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2 dark:border-neutral-700 dark:bg-neutral-800/70">
                            <p className="text-lg font-black text-neutral-900 dark:text-neutral-200">
                              {playerStats.totalLegalBallsBowled > 0
                                ? formatOvers(playerStats.totalLegalBallsBowled)
                                : playerStats.totalOversBowled.toFixed(1)}
                            </p>
                            <p className="text-[9px] font-bold uppercase text-neutral-500 dark:text-neutral-400">
                              Overs
                            </p>
                          </div>
                          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2 dark:border-neutral-700 dark:bg-neutral-800/70">
                            <p className="text-lg font-black text-neutral-900 dark:text-neutral-200">
                              {playerStats.totalMaidenOvers ?? 0}
                            </p>
                            <p className="text-[9px] font-bold uppercase text-neutral-500 dark:text-neutral-400">
                              Maidens
                            </p>
                          </div>
                          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2 dark:border-neutral-700 dark:bg-neutral-800/70">
                            <p className="text-lg font-black text-neutral-900 dark:text-neutral-200">
                              {playerStats.economyRate.toFixed(1)}
                            </p>
                            <p className="text-[9px] font-bold uppercase text-neutral-500 dark:text-neutral-400">
                              Econ
                            </p>
                          </div>
                        </div>
                      </section>

                      {/* 3-Column Row: No Balls, Wides, Dead Balls (Bowling) */}
                      <div className="grid grid-cols-3 gap-2">
                        <section className="flex min-h-20 flex-col-reverse items-center justify-center rounded-2xl border border-neutral-200 px-2 py-4 text-center text-neutral-900 inset-shadow-[0_-28px_25px_-25px] dark:inset-shadow-neutral-700/70 inset-shadow-neutral-200/65 dark:border-neutral-700 dark:text-neutral-200">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            No Balls
                          </p>
                          <p className=" text-5xl font-black leading-none">
                            <AnimatedNumber value={playerStats.totalNoBalls} />
                          </p>
                        </section>

                        <section className="flex min-h-20 flex-col-reverse items-center justify-center rounded-2xl border border-neutral-200 px-2 py-4 text-center text-neutral-900 inset-shadow-[0_-28px_25px_-25px] dark:inset-shadow-neutral-700/70 inset-shadow-neutral-200/65 dark:border-neutral-700 dark:text-neutral-200">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Wides
                          </p>
                          <p className=" text-5xl font-black leading-none">
                            <AnimatedNumber value={playerStats.totalWides} />
                          </p>
                        </section>

                        <section className="flex min-h-20 flex-col-reverse items-center justify-center rounded-2xl border border-neutral-200 px-2 py-4 text-center text-neutral-900 inset-shadow-[0_-28px_25px_-25px] dark:inset-shadow-neutral-700/70 inset-shadow-neutral-200/65 dark:border-neutral-700 dark:text-neutral-200">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Dead Balls
                          </p>
                          <p className=" text-5xl font-black leading-none">
                            <AnimatedNumber
                              value={playerStats.totalDeadBalls}
                            />
                          </p>
                        </section>
                      </div>

                      {/* Catches & Role Ranking */}
                      <div
                        className={`grid gap-2.5 ${inningsFilter === "overall" ? "grid-cols-2" : "grid-cols-1"}`}
                      >
                        <section className="flex flex-col justify-between rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-900/40">
                          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            <GiGloves className="size-3.5 text-neutral-800 dark:text-neutral-200" />
                            <span>Catches</span>
                          </div>
                          <div>
                            <p className="text-3xl font-black leading-none text-neutral-900 dark:text-neutral-200">
                              <AnimatedNumber
                                value={playerStats.totalCatches}
                              />
                            </p>
                            <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                              {playerStats.totalKeeperCatches > 0
                                ? `${playerStats.totalKeeperCatches} WK catch${playerStats.totalKeeperCatches === 1 ? "" : "es"}`
                                : "Taken in matches"}
                            </p>
                          </div>
                        </section>

                        {inningsFilter === "overall" && (
                          <section className="flex flex-col justify-between rounded-3xl border dark:border-lime-700 border-lime-200 bg-lime-400/90 p-3.5 text-lime-950 inset-shadow-[0_0_6px] inset-shadow-lime-700">
                            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-lime-900">
                              <RoleIcon
                                roleTag={selectedPlayer.roleTag}
                                className="size-3.5 text-lime-950"
                              />
                              <span>{roleRank.label}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-2xl font-extrabold leading-none text-lime-950">
                                  OF
                                </p>
                                <p className="truncate text-[11px] font-semibold text-lime-900">
                                  {roleRank.total} {selectedPlayer.roleTag}
                                  {roleRank.total === 1 ? "" : "s"}
                                </p>
                              </div>
                              <p className="shrink-0 self-center text-5xl font-black leading-none tracking-tight text-lime-950">
                                #<AnimatedNumber value={roleRank.rank} />
                              </p>
                            </div>
                          </section>
                        )}
                      </div>

                      {/* Captaincy + History side by side (Overall only) */}
                      {inningsFilter === "overall" && (
                        <div className="grid grid-cols-[1.45fr_1fr] gap-2.5">
                          <section className="flex flex-col justify-between gap-2 rounded-3xl border border-neutral-200 bg-neutral-950 p-3.5 text-white inset-shadow-[0_0_12px] inset-shadow-neutral-200 dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:inset-shadow-[0_0_12px] dark:inset-shadow-neutral-900/50">
                            <h3 className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-neutral-400 dark:text-neutral-700">
                              <LuCrown className="size-3.5 text-amber-400 dark:text-amber-600" />
                              <span>Captaincy</span>
                            </h3>
                            <div className="flex items-center justify-between gap-2">
                              <div className="grid grid-cols-2 gap-1">
                                <div className="text-center">
                                  <p className="text-4xl font-black leading-none text-white dark:text-neutral-900">
                                    <AnimatedNumber
                                      value={playerStats.matchesCaptained}
                                    />
                                  </p>
                                  <p className="mt-0.5 text-[8px] font-bold uppercase text-neutral-400 dark:text-neutral-700">
                                    Captained
                                  </p>
                                </div>
                                <div className="text-center">
                                  <p className="text-4xl font-black leading-none text-lime-400 dark:text-lime-700">
                                    <AnimatedNumber
                                      value={playerStats.captainWins}
                                    />
                                  </p>
                                  <p className="mt-0.5 text-[8px] font-bold uppercase text-neutral-400 dark:text-neutral-700">
                                    Wins
                                  </p>
                                </div>
                              </div>

                              <RadialRing
                                percentage={playerStats.captainWinRate}
                                size={80}
                                strokeWidth={6}
                                color="#a3e635"
                                trackColor="#404040"
                                label={
                                  <span className="text-lg font-black text-white dark:text-neutral-900">
                                    {Math.round(playerStats.captainWinRate)}%
                                  </span>
                                }
                              />
                            </div>
                          </section>

                          <section className="flex max-h-35 flex-col rounded-3xl border dark:border-neutral-700 border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] dark:inset-shadow-neutral-800 inset-shadow-neutral-100">
                            <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                              <span className="inline-flex items-center gap-1">
                                <LuHistory className="size-3.5 text-neutral-700 dark:text-neutral-300" />
                                <span>History</span>
                              </span>
                              <span className="text-neutral-900 dark:text-white">
                                {playerStats.scoreLog.length}
                              </span>
                            </div>
                            {playerStats.scoreLog.length === 0 ? (
                              <p className="text-[11px] text-neutral-400">
                                No matches yet
                              </p>
                            ) : (
                              <ul className="flex max-h-36 flex-col gap-1.5 overflow-y-auto pr-0.5">
                                {[...playerStats.scoreLog]
                                  .reverse()
                                  .map((entry) => (
                                    <li key={entry.matchId}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          vibrate(9);
                                          setExpandedMatchId(entry.matchId);
                                          setActiveTab("matches");
                                        }}
                                        className="flex w-full items-center justify-between rounded-xl border border-neutral-200/70 bg-neutral-50 px-2.5 py-2.5 text-left text-xs font-semibold text-neutral-800 transition-colors hover:bg-lime-100 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:bg-neutral-700"
                                      >
                                        <span className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                                          {entry.date || "Match"}
                                        </span>
                                        <span className="ml-1 shrink-0 font-black text-neutral-900 dark:text-white">
                                          {entry.runs}
                                          {entry.notOut ? "*" : ""}
                                        </span>
                                      </button>
                                    </li>
                                  ))}
                              </ul>
                            )}
                          </section>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: MATCH SCORECARDS */}
          {activeTab === "matches" && (
            <div className="flex flex-col gap-3">
              {matches.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center">
                  <p className="text-xs font-semibold text-neutral-600">
                    No saved matches yet.
                  </p>
                  <Link
                    href="/match"
                    className="mt-3 inline-block rounded-xl border border-neutral-200 bg-neutral-900 px-4 py-2 text-xs font-bold text-white"
                  >
                    Start a Match
                  </Link>
                </div>
              ) : (
                <>
                  {/* Sort toggle: Newest / Oldest */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide bg-neutral-300 dark:bg-neutral-700 px-2 py-0.5 rounded-full text-neutral-900 dark:text-neutral-100">
                      {matches.length}{" "}
                      {matches.length === 1 ? "Match" : "Matches"}
                    </span>
                    <div className="inline-flex items-center gap-1 rounded-2xl border border-neutral-200 bg-white/70 p-1 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-900">
                      <button
                        type="button"
                        onClick={() => {
                          vibrate(9);
                          setMatchSortOrder("desc");
                        }}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-all active:scale-95 ${
                          matchSortOrder === "desc"
                            ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                            : "border-transparent bg-transparent text-neutral-600 dark:text-neutral-300"
                        }`}
                      >
                        <LuArrowDownWideNarrow className="size-3.5" />
                        <span>Newest</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          vibrate(9);
                          setMatchSortOrder("asc");
                        }}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-all active:scale-95 ${
                          matchSortOrder === "asc"
                            ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                            : "border-transparent bg-transparent text-neutral-600 dark:text-neutral-300"
                        }`}
                      >
                        <LuArrowUpNarrowWide className="size-3.5" />
                        <span>Oldest</span>
                      </button>
                    </div>
                  </div>

                  {groupedMatches.map((group) => (
                    <section
                      key={group.label}
                      className="flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between px-1">
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-700 dark:text-white">
                          {group.label}
                        </h2>
                        <span className="text-[10px] font-bold text-neutral-400">
                          {group.items.length}{" "}
                          {group.items.length === 1 ? "match" : "matches"}
                        </span>
                      </div>

                      {group.items.map((match) => {
                        const isOpen = expandedMatchId === match.id;
                        const capA =
                          playersById[match.sideA?.captainId] ?? null;
                        const capB =
                          playersById[match.sideB?.captainId] ?? null;
                        const venue = locationsById[match.locationId] ?? null;
                        const participantIds = getMatchUniquePlayerIds(match);
                        const tossCap =
                          match.tossWinnerSide === "SIDE_A" ? capA : capB;
                        const timeLabel = formatMatchTime(
                          match.endedAt || match.startedAt || match.date,
                        );
                        const computedMinutes =
                          typeof match.durationMinutes === "number" &&
                          match.durationMinutes > 0
                            ? match.durationMinutes
                            : match.startedAt && match.endedAt
                              ? Math.max(
                                  1,
                                  Math.round(
                                    (new Date(match.endedAt).getTime() -
                                      new Date(match.startedAt).getTime()) /
                                      60000,
                                  ),
                                )
                              : null;
                        const durationLabel =
                          computedMinutes != null
                            ? `${computedMinutes} min`
                            : null;
                        const firstInningsSide =
                          match.firstInningsSide ?? "SIDE_A";
                        const sideAInningsTag =
                          firstInningsSide === "SIDE_A" ? "1st Inn" : "2nd Inn";
                        const sideBInningsTag =
                          firstInningsSide === "SIDE_B" ? "1st Inn" : "2nd Inn";

                        return (
                          <article
                            key={match.id}
                            className="rounded-3xl border border-neutral-200 p-3.5 backdrop-blur-xs dark:border-neutral-700"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMatchId(isOpen ? null : match.id)
                              }
                              className="w-full text-left"
                            >
                              <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                                <span className="flex flex-wrap items-center gap-1.5">
                                  <span>
                                    {match.totalOvers} Ov ·{" "}
                                    {participantIds.length} Players
                                  </span>
                                  {(timeLabel || durationLabel) && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-1.5 py-0.5 text-[9px] font-bold normal-case tracking-normal text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                      <LuClock className="size-2.5" />
                                      {[timeLabel, durationLabel]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    </span>
                                  )}
                                </span>
                                <LuChevronDown
                                  className={`size-4 shrink-0 text-neutral-500 transition-transform ${
                                    isOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-1.5">
                                  {capA && (
                                    <PlayerAvatar player={capA} size="size-7" />
                                  )}
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-neutral-900 dark:text-neutral-200">
                                      {match.sideA?.displayName ?? "Team A"}
                                    </p>
                                    <div className="flex items-center gap-1.5">
                                      <p className="text-sm font-black text-neutral-900 dark:text-neutral-200">
                                        {match.sideA?.score ?? 0}/
                                        {match.sideA?.wickets ?? 0}
                                      </p>
                                      <span className="shrink-0 rounded bg-neutral-100 px-1 py-px text-[9px] font-extrabold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                        {sideAInningsTag}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <span
                                  className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-extrabold ${
                                    match.winnerSide === "SIDE_A"
                                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                      : "bg-lime-100 text-lime-950"
                                  }`}
                                >
                                  {match.winnerSide === "SIDE_A"
                                    ? `${capA?.name ?? "A"} Won`
                                    : match.winnerSide === "SIDE_B"
                                      ? `${capB?.name ?? "B"} Won`
                                      : "Tied"}
                                </span>

                                <div className="flex min-w-0 items-center justify-end gap-1.5 text-right">
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-neutral-900 dark:text-neutral-200">
                                      {match.sideB?.displayName ?? "Team B"}
                                    </p>
                                    <div className="flex items-center justify-end gap-1.5">
                                      <span className="shrink-0 rounded bg-neutral-100 px-1 py-px text-[9px] font-extrabold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                        {sideBInningsTag}
                                      </span>
                                      <p className="text-sm font-black text-neutral-900 dark:text-neutral-200">
                                        {match.sideB?.score ?? 0}/
                                        {match.sideB?.wickets ?? 0}
                                      </p>
                                    </div>
                                  </div>
                                  {capB && (
                                    <PlayerAvatar player={capB} size="size-7" />
                                  )}
                                </div>
                              </div>
                            </button>

                            {isOpen && (
                              <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                                  <span className="inline-flex items-center gap-1.5">
                                    {venue && (
                                      <LocationAvatar
                                        location={venue}
                                        size="size-5"
                                      />
                                    )}
                                    <span className="font-semibold">
                                      {venue?.name ?? "Unknown Turf"}
                                    </span>
                                  </span>

                                  <Link
                                    href={`/matches/${match.id}`}
                                    onClick={() => vibrate(9)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-white transition-transform active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                                  >
                                    <LuClipboardList className="size-3.5" />
                                    <span>Scorecard</span>
                                  </Link>

                                  {tossCap && (
                                    <span>
                                      Toss:{" "}
                                      <strong className="text-neutral-900 dark:text-neutral-200">
                                        {tossCap.name}
                                      </strong>
                                    </span>
                                  )}
                                </div>

                                {/* Batting & Bowling Scorecard Table (Grouped by Team) */}
                                <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                                      <tr>
                                        <th className="px-2.5 py-2">Player</th>
                                        <th className="px-1.5 py-2 text-right">
                                          R(B)
                                        </th>
                                        <th className="px-1.5 py-2 text-right">
                                          Spell
                                        </th>
                                        <th className="px-1.5 py-2 text-right">
                                          4&apos;s
                                        </th>
                                        <th className="px-2.5 py-2 text-right">
                                          6&apos;s
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                      {[
                                        {
                                          key: "teamA",
                                          label:
                                            match.sideA?.displayName ??
                                            "Team A",
                                          score: `${match.sideA?.score ?? 0}/${match.sideA?.wickets ?? 0}`,
                                          captain: capA,
                                          ids: (
                                            match.sideA?.playerIds ?? []
                                          ).filter(
                                            (pid) => pid !== match.jokerId,
                                          ),
                                        },
                                        {
                                          key: "teamB",
                                          label:
                                            match.sideB?.displayName ??
                                            "Team B",
                                          score: `${match.sideB?.score ?? 0}/${match.sideB?.wickets ?? 0}`,
                                          captain: capB,
                                          ids: (
                                            match.sideB?.playerIds ?? []
                                          ).filter(
                                            (pid) => pid !== match.jokerId,
                                          ),
                                        },
                                        ...(match.jokerId
                                          ? [
                                              {
                                                key: "joker",
                                                label: "Joker (Both Teams)",
                                                score: null,
                                                captain: null,
                                                ids: [match.jokerId],
                                              },
                                            ]
                                          : []),
                                      ]
                                        .filter((group) => group.ids.length > 0)
                                        .map((group) => (
                                          <Fragment key={group.key}>
                                            <tr
                                              className={
                                                group.key === "joker"
                                                  ? "bg-purple-50/70 dark:bg-purple-950/50"
                                                  : "bg-neutral-100/80 dark:bg-neutral-800"
                                              }
                                            >
                                              <td
                                                colSpan={5}
                                                className="px-2.5 py-1.5"
                                              >
                                                <div className="flex items-center justify-between gap-2">
                                                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-neutral-700 dark:text-neutral-200">
                                                    {group.captain && (
                                                      <PlayerAvatar
                                                        player={group.captain}
                                                        size="size-4"
                                                      />
                                                    )}
                                                    <span className="truncate">
                                                      {group.label}
                                                    </span>
                                                  </span>
                                                  {group.score && (
                                                    <span className="shrink-0 text-[10px] font-black text-neutral-900 dark:text-white">
                                                      {group.score}
                                                    </span>
                                                  )}
                                                </div>
                                              </td>
                                            </tr>
                                            {group.ids.map((pid) => {
                                              const p = playersById[pid];
                                              const perf =
                                                match.playerPerformances?.[pid];
                                              const isJoker =
                                                match.jokerId === pid;
                                              const bowledBalls = Number(
                                                perf?.ballsBowled ?? 0,
                                              );
                                              const oversNum = Number(
                                                perf?.oversBowled ?? 0,
                                              );
                                              const runsGiven = Number(
                                                perf?.runsConceded ?? 0,
                                              );
                                              const wkts = Number(
                                                perf?.wickets ?? 0,
                                              );
                                              const didBowl =
                                                bowledBalls > 0 ||
                                                oversNum > 0 ||
                                                runsGiven > 0 ||
                                                wkts > 0;
                                              const legacyOversWhole =
                                                Math.floor(oversNum);
                                              const legacyBalls = Math.round(
                                                (oversNum - legacyOversWhole) *
                                                  6,
                                              );
                                              const oversLabel =
                                                bowledBalls > 0
                                                  ? formatOvers(bowledBalls)
                                                  : oversNum > 0
                                                    ? `${legacyOversWhole}.${legacyBalls}`
                                                    : "0.0";
                                              return (
                                                <tr key={`${group.key}-${pid}`}>
                                                  <td className="px-2.5 py-2">
                                                    <span className="flex items-center gap-1.5">
                                                      {p && (
                                                        <PlayerAvatar
                                                          player={p}
                                                          size="size-6"
                                                        />
                                                      )}
                                                      <span className="max-w-27.5 truncate font-semibold text-neutral-900 dark:text-white">
                                                        {p?.name ?? "Player"}
                                                      </span>
                                                      {isJoker && (
                                                        <span className="rounded bg-purple-100 px-1 py-px text-[9px] font-bold text-purple-800">
                                                          J
                                                        </span>
                                                      )}
                                                    </span>
                                                  </td>
                                                  <td className="px-1.5 py-2 text-right font-bold text-neutral-900 dark:text-white">
                                                    {(() => {
                                                      const balls = Number(
                                                        perf?.ballsFaced ?? 0,
                                                      );
                                                      const runs = Number(
                                                        perf?.runs ?? 0,
                                                      );
                                                      const didBat =
                                                        balls > 0 ||
                                                        runs > 0 ||
                                                        Boolean(
                                                          perf?.dismissalType,
                                                        );
                                                      const isNotOut =
                                                        didBat &&
                                                        !perf?.dismissalType;
                                                      if (!didBat) {
                                                        return (
                                                          <span className="font-normal text-neutral-400 dark:text-neutral-600">
                                                            -
                                                          </span>
                                                        );
                                                      }
                                                      return (
                                                        <>
                                                          {runs}
                                                          {isNotOut ? "*" : ""}
                                                          <span className="text-[10px] font-normal text-neutral-400">
                                                            ({balls})
                                                          </span>
                                                        </>
                                                      );
                                                    })()}
                                                  </td>
                                                  <td className="px-1.5 py-2 text-right font-bold text-neutral-900 whitespace-nowrap dark:text-white">
                                                    {didBowl ? (
                                                      <>
                                                        {runsGiven}/{wkts}
                                                        <span className="ml-0.5 text-[10px] font-normal text-neutral-400">
                                                          ({oversLabel})
                                                        </span>
                                                      </>
                                                    ) : (
                                                      <span className="font-normal text-neutral-300 dark:text-neutral-600">
                                                        —
                                                      </span>
                                                    )}
                                                  </td>
                                                  <td className="px-1.5 py-2 text-right font-bold text-fuchsia-700 dark:text-fuchsia-400">
                                                    {perf?.fours ?? 0}
                                                  </td>
                                                  <td className="px-2.5 py-2 text-right font-bold text-emerald-700 dark:text-emerald-400">
                                                    {perf?.sixes ?? 0}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </Fragment>
                                        ))}
                                    </tbody>
                                  </table>
                                </div>

                                <div className="mt-3 flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadMatch(match)}
                                    aria-label="Download match data"
                                    className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 active:scale-95"
                                  >
                                    <PiDownloadSimpleBold className="size-3.5" />
                                    <span>Download</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      vibrate(30);
                                      setMatchToDelete(match);
                                    }}
                                    aria-label="Delete match"
                                    className="flex items-center gap-1.5 rounded-xl border dark:border-red-500 dark:bg-red-500 dark:text-white border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 active:scale-95"
                                  >
                                    <PiTrashBold className="size-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </section>
                  ))}
                </>
              )}
            </div>
          )}

          {/* TAB 3: TEAM / CAPTAINCY MATCHUPS */}
          {activeTab === "teams" && (
            <div className="flex flex-col gap-3.5">
              <section className="flex items-center justify-between gap-4 rounded-3xl border border-neutral-200 p-4 dark:border-neutral-700">
                <div className="flex-1">
                  <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
                    Side A vs Side B
                  </h2>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold">
                    <span className="text-lime-700 dark:text-lime-400">
                      Side A: {totals.sideAWins}
                    </span>
                    <span className="text-neutral-900 dark:text-white">
                      Side B: {totals.sideBWins}
                    </span>
                  </div>
                  <HorizontalBar
                    value={totals.sideAWins}
                    max={Math.max(1, sideTotal)}
                    colorClass="bg-lime-400"
                  />
                  {totals.ties > 0 && (
                    <p className="mt-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {totals.ties} tied match{totals.ties === 1 ? "" : "es"}
                    </p>
                  )}
                </div>

                <RadialRing
                  percentage={sideAPct}
                  size={84}
                  strokeWidth={9}
                  color="#84cc16"
                  trackColor="#262626"
                  label={`${totals.sideAWins}-${totals.sideBWins}`}
                  sublabel="A vs B"
                />
              </section>

              {matches.length === 0 ? (
                <p className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                  Play a match to see captaincy head-to-head history.
                </p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {matches.map((match) => {
                    const capA = playersById[match.sideA?.captainId] ?? null;
                    const capB = playersById[match.sideB?.captainId] ?? null;
                    const aWon = match.winnerSide === "SIDE_A";
                    const bWon = match.winnerSide === "SIDE_B";

                    return (
                      <li
                        key={match.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-800/40"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                          {capA && <PlayerAvatar player={capA} size="size-7" />}
                          <span
                            className={`truncate text-xs ${
                              aWon
                                ? "font-black text-lime-700 dark:text-lime-400"
                                : "font-semibold text-neutral-600 dark:text-neutral-300"
                            }`}
                          >
                            {match.sideA?.displayName ?? "Team A"}
                          </span>
                        </div>

                        <span className="shrink-0 rounded-lg bg-neutral-100 px-2 py-0.5 text-[10px] font-extrabold text-neutral-700 dark:bg-neutral-800 dark:text-white">
                          {match.sideA?.score ?? 0}-{match.sideB?.score ?? 0}
                        </span>

                        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                          <span
                            className={`truncate text-xs ${
                              bWon
                                ? "font-black text-lime-700 dark:text-lime-400"
                                : "font-semibold text-neutral-600 dark:text-neutral-300"
                            }`}
                          >
                            {match.sideB?.displayName ?? "Team B"}
                          </span>
                          {capB && <PlayerAvatar player={capB} size="size-7" />}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* TAB 4: LOCATION / VENUE STATS */}
          {activeTab === "venues" && (
            <div className="flex flex-col gap-3">
              {locationStats.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center dark:border-neutral-700">
                  <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                    No locations added yet.
                  </p>
                  <Link
                    href="/locations"
                    className="mt-3 inline-block rounded-xl border border-neutral-200 bg-neutral-900 px-4 py-2 text-xs font-bold text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                  >
                    Add Location
                  </Link>
                </div>
              ) : (
                <>
                  {/* Location Dropdown Picker + Default Location Dropdown */}
                  <div className="relative z-30 flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <CustomPicker
                        value={selectedVenueStat?.location.id ?? ""}
                        options={locationOptions}
                        onChange={setSelectedLocationId}
                        placeholder="Select Location"
                      />
                    </div>
                    <div className="w-[42%] shrink-0">
                      <CustomPicker
                        value={defaultLocationId}
                        options={[
                          {
                            value: "",
                            label: "Default",
                            sublabel: "No default",
                          },
                          ...locationOptions.map((opt) => ({
                            ...opt,
                            sublabel: "Set default",
                          })),
                        ]}
                        onChange={(nextId) => {
                          vibrate(9);
                          setDefaultLocationId(nextId);
                          setDefaultLocationIdState(nextId);
                          if (nextId) setSelectedLocationId(nextId);
                        }}
                        placeholder="Default"
                        compact
                      />
                    </div>
                  </div>

                  {selectedVenueStat && (
                    <div
                      key={selectedVenueStat.location.id}
                      className="animate-card-in flex flex-col gap-3"
                    >
                      {/* Combined Card: Total Matches Played & Money Spent */}
                      <section className="rounded-3xl border border-neutral-200 bg-neutral-950 p-4 text-white inset-shadow-[0_0_12px] inset-shadow-neutral-200 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:inset-shadow-[0_0_12px] dark:inset-shadow-neutral-800/70">
                        <div className="mb-4 flex items-center gap-3">
                          <LocationAvatar
                            location={selectedVenueStat.location}
                            size="size-12"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-base font-black text-white">
                              {selectedVenueStat.location.name}
                            </h3>
                            <div className="mt-0.5 flex items-center gap-2.5 text-[11px] font-medium text-neutral-400">
                              <span className="inline-flex items-center gap-1">
                                <LuSun className="size-3 text-amber-400" />₹
                                {selectedVenueStat.location.rateBefore6PM}/hr
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <LuMoon className="size-3 text-indigo-300" />₹
                                {selectedVenueStat.location.rateAfter6PM}/hr
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 divide-x divide-neutral-800 rounded-2xl bg-neutral-900/90 p-3 text-center dark:divide-neutral-700 dark:bg-neutral-800/80">
                          <div className="pr-2">
                            <p className="text-3xl font-black leading-none text-white">
                              <AnimatedNumber
                                value={selectedVenueStat.matchesPlayed}
                              />
                            </p>
                            <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                              Matches Played
                            </p>
                          </div>
                          <div className="pl-2">
                            <p className="text-3xl font-black leading-none text-lime-400">
                              ₹
                              <AnimatedNumber
                                value={selectedVenueStat.totalSpent}
                              />
                            </p>
                            <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                              Money Spent
                            </p>
                          </div>
                        </div>
                      </section>

                      {/* 4-Column Row: Day, Night, Team A Wins, Team B Wins */}
                      <div className="grid grid-cols-4 gap-2">
                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-amber-200/70 px-1.5 py-3 text-center inset-shadow-[0_-28px_20px_-20px] inset-shadow-amber-100 dark:border-amber-800/50 dark:bg-neutral-900 dark:inset-shadow-amber-950/50">
                          <span className="mb-1 inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                            <LuSun className="size-3 text-amber-500" />
                            <span>Day</span>
                          </span>
                          <p className="text-5xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.dayMatches}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-semibold text-neutral-500 dark:text-neutral-400">
                            Matches
                          </p>
                        </section>

                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-indigo-200/70 px-1.5 py-3 text-center inset-shadow-[0_-28px_20px_-20px] inset-shadow-indigo-100 dark:border-indigo-800/50 dark:bg-neutral-900 dark:inset-shadow-indigo-950/50">
                          <span className="mb-1 inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
                            <LuMoon className="size-3 text-indigo-500" />
                            <span>Night</span>
                          </span>
                          <p className="text-5xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.nightMatches}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-semibold text-neutral-500 dark:text-neutral-400">
                            Matches
                          </p>
                        </section>

                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-lime-200/80 px-1.5 py-3 text-center inset-shadow-[0_-28px_20px_-20px] inset-shadow-lime-100 dark:border-lime-800/50 dark:bg-neutral-900 dark:inset-shadow-lime-950/50">
                          <span className="mb-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-lime-400">
                            Wins
                          </span>
                          <p className="text-5xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.sideAWins}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-semibold text-neutral-500 dark:text-neutral-400">
                            Team A
                          </p>
                        </section>

                        <section className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-neutral-200 px-1.5 py-3 text-center inset-shadow-[0_-28px_20px_-20px] inset-shadow-neutral-200 dark:border-neutral-700 dark:bg-neutral-900 dark:inset-shadow-neutral-800/60">
                          <span className="mb-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-300">
                            Wins
                          </span>
                          <p className="text-5xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.sideBWins}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-semibold text-neutral-500 dark:text-neutral-400">
                            Team B
                          </p>
                        </section>
                      </div>

                      {/* 3-Column Score Summary at this Venue */}
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <section className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-900">
                          <p className="text-2xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.totalRuns}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            Total Runs
                          </p>
                        </section>
                        <section className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-900">
                          <p className="text-2xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.highestScore}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            High Score
                          </p>
                        </section>
                        <section className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-900">
                          <p className="text-2xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.avgTeamScore}
                              decimals={1}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            Avg Score
                          </p>
                        </section>
                      </div>

                      {/* 2-Column Row: Total Wickets & Total Catches at this Venue */}
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <section className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-900">
                          <p className="text-2xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.totalWickets}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            Total Wickets
                          </p>
                        </section>
                        <section className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-900">
                          <p className="text-2xl font-black leading-none text-neutral-900 dark:text-white">
                            <AnimatedNumber
                              value={selectedVenueStat.totalCatches}
                            />
                          </p>
                          <p className="mt-1 text-[9px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            Total Catches
                          </p>
                        </section>
                      </div>

                      {selectedVenueStat.ties > 0 && (
                        <p className="text-center text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                          {selectedVenueStat.ties} tied match
                          {selectedVenueStat.ties === 1 ? "" : "es"} at this
                          venue
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {matchToDelete && (
        <HoldDeleteModal
          title={`Delete ${matchToDelete.sideA?.displayName ?? "Team A"} vs ${
            matchToDelete.sideB?.displayName ?? "Team B"
          }?`}
          description="Deleting this match will remove its entire scorecard and stats. Are you sure you want to proceed?"
          downloadLabel="Download Match Data"
          onDownload={() => handleDownloadMatch(matchToDelete)}
          onCancel={() => setMatchToDelete(null)}
          onConfirmDelete={handleConfirmDeleteMatch}
        />
      )}
    </main>
  );
}
