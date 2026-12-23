"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import {
  LuArrowDownWideNarrow,
  LuArrowUpNarrowWide,
  LuCheck,
  LuChevronDown,
  LuSlidersHorizontal,
  LuTrophy,
  LuUsers,
} from "react-icons/lu";
import { PiArrowLeftBold } from "react-icons/pi";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { AnimatedNumber } from "@/components/stats/StatsCharts";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import { computePlayerStats } from "@/helpers/statsUtils";
import { getMatches, getMePlayerId, getPlayers } from "@/helpers/storage";

const ROLE_TABS = [
  { id: "overall", label: "Overall" },
  { id: "Batsman", label: "Batsman" },
  { id: "Bowler", label: "Bowler" },
  { id: "All-Rounder", label: "All-Rounder" },
];

const METRIC_GROUPS = [
  {
    group: "Batting",
    items: [
      {
        id: "totalRuns",
        label: "Total Score",
        unit: "Runs",
        decimals: 0,
        getValue: (s) => s.totalRuns,
      },
      {
        id: "strikeRate",
        label: "Strike Rate",
        unit: "SR",
        decimals: 1,
        getValue: (s) => s.strikeRate,
      },
      {
        id: "totalBallsFaced",
        label: "Balls Faced",
        unit: "Balls",
        decimals: 0,
        getValue: (s) => s.totalBallsFaced,
      },
      {
        id: "totalSixes",
        label: "6's",
        unit: "6's",
        decimals: 0,
        getValue: (s) => s.totalSixes,
      },
      {
        id: "totalFours",
        label: "4's",
        unit: "4's",
        decimals: 0,
        getValue: (s) => s.totalFours,
      },
      {
        id: "totalThrees",
        label: "3's",
        unit: "3's",
        decimals: 0,
        getValue: (s) => s.totalThrees,
      },
      {
        id: "totalTwos",
        label: "2's",
        unit: "2's",
        decimals: 0,
        getValue: (s) => s.totalTwos,
      },
      {
        id: "totalSingles",
        label: "1's",
        unit: "1's",
        decimals: 0,
        getValue: (s) => s.totalSingles,
      },
      {
        id: "totalDots",
        label: "Dots",
        unit: "Dots",
        decimals: 0,
        getValue: (s) => s.totalDots,
      },
    ],
  },
  {
    group: "Bowling",
    items: [
      {
        id: "totalWickets",
        label: "Wickets Taken",
        unit: "Wkts",
        decimals: 0,
        getValue: (s) => s.totalWickets,
      },
      {
        id: "economyRate",
        label: "Economy Rate",
        unit: "Econ",
        decimals: 1,
        getValue: (s) => s.economyRate,
      },
      {
        id: "totalIllegalBallsBowled",
        label: "All Illegal Deliveries",
        unit: "Illegal",
        decimals: 0,
        getValue: (s) => s.totalIllegalBallsBowled,
      },
      {
        id: "totalNoBalls",
        label: "No Balls",
        unit: "NB",
        decimals: 0,
        getValue: (s) => s.totalNoBalls,
      },
      {
        id: "totalWides",
        label: "Wides",
        unit: "WD",
        decimals: 0,
        getValue: (s) => s.totalWides,
      },
      {
        id: "totalDeadBalls",
        label: "Dead Balls",
        unit: "DB",
        decimals: 0,
        getValue: (s) => s.totalDeadBalls,
      },
    ],
  },
  {
    group: "Outs (All)",
    items: [
      {
        id: "totalOuts",
        label: "Total Outs",
        unit: "Outs",
        decimals: 0,
        getValue: (s) =>
          (s.dismissalCounts?.CAUGHT ?? 0) +
          (s.dismissalCounts?.STUMPED ?? 0) +
          (s.dismissalCounts?.BOWLED ?? 0) +
          (s.dismissalCounts?.RUN_OUT ?? 0) +
          (s.dismissalCounts?.SELF_OUT ?? 0),
      },
      {
        id: "outCaught",
        label: "Caught Out",
        unit: "Caught",
        decimals: 0,
        getValue: (s) => s.dismissalCounts?.CAUGHT ?? 0,
      },
      {
        id: "outStumped",
        label: "Stumped Out",
        unit: "Stumped",
        decimals: 0,
        getValue: (s) => s.dismissalCounts?.STUMPED ?? 0,
      },
      {
        id: "outBowled",
        label: "Bowled Out",
        unit: "Bowled",
        decimals: 0,
        getValue: (s) => s.dismissalCounts?.BOWLED ?? 0,
      },
      {
        id: "outRunOut",
        label: "Run Out",
        unit: "RO",
        decimals: 0,
        getValue: (s) => s.dismissalCounts?.RUN_OUT ?? 0,
      },
      {
        id: "outSelfOut",
        label: "Self Out",
        unit: "Self",
        decimals: 0,
        getValue: (s) => s.dismissalCounts?.SELF_OUT ?? 0,
      },
    ],
  },
  {
    group: "Fielding",
    items: [
      {
        id: "totalCatches",
        label: "Catches",
        unit: "Catches",
        decimals: 0,
        getValue: (s) => s.totalCatches,
      },
      {
        id: "totalStumpings",
        label: "Stumpings",
        unit: "Stumps",
        decimals: 0,
        getValue: (s) => s.totalStumpings,
      },
    ],
  },
  {
    group: "Captain & Team",
    items: [
      {
        id: "matchesCaptained",
        label: "Matches Captained",
        unit: "Capt",
        decimals: 0,
        getValue: (s) => s.matchesCaptained,
      },
      {
        id: "winningTeamMatches",
        label: "Matches Won (Player)",
        unit: "Wins",
        decimals: 0,
        getValue: (s) => s.winningTeamMatches,
      },
      {
        id: "captainWins",
        label: "Matches Won (Captain)",
        unit: "C Wins",
        decimals: 0,
        getValue: (s) => s.captainWins,
      },
    ],
  },
];

const ALL_METRICS = METRIC_GROUPS.flatMap((g) => g.items);

function RoleTabIcon({ id, className = "size-3.5 shrink-0" }) {
  if (id === "overall") return <LuTrophy className={className} />;
  if (id === "Batsman") return <GiCricketBat className={className} />;
  if (id === "Bowler") return <BiCricketBall className={className} />;
  return (
    <span className="inline-flex items-center -space-x-0.5">
      <GiCricketBat className="size-3 shrink-0" />
      <BiCricketBall className="size-3 shrink-0" />
    </span>
  );
}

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

export default function Rankings() {
  const [hydrated, setHydrated] = useState(false);
  const [players, setPlayers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [mePlayerId, setMePlayerId] = useState("");
  const [roleTab, setRoleTab] = useState("overall");
  const [selectedMetricId, setSelectedMetricId] = useState("totalRuns");
  const [sortOrder, setSortOrder] = useState("desc");
  const [filterOpen, setFilterOpen] = useState(false);

  const filterRef = useRef(null);

  useEffect(() => {
    setPlayers(getPlayers());
    setMatches(getMatches());
    setMePlayerId(getMePlayerId());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!filterOpen) return;
    function handleOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [filterOpen]);

  const activeMetric = useMemo(
    () => ALL_METRICS.find((m) => m.id === selectedMetricId) ?? ALL_METRICS[0],
    [selectedMetricId],
  );

  const rankedList = useMemo(() => {
    const filteredPlayers =
      roleTab === "overall"
        ? players
        : players.filter((p) => p.roleTag === roleTab);

    const entries = filteredPlayers.map((player) => {
      const stats = computePlayerStats(player.id, matches, "overall");
      const value = Number(activeMetric.getValue(stats) ?? 0);
      return {
        player,
        stats,
        value,
      };
    });

    entries.sort((a, b) => {
      if (a.value !== b.value) {
        return sortOrder === "desc" ? b.value - a.value : a.value - b.value;
      }
      return a.player.name.localeCompare(b.player.name);
    });

    return entries.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
  }, [players, matches, roleTab, activeMetric, sortOrder]);

  const meEntry = useMemo(
    () =>
      mePlayerId ? rankedList.find((e) => e.player.id === mePlayerId) : null,
    [rankedList, mePlayerId],
  );

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-24">
      {/* Sticky Top Bar: Back | Title | Role Tabs */}
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between gap-2 bg-white/85 px-4 pt-4 pb-2.5 backdrop-blur-xs dark:bg-neutral-900/85">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            aria-label="Home"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-800 backdrop-blur-xs transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <PiArrowLeftBold className="size-3.5" />
          </Link>

          <h1
            className={`${cookie.className} truncate text-3xl leading-none text-neutral-900 dark:text-white`}
          >
            Rankings
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-2xl border border-neutral-200/80 bg-white/60 p-1 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-900">
          {ROLE_TABS.map(({ id, label }) => {
            const isActive = roleTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  vibrate(9);
                  setRoleTab(id);
                }}
                className={`flex size-8 items-center justify-center rounded-xl border transition-all duration-200 active:scale-90 ${
                  isActive
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                }`}
              >
                <RoleTabIcon id={id} />
              </button>
            );
          })}
        </div>
      </div>

      {!hydrated ? (
        <p className="rounded-2xl border border-neutral-200 p-6 text-center text-xs text-neutral-500">
          Loading rankings...
        </p>
      ) : players.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center">
          <LuUsers className="mx-auto mb-2 size-7 text-neutral-400" />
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
        <div className="flex flex-col gap-3">
          {/* Controls Row: Filter Dropdown + Asc/Desc Sort (Innings-filter style) */}
          <div className="relative z-30 flex items-center gap-2">
            {/* Filter Dropdown Trigger */}
            <div ref={filterRef} className="relative min-w-0 flex-1">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={filterOpen}
                onClick={() => {
                  vibrate(6);
                  setFilterOpen((prev) => !prev);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white p-1 pr-2.5 transition-all active:scale-[0.99] dark:border-neutral-700 dark:bg-neutral-900"
              >
                <span className="flex min-w-0 items-center gap-1.5 rounded-lg border border-neutral-900 bg-neutral-900 px-2.5 py-1.5 text-[11px] font-bold text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800">
                  <LuSlidersHorizontal className="size-3.5 shrink-0" />
                  <span className="truncate">{activeMetric.label}</span>
                </span>
                <LuChevronDown
                  className={`size-4 shrink-0 text-neutral-500 transition-transform duration-200 ${
                    filterOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {filterOpen && (
                <div
                  role="listbox"
                  aria-label="Ranking Filter"
                  className="absolute top-full right-0 left-0 mt-1.5 max-h-80 overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900"
                >
                  {METRIC_GROUPS.map((section) => (
                    <div key={section.group} className="mb-2 last:mb-0">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                        {section.group}
                      </p>
                      <div className="flex flex-col gap-0.5">
                        {section.items.map((item) => {
                          const isSelected = item.id === selectedMetricId;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                vibrate(8);
                                setSelectedMetricId(item.id);
                                setFilterOpen(false);
                              }}
                              className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                                isSelected
                                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-[0_0_5px] dark:inset-shadow-neutral-900/50"
                                  : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                              }`}
                            >
                              <span>{item.label}</span>
                              {isSelected && (
                                <LuCheck className="size-3.5 shrink-0 text-lime-400" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sort Asc / Desc Toggle (Innings-filter pill style) */}
            <div className="grid shrink-0 grid-cols-2 items-center gap-0.5 rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900">
              <button
                type="button"
                aria-label="Sort Descending"
                title="High to Low"
                onClick={() => {
                  vibrate(9);
                  setSortOrder("desc");
                }}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                  sortOrder === "desc"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                }`}
              >
                <LuArrowDownWideNarrow className="size-3.5" />
                <span>Desc</span>
              </button>
              <button
                type="button"
                aria-label="Sort Ascending"
                title="Low to High"
                onClick={() => {
                  vibrate(9);
                  setSortOrder("asc");
                }}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                  sortOrder === "asc"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                }`}
              >
                <LuArrowUpNarrowWide className="size-3.5" />
                <span>Asc</span>
              </button>
            </div>
          </div>

          {/* Highlighted "Me" Card + Separate Black 3D Rank Card */}
          {meEntry && (
            <div
              key={`me-${roleTab}-${selectedMetricId}-${sortOrder}`}
              className="animate-card-in flex items-stretch gap-2.5"
            >
              <section className="flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-3xl border border-lime-200 bg-lime-400/90 p-3.5 text-lime-950 inset-shadow-[0_0_6px] inset-shadow-lime-700">
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlayerAvatar player={meEntry.player} size="size-12" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-black">
                        {meEntry.player.name}
                      </span>
                      <span className="shrink-0 rounded-full bg-neutral-900 px-2 py-0.5 text-[9px] font-black uppercase text-lime-300">
                        Me
                      </span>
                    </div>
                    <p className="truncate text-[11px] font-semibold text-lime-900">
                      {activeMetric.label}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-3xl font-black leading-none">
                    <AnimatedNumber
                      value={meEntry.value}
                      decimals={activeMetric.decimals}
                    />
                  </p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-lime-900">
                    {activeMetric.unit}
                  </p>
                </div>
              </section>

              <section className="flex shrink-0 flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-neutral-950 px-5 text-white inset-shadow-[0_0_10px] inset-shadow-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-neutral-900/60">
                <p className="text-3xl font-black leading-none tracking-tight text-white dark:text-neutral-900">
                  #<AnimatedNumber value={meEntry.rank} />
                </p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-600">
                  of {rankedList.length}
                </p>
              </section>
            </div>
          )}

          {/* Leaderboard */}
          {rankedList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-neutral-300 p-6 text-center">
              <p className="text-xs font-semibold text-neutral-600">
                No players with role{" "}
                <span className="font-bold text-neutral-900">{roleTab}</span>.
              </p>
            </div>
          ) : (
            <ul
              key={`${roleTab}-${selectedMetricId}-${sortOrder}`}
              className="animate-card-in flex flex-col gap-2"
            >
              {rankedList.map(({ player, stats, value, rank }) => {
                const isMe = player.id === mePlayerId;
                const isFirst = rank === 1;
                return (
                  <li
                    key={player.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 transition-all ${
                      isMe
                        ? "border-lime-400 bg-lime-50/60 dark:border-lime-500/70 dark:bg-lime-950/30 dark:text-neutral-200"
                        : isFirst
                          ? "border-neutral-900 bg-neutral-950 text-white inset-shadow-[0_0_10px] inset-shadow-neutral-700 dark:border-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-neutral-900/50"
                          : "border-neutral-200 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-200"
                    }`}
                  >
                    <span
                      className={`w-7 shrink-0 text-center text-sm font-black ${
                        isFirst && !isMe
                          ? "text-lime-400 dark:text-lime-700"
                          : isMe
                            ? "text-lime-800 dark:text-lime-400"
                            : "text-neutral-500 dark:text-neutral-400"
                      }`}
                    >
                      #{rank}
                    </span>

                    <PlayerAvatar player={player} size="size-11" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <RoleIcon
                          roleTag={player.roleTag}
                          className={`size-3.5 shrink-0 ${
                            isFirst && !isMe
                              ? "text-neutral-300 dark:text-neutral-700"
                              : "text-neutral-700 dark:text-neutral-300"
                          }`}
                        />
                        <p className="truncate text-sm font-bold leading-tight">
                          {player.name}
                        </p>
                        {isMe && (
                          <span className="shrink-0 rounded-full bg-lime-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-lime-950">
                            Me
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 text-[11px] font-medium ${
                          isFirst && !isMe
                            ? "text-neutral-400 dark:text-neutral-600"
                            : "text-neutral-500 dark:text-neutral-400"
                        }`}
                      >
                        {stats.matchesPlayed} match
                        {stats.matchesPlayed === 1 ? "" : "es"} ·{" "}
                        {player.roleTag}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`text-2xl font-black leading-none ${
                          isFirst && !isMe
                            ? "text-white dark:text-neutral-900"
                            : "text-neutral-900 dark:text-neutral-200"
                        }`}
                      >
                        <AnimatedNumber
                          value={value}
                          decimals={activeMetric.decimals}
                        />
                      </p>
                      <p
                        className={`mt-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          isFirst && !isMe
                            ? "text-neutral-400 dark:text-neutral-600"
                            : "text-neutral-500 dark:text-neutral-400"
                        }`}
                      >
                        {activeMetric.unit}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </main>
  );
}
