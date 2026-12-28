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
  LuUsers,
} from "react-icons/lu";
import { PiArrowLeftBold } from "react-icons/pi";
import { CustomPicker, PlayerAvatar } from "@/components/match/MatchPickers";
import { AnimatedNumber } from "@/components/stats/StatsCharts";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import {
  computeHighestPartnershipsByPair,
  computePlayerStats,
} from "@/helpers/statsUtils";
import { getMatches, getMePlayerId, getPlayers } from "@/helpers/storage";

const CAPS = [
  {
    id: "orange",
    label: "Orange Cap",
    metricId: "totalRuns",
    description: "Highest runs scored by a batsman",
    iconClass: "text-orange-500",
    activeClass: "border-orange-500 bg-orange-500 text-white",
    dotClass: "bg-orange-500",
    getValue: (s) => s.totalRuns,
  },
  {
    id: "purple",
    label: "Purple Cap",
    metricId: "totalWickets",
    description: "Highest wickets taker",
    iconClass: "text-purple-500",
    activeClass: "border-purple-600 bg-purple-600 text-white",
    dotClass: "bg-purple-500",
    getValue: (s) => s.totalWickets,
  },
  {
    id: "white",
    label: "White Cap",
    metricId: "totalCatches",
    description: "Highest catches taken",
    iconClass: "text-neutral-300 dark:text-white",
    activeClass:
      "border-neutral-300 bg-white text-neutral-900 shadow-xs dark:border-neutral-200 dark:bg-white dark:text-neutral-900",
    dotClass: "bg-white border border-neutral-300",
    getValue: (s) => s.totalCatches,
  },
  {
    id: "yellow",
    label: "Yellow Cap",
    metricId: "totalDucks",
    description: "Highest number of duck outs",
    iconClass: "text-yellow-500",
    activeClass: "border-yellow-400 bg-yellow-400 text-yellow-950",
    dotClass: "bg-yellow-400",
    getValue: (s) => s.totalDucks ?? 0,
  },
  {
    id: "black",
    label: "Black Cap",
    metricId: "totalRunsConceded",
    description: "Highest runs given by a bowler",
    iconClass: "text-neutral-900 dark:text-neutral-200",
    activeClass:
      "border-neutral-900 bg-neutral-950 text-white dark:border-neutral-500 dark:bg-neutral-950 dark:text-white",
    dotClass: "bg-neutral-950 border border-neutral-600",
    getValue: (s) => s.totalRunsConceded,
  },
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
        id: "highestPartnership",
        label: "Greatest Partnership",
        unit: "Runs",
        decimals: 0,
        getValue: (s) => s.highestPartnership ?? 0,
      },
      {
        id: "totalFifties",
        label: "50's",
        unit: "50's",
        decimals: 0,
        getValue: (s) => s.totalFifties ?? 0,
      },
      {
        id: "totalHundreds",
        label: "100's",
        unit: "100's",
        decimals: 0,
        getValue: (s) => s.totalHundreds ?? 0,
      },
      {
        id: "battingAverage",
        label: "Highest Average",
        unit: "Avg",
        decimals: 1,
        getValue: (s) => s.battingAverage ?? 0,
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
        id: "totalMaidenOvers",
        label: "Maiden Overs",
        unit: "Maidens",
        decimals: 0,
        getValue: (s) => s.totalMaidenOvers ?? 0,
      },
      {
        id: "totalWicketsAll",
        label: "Total Wickets (All)",
        unit: "All Wkts",
        decimals: 0,
        getValue: (s) =>
          (s.totalWickets ?? 0) +
          (s.totalCatches ?? 0) +
          (s.totalStumpings ?? 0),
      },
      {
        id: "totalRunsConceded",
        label: "Runs Conceded",
        unit: "Runs",
        decimals: 0,
        getValue: (s) => s.totalRunsConceded,
      },
      {
        id: "economyRate",
        label: "Economy Rate",
        unit: "Econ",
        decimals: 1,
        getValue: (s) => s.economyRate,
      },
      {
        id: "bowlingAverage",
        label: "Bowling Average",
        unit: "Avg",
        decimals: 2,
        getValue: (s) => s.bowlingAverage ?? 0,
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
        label: "Total Catches",
        unit: "Catches",
        decimals: 0,
        getValue: (s) => s.totalCatches,
      },
      {
        id: "totalKeeperCatches",
        label: "Keeper Catches",
        unit: "WK Catches",
        decimals: 0,
        getValue: (s) => s.totalKeeperCatches ?? 0,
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
      {
        id: "matchesBatted",
        label: "Matches Batted / Total",
        unit: "Batted",
        decimals: 0,
        getValue: (s) => s.matchesBatted ?? 0,
      },
      {
        id: "matchesBowled",
        label: "Matches Bowled / Total",
        unit: "Bowled",
        decimals: 0,
        getValue: (s) => s.matchesBowled ?? 0,
      },
      {
        id: "matchesNotBatted",
        label: "Matches Not Batted / Total",
        unit: "Not Bat",
        decimals: 0,
        getValue: (s) =>
          s.matchesNotBatted ??
          Math.max(0, (s.matchesPlayed ?? 0) - (s.matchesBatted ?? 0)),
      },
      {
        id: "matchesNotBowled",
        label: "Matches Not Bowled / Total",
        unit: "Not Bowl",
        decimals: 0,
        getValue: (s) =>
          s.matchesNotBowled ??
          Math.max(0, (s.matchesPlayed ?? 0) - (s.matchesBowled ?? 0)),
      },
      {
        id: "matchesNeither",
        label: "Neither Batted Nor Bowled",
        unit: "Neither",
        decimals: 0,
        getValue: (s) => s.matchesNeither ?? 0,
      },
    ],
  },
];

function CricketCapIcon({ className = "size-4" }) {
  return (
    <svg
      viewBox="0 0 64 48"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {/* Top button */}
      <ellipse cx="40.5" cy="6.8" rx="3" ry="1.4" />
      {/* Front dome panel */}
      <path d="M16 25.5C18.5 13 28.5 8 38.8 8.3c3 4.6 5.4 13.8 5.2 21.8-6.8-3.8-17-6.2-28-4.6Z" />
      {/* Back dome panel */}
      <path d="M41.3 8.8C51 11 56.5 19.5 55.8 31.2c-3.1-1.3-6.2-2.2-9.5-2.6.2-7.8-1.9-15.6-5-19.8Z" />
      {/* Curved front visor / brim */}
      <path d="M14.2 27.2C24.5 24.4 35.5 26.8 43.2 31.6L34 38.2c-3.2 1.8-6.6 1.5-10.2-1.4-4.2-3.4-8.4-7.4-13.8-6.5-1.6.3-2.9 1-3.8 2 2-2.8 4.9-4.3 8-5.1Z" />
      {/* Visor underside curve */}
      <path d="M4.8 34.4c1.5-3.4 4.8-4.8 8.7-3.4-2.5 1.8-4.8 4.4-6.9 6.6-1.9.7-3.1-.7-1.8-3.2Z" />
    </svg>
  );
}

const ALL_METRICS = METRIC_GROUPS.flatMap((g) => g.items);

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
  const [selectedMetricId, setSelectedMetricId] = useState("totalRuns");
  const [selectedCapId, setSelectedCapId] = useState(null);
  const [partnershipPlayerId, setPartnershipPlayerId] = useState("");
  const [includeZeroPartnerships, setIncludeZeroPartnerships] = useState(false);
  const [sortOrder, setSortOrder] = useState("desc");
  const [filterOpen, setFilterOpen] = useState(false);

  const filterRef = useRef(null);

  useEffect(() => {
    setPlayers(getPlayers());
    setMatches(getMatches());
    setMePlayerId(getMePlayerId());
    if (typeof window !== "undefined") {
      const capParam = new URLSearchParams(window.location.search).get("cap");
      const matchedCap = capParam ? CAPS.find((c) => c.id === capParam) : null;
      if (matchedCap) {
        setSelectedCapId(matchedCap.id);
        setSelectedMetricId(matchedCap.metricId);
        setSortOrder("desc");
      }
    }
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

  const activeMetric = useMemo(() => {
    const cap = CAPS.find((c) => c.metricId === selectedMetricId);
    const found = ALL_METRICS.find((m) => m.id === selectedMetricId);
    if (found) return found;
    if (cap?.id === "yellow") {
      return {
        id: "totalDucks",
        label: "Duck Outs",
        unit: "Ducks",
        decimals: 0,
        getValue: (s) => s.totalDucks ?? 0,
      };
    }
    if (cap?.id === "black") {
      return {
        id: "totalRunsConceded",
        label: "Runs Conceded",
        unit: "Runs",
        decimals: 0,
        getValue: (s) => s.totalRunsConceded,
      };
    }
    return ALL_METRICS[0];
  }, [selectedMetricId]);

  const allPlayerStats = useMemo(
    () =>
      players.map((player) => ({
        player,
        stats: computePlayerStats(player.id, matches, "overall"),
      })),
    [players, matches],
  );

  const playersById = useMemo(() => {
    const map = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const partnershipPairs = useMemo(
    () => computeHighestPartnershipsByPair(matches),
    [matches],
  );

  const partnershipPlayerOptions = useMemo(
    () => [
      {
        value: "",
        label: "All Players",
        sublabel: "Show all partnerships",
        avatar: (
          <span className="flex size-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300">
            <LuUsers className="size-4" />
          </span>
        ),
      },
      ...players.map((p) => ({
        value: p.id,
        label: p.name,
        sublabel: p.id === mePlayerId ? `Me · ${p.roleTag}` : p.roleTag,
        avatar: <PlayerAvatar player={p} />,
      })),
    ],
    [players, mePlayerId],
  );

  // Map playerId -> list of Cap objects they currently hold (highest > 0)
  const capHoldersByPlayerId = useMemo(() => {
    const map = {};
    for (const cap of CAPS) {
      let maxVal = 0;
      for (const entry of allPlayerStats) {
        const val = Number(cap.getValue(entry.stats) ?? 0);
        if (val > maxVal) maxVal = val;
      }
      if (maxVal <= 0) continue;

      let leaders = allPlayerStats.filter(
        (entry) => Number(cap.getValue(entry.stats) ?? 0) === maxVal,
      );

      if (cap.id === "orange" && leaders.length > 1) {
        const minBalls = Math.min(
          ...leaders.map((e) => Number(e.stats.totalBallsFaced ?? 0)),
        );
        leaders = leaders.filter(
          (e) => Number(e.stats.totalBallsFaced ?? 0) === minBalls,
        );
      } else if (cap.id === "purple" && leaders.length > 1) {
        const getEcon = (s) => {
          const balls = Number(
            s.totalLegalBallsBowled ?? s.totalBallsBowled ?? 0,
          );
          return balls > 0
            ? Number(s.economyRate ?? 0)
            : Number.POSITIVE_INFINITY;
        };
        const minEcon = Math.min(...leaders.map((e) => getEcon(e.stats)));
        leaders = leaders.filter(
          (e) => Math.abs(getEcon(e.stats) - minEcon) <= 1e-6,
        );
        if (leaders.length > 1) {
          const minLegalBalls = Math.min(
            ...leaders.map((e) =>
              Number(
                e.stats.totalLegalBallsBowled ?? e.stats.totalBallsBowled ?? 0,
              ),
            ),
          );
          leaders = leaders.filter(
            (e) =>
              Number(
                e.stats.totalLegalBallsBowled ?? e.stats.totalBallsBowled ?? 0,
              ) === minLegalBalls,
          );
        }
      }

      for (const entry of leaders) {
        if (!map[entry.player.id]) map[entry.player.id] = [];
        map[entry.player.id].push(cap);
      }
    }
    return map;
  }, [allPlayerStats]);

  const activeMetricGroup = useMemo(() => {
    for (const g of METRIC_GROUPS) {
      if (g.items.some((i) => i.id === selectedMetricId)) return g.group;
    }
    if (selectedMetricId === "totalDucks") return "Batting";
    if (selectedMetricId === "totalRunsConceded") return "Bowling";
    return "Overall";
  }, [selectedMetricId]);

  const rankedList = useMemo(() => {
    if (selectedMetricId === "highestPartnership") {
      const filteredPairs = partnershipPairs.filter((p) => {
        if (!includeZeroPartnerships && Number(p.runs ?? 0) === 0) return false;
        if (partnershipPlayerId && !p.batterIds.includes(partnershipPlayerId)) {
          return false;
        }
        return true;
      });

      const pairEntries = filteredPairs
        .map((pair) => {
          const leftId =
            partnershipPlayerId && pair.batterIds.includes(partnershipPlayerId)
              ? partnershipPlayerId
              : pair.batterIds[0];
          const rightId = pair.batterIds.find((id) => id !== leftId) ?? null;
          const leftPlayer = leftId ? (playersById[leftId] ?? null) : null;
          const rightPlayer = rightId ? (playersById[rightId] ?? null) : null;
          if (!leftPlayer || !rightPlayer) return null;
          return {
            key: pair.key,
            player: leftPlayer,
            partner: rightPlayer,
            leftRuns: Number(pair.batterRuns?.[leftId] ?? 0),
            leftBalls: Number(pair.batterBalls?.[leftId] ?? 0),
            rightRuns: Number(pair.batterRuns?.[rightId] ?? 0),
            rightBalls: Number(pair.batterBalls?.[rightId] ?? 0),
            extras: Number(pair.extras ?? 0),
            value: Number(pair.runs ?? 0),
            balls: Number(pair.balls ?? 0),
            batterIds: pair.batterIds,
          };
        })
        .filter(Boolean);

      pairEntries.sort((a, b) => {
        if (a.value !== b.value) {
          return sortOrder === "desc" ? b.value - a.value : a.value - b.value;
        }
        if (a.balls !== b.balls) {
          return sortOrder === "desc" ? a.balls - b.balls : b.balls - a.balls;
        }
        return a.player.name.localeCompare(b.player.name);
      });

      const rankedPairs = pairEntries.map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
      }));

      if (!selectedCapId) return rankedPairs;
      return rankedPairs.slice(0, 3);
    }

    const entries = allPlayerStats.map(({ player, stats }) => {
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
      if (selectedMetricId === "totalRuns") {
        // Same runs -> fewer balls faced wins
        const cmp =
          Number(a.stats.totalBallsFaced ?? 0) -
          Number(b.stats.totalBallsFaced ?? 0);
        if (cmp !== 0) return sortOrder === "desc" ? cmp : -cmp;
      } else if (selectedMetricId === "totalWickets") {
        // Same wickets -> lower economy wins; same economy -> fewer legal balls bowled wins
        const aBalls = Number(
          a.stats.totalLegalBallsBowled ?? a.stats.totalBallsBowled ?? 0,
        );
        const bBalls = Number(
          b.stats.totalLegalBallsBowled ?? b.stats.totalBallsBowled ?? 0,
        );
        const aEcon =
          aBalls > 0
            ? Number(a.stats.economyRate ?? 0)
            : Number.POSITIVE_INFINITY;
        const bEcon =
          bBalls > 0
            ? Number(b.stats.economyRate ?? 0)
            : Number.POSITIVE_INFINITY;
        if (Math.abs(aEcon - bEcon) > 1e-6) {
          return sortOrder === "desc" ? aEcon - bEcon : bEcon - aEcon;
        }
        if (aBalls !== bBalls) {
          return sortOrder === "desc" ? aBalls - bBalls : bBalls - aBalls;
        }
      }
      // Universal tie-breaker: fewer relevant matches (batted/bowled/played) wins, then alphabetical
      const getMatchCountForSort = (s) => {
        if (
          activeMetricGroup === "Batting" ||
          activeMetricGroup === "Outs (All)"
        ) {
          return Number(s.matchesBatted ?? s.matchesPlayed ?? 0);
        }
        if (activeMetricGroup === "Bowling") {
          return Number(s.matchesBowled ?? s.matchesPlayed ?? 0);
        }
        return Number(s.matchesPlayed ?? 0);
      };
      const matchDiff =
        getMatchCountForSort(a.stats) - getMatchCountForSort(b.stats);
      if (matchDiff !== 0) {
        return matchDiff;
      }
      return a.player.name.localeCompare(b.player.name);
    });

    const ranked = entries.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));

    if (!selectedCapId) return ranked;
    return ranked.slice(0, 3);
  }, [
    allPlayerStats,
    activeMetric,
    sortOrder,
    selectedMetricId,
    selectedCapId,
    activeMetricGroup,
    partnershipPairs,
    partnershipPlayerId,
    includeZeroPartnerships,
    playersById,
  ]);

  const getDisplayMatches = (stats) => {
    if (activeMetricGroup === "Batting" || activeMetricGroup === "Outs (All)") {
      return stats.matchesBatted ?? stats.matchesPlayed;
    }
    if (activeMetricGroup === "Bowling") {
      return stats.matchesBowled ?? stats.matchesPlayed;
    }
    return stats.matchesPlayed;
  };

  const meEntry = useMemo(() => {
    if (!mePlayerId) return null;
    if (selectedMetricId === "highestPartnership") {
      const found = rankedList.find((e) => e.batterIds?.includes(mePlayerId));
      if (!found) return null;
      return {
        ...found,
        player: playersById[mePlayerId] ?? found.player,
      };
    }
    return rankedList.find((e) => e.player.id === mePlayerId) ?? null;
  }, [rankedList, mePlayerId, selectedMetricId, playersById]);

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32">
      {/* Sticky Top Bar: Back | Title | Cap Filters */}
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
            Rankings
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-2xl border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-700 dark:bg-neutral-900">
          {CAPS.map((cap) => {
            const isActive = selectedCapId === cap.id;
            return (
              <button
                key={cap.id}
                type="button"
                aria-label={cap.label}
                title={cap.label}
                aria-pressed={isActive}
                onClick={() => {
                  vibrate(9);
                  if (selectedCapId === cap.id) {
                    setSelectedCapId(null);
                  } else {
                    setSelectedCapId(cap.id);
                    setSelectedMetricId(cap.metricId);
                    setSortOrder("desc");
                  }
                }}
                className={`flex size-8 items-center justify-center rounded-xl border transition-all duration-200 active:scale-90 ${
                  isActive
                    ? cap.activeClass
                    : "border-transparent bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                <CricketCapIcon
                  className={`size-4.5 shrink-0 ${
                    isActive ? "text-current" : cap.iconClass
                  }`}
                />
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
                                setSelectedCapId(null);
                                setSelectedMetricId(item.id);
                                setSortOrder(
                                  item.id === "bowlingAverage" ||
                                    item.id === "economyRate"
                                    ? "asc"
                                    : "desc",
                                );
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

          {/* Side A Player Filter + Include 0 Toggle for Greatest Partnership */}
          {selectedMetricId === "highestPartnership" && (
            <div className="relative z-20 flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <CustomPicker
                  label="Side A Player"
                  value={partnershipPlayerId}
                  options={partnershipPlayerOptions}
                  onChange={setPartnershipPlayerId}
                  placeholder="All Players"
                />
              </div>
              <button
                type="button"
                aria-pressed={includeZeroPartnerships}
                onClick={() => {
                  vibrate(9);
                  setIncludeZeroPartnerships((prev) => !prev);
                }}
                className={`flex h-12 shrink-0 items-center gap-2 rounded-2xl border px-3 text-[11px] font-bold transition-all active:scale-95 ${
                  includeZeroPartnerships
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                    : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                }`}
              >
                <span
                  className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors ${
                    includeZeroPartnerships
                      ? "bg-lime-400"
                      : "bg-neutral-300 dark:bg-neutral-700"
                  }`}
                >
                  <span
                    className={`inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform ${
                      includeZeroPartnerships
                        ? "translate-x-4"
                        : "translate-x-0.5"
                    }`}
                  />
                </span>
                <span className="whitespace-nowrap">0 Runs</span>
              </button>
            </div>
          )}

          {/* Highlighted "Me" Card + Separate Black 3D Rank Card */}
          {meEntry && (
            <div
              key={`me-${selectedMetricId}-${sortOrder}`}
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
                No players ranked yet.
              </p>
            </div>
          ) : (
            <ul
              key={`${selectedMetricId}-${sortOrder}-${partnershipPlayerId}-${includeZeroPartnerships}`}
              className="animate-card-in flex flex-col gap-2"
            >
              {rankedList.map((entry) => {
                const { player, stats, value, rank } = entry;
                const isMe =
                  selectedMetricId === "highestPartnership"
                    ? Boolean(
                        mePlayerId && entry.batterIds?.includes(mePlayerId),
                      )
                    : player.id === mePlayerId;
                const isFirst = rank === 1;
                const isPartnershipView =
                  selectedMetricId === "highestPartnership";

                if (isPartnershipView) {
                  const pPartner = entry.partner;
                  return (
                    <li key={entry.key ?? player.id}>
                      <Link
                        href={`/stats?player=${player.id}`}
                        onClick={() => vibrate(9)}
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition-all active:scale-[0.98] ${
                          isMe
                            ? "border-lime-400 bg-lime-50/60 dark:border-lime-500/70 dark:bg-lime-950/30 dark:text-neutral-200"
                            : isFirst
                              ? "border-neutral-900 bg-neutral-950 text-white inset-shadow-[0_0_10px] inset-shadow-neutral-700 dark:border-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-neutral-900/50"
                              : "border-neutral-200 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-200"
                        }`}
                      >
                        {/* Left Player (Side A) */}
                        <div className="flex w-[36%] min-w-0 items-center gap-2">
                          <span
                            className={`shrink-0 text-[11px] font-black ${
                              isFirst && !isMe
                                ? "text-lime-400 dark:text-lime-700"
                                : "text-neutral-400"
                            }`}
                          >
                            #{rank}
                          </span>
                          <PlayerAvatar player={player} size="size-9" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold leading-tight">
                              {player.name}
                            </p>
                            <p
                              className={`mt-0.5 text-[10px] font-semibold leading-none ${
                                isFirst && !isMe
                                  ? "text-neutral-400 dark:text-neutral-600"
                                  : "text-neutral-500 dark:text-neutral-400"
                              }`}
                            >
                              {entry.leftRuns}({entry.leftBalls})
                            </p>
                          </div>
                        </div>

                        {/* Middle Score */}
                        <div className="shrink-0 text-center">
                          <p className="text-xl font-black leading-none">
                            {value}
                            <span
                              className={`ml-0.5 text-[10px] font-semibold ${
                                isFirst && !isMe
                                  ? "text-neutral-400 dark:text-neutral-600"
                                  : "text-neutral-400"
                              }`}
                            >
                              ({entry.balls})
                            </span>
                          </p>
                          <p
                            className={`mt-0.5 text-[8px] font-bold uppercase tracking-wider ${
                              isFirst && !isMe
                                ? "text-neutral-400 dark:text-neutral-600"
                                : "text-neutral-400"
                            }`}
                          >
                            {entry.extras > 0
                              ? `Runs (+${entry.extras} ext)`
                              : "Runs"}
                          </p>
                        </div>

                        {/* Right Partner (Side B) */}
                        <div className="flex w-[36%] min-w-0 items-center justify-end gap-2 text-right">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold leading-tight">
                              {pPartner.name}
                            </p>
                            <p
                              className={`mt-0.5 text-[10px] font-semibold leading-none ${
                                isFirst && !isMe
                                  ? "text-neutral-400 dark:text-neutral-600"
                                  : "text-neutral-500 dark:text-neutral-400"
                              }`}
                            >
                              {entry.rightRuns}({entry.rightBalls})
                            </p>
                          </div>
                          <PlayerAvatar player={pPartner} size="size-9" />
                        </div>
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={player.id}>
                    <Link
                      href={`/stats?player=${player.id}`}
                      onClick={() => vibrate(9)}
                      className={`flex items-center gap-3 rounded-2xl border p-3 transition-all active:scale-[0.98] ${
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
                          {(capHoldersByPlayerId[player.id] ?? []).map(
                            (cap) => (
                              <span
                                key={cap.id}
                                role="img"
                                title={cap.label}
                                aria-label={cap.label}
                                className="inline-flex shrink-0 items-center"
                              >
                                <CricketCapIcon
                                  className={`size-4 ${cap.iconClass}`}
                                />
                              </span>
                            ),
                          )}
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
                          {getDisplayMatches(stats)}{" "}
                          {getDisplayMatches(stats) === 1 ? "match" : "matches"}{" "}
                          · {player.roleTag}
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
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Cap Legend Card at Bottom */}
          <section className="mt-2 rounded-3xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-700 dark:bg-neutral-800/60">
            <h2 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-neutral-700 dark:text-white">
              Caps Legend
            </h2>
            <ul className="flex flex-col gap-2">
              {CAPS.map((cap) => (
                <li
                  key={cap.id}
                  className="flex items-center gap-2.5 text-xs text-neutral-700 dark:text-neutral-300"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
                    <CricketCapIcon className={`size-4.5 ${cap.iconClass}`} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-neutral-900 dark:text-white">
                      {cap.label}
                    </span>
                    <span className="ml-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      — {cap.description}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
