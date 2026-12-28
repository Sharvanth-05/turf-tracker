"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { ScoreTrendChart } from "@/components/stats/StatsCharts";
import { computePlayerStats } from "@/helpers/statsUtils";
import { getMatches, getMePlayerId, getPlayers } from "@/helpers/storage";

function CricketCapIcon({ className = "size-4" }) {
  return (
    <svg
      viewBox="0 0 64 48"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="40.5" cy="6.8" rx="3" ry="1.4" />
      <path d="M16 25.5C18.5 13 28.5 8 38.8 8.3c3 4.6 5.4 13.8 5.2 21.8-6.8-3.8-17-6.2-28-4.6Z" />
      <path d="M41.3 8.8C51 11 56.5 19.5 55.8 31.2c-3.1-1.3-6.2-2.2-9.5-2.6.2-7.8-1.9-15.6-5-19.8Z" />
      <path d="M14.2 27.2C24.5 24.4 35.5 26.8 43.2 31.6L34 38.2c-3.2 1.8-6.6 1.5-10.2-1.4-4.2-3.4-8.4-7.4-13.8-6.5-1.6.3-2.9 1-3.8 2 2-2.8 4.9-4.3 8-5.1Z" />
      <path d="M4.8 34.4c1.5-3.4 4.8-4.8 8.7-3.4-2.5 1.8-4.8 4.4-6.9 6.6-1.9.7-3.1-.7-1.8-3.2Z" />
    </svg>
  );
}

const SPOTLIGHT_CAPS = [
  {
    id: "orange",
    label: "Orange Cap",
    unit: "Runs",
    iconClass: "text-orange-400",
    ringClass: "ring-orange-400/70",
    getValue: (s) => s.totalRuns,
  },
  {
    id: "purple",
    label: "Purple Cap",
    unit: "Wkts",
    iconClass: "text-purple-400",
    ringClass: "ring-purple-400/70",
    getValue: (s) => s.totalWickets,
  },
  {
    id: "white",
    label: "White Cap",
    unit: "Catches",
    iconClass: "text-white",
    ringClass: "ring-white/70",
    getValue: (s) => s.totalCatches,
  },
];

export default function HomeShowcase() {
  const [hydrated, setHydrated] = useState(false);
  const [players, setPlayers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [mePlayerId, setMePlayerId] = useState("");

  useEffect(() => {
    setPlayers(getPlayers());
    setMatches(getMatches());
    setMePlayerId(getMePlayerId());
    setHydrated(true);
  }, []);

  const allStats = useMemo(
    () =>
      players.map((player) => ({
        player,
        stats: computePlayerStats(player.id, matches, "overall"),
      })),
    [players, matches],
  );

  const capLeaders = useMemo(() => {
    return SPOTLIGHT_CAPS.map((cap) => {
      if (allStats.length === 0) return { cap, entry: null, value: 0 };
      const sorted = [...allStats].sort((a, b) => {
        const diff =
          Number(cap.getValue(b.stats) ?? 0) -
          Number(cap.getValue(a.stats) ?? 0);
        if (diff !== 0) return diff;
        if (cap.id === "orange") {
          return (
            Number(a.stats.totalBallsFaced ?? 0) -
            Number(b.stats.totalBallsFaced ?? 0)
          );
        }
        if (cap.id === "purple") {
          const aBalls = Number(a.stats.totalLegalBallsBowled ?? 0);
          const bBalls = Number(b.stats.totalLegalBallsBowled ?? 0);
          const aEcon =
            aBalls > 0
              ? Number(a.stats.economyRate ?? 0)
              : Number.POSITIVE_INFINITY;
          const bEcon =
            bBalls > 0
              ? Number(b.stats.economyRate ?? 0)
              : Number.POSITIVE_INFINITY;
          if (Math.abs(aEcon - bEcon) > 1e-6) return aEcon - bEcon;
          return aBalls - bBalls;
        }
        return a.player.name.localeCompare(b.player.name);
      });
      const top = sorted[0];
      const val = Number(cap.getValue(top.stats) ?? 0);
      return { cap, entry: val > 0 ? top : null, value: val };
    });
  }, [allStats]);

  const featuredEntry = useMemo(() => {
    if (allStats.length === 0) return null;
    if (mePlayerId) {
      const me = allStats.find((e) => e.player.id === mePlayerId);
      if (me) return me;
    }
    return capLeaders[0]?.entry ?? allStats[0];
  }, [allStats, mePlayerId, capLeaders]);

  if (!hydrated || players.length === 0) return null;

  return (
    <div className="my-2 flex w-full max-w-sm flex-col gap-2">
      {/* Top Cap Holders Row (avatars + cap icons) */}
      <div className="grid grid-cols-3 gap-2">
        {capLeaders.map(({ cap, entry, value }) => (
          <Link
            key={cap.id}
            href={`/rankings?cap=${cap.id}`}
            className="flex flex-col items-center gap-0.5 rounded-2xl border border-white/25 bg-black/35 px-2 py-2 text-center backdrop-blur-sm transition-transform active:scale-95"
          >
            <CricketCapIcon className={`size-5 ${cap.iconClass}`} />
            {entry ? (
              <>
                <div className={`rounded-full ring-2 ${cap.ringClass}`}>
                  <PlayerAvatar player={entry.player} size="size-9" />
                </div>
                <p className="w-full truncate text-[11px] font-bold text-white">
                  {entry.player.name}
                </p>
                <p className="text-[10px] font-extrabold text-white/80">
                  {value} {cap.unit}
                </p>
              </>
            ) : (
              <p className="py-2 text-[10px] font-semibold text-white/60">
                No leader
              </p>
            )}
          </Link>
        ))}
      </div>

      {/* Live Batting Trend Graph Card */}
      {featuredEntry && (
        <Link
          href={`/stats?player=${featuredEntry.player.id}`}
          className="rounded-3xl border border-white/25 bg-black/35 p-3 text-left backdrop-blur-sm transition-transform active:scale-[0.99]"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <PlayerAvatar player={featuredEntry.player} size="size-7" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-white">
                  {featuredEntry.player.name}
                </p>
                <p className="text-[10px] font-medium text-white/70">
                  Recent Batting Form
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-lime-400 px-2 py-0.5 text-[10px] font-black text-lime-950">
              {featuredEntry.stats.totalRuns} R
            </span>
          </div>
          <ScoreTrendChart
            scoreLog={featuredEntry.stats.scoreLog}
            animKey={`home-${featuredEntry.player.id}`}
            lightText
          />
        </Link>
      )}
    </div>
  );
}
