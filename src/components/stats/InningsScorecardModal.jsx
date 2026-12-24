"use client";

import { useMemo, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import { LuX } from "react-icons/lu";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { computeInnings, formatOvers } from "@/helpers/matchUtils";

const DISMISSAL_LABELS = {
  CAUGHT: "Caught",
  STUMPED: "Stumped",
  BOWLED: "Bowled",
  RUN_OUT: "Run Out",
  SELF_OUT: "Self-Out",
};

export default function InningsScorecardModal({ match, playersById, onClose }) {
  const [activeInnings, setActiveInnings] = useState(1);

  const firstSide = match.firstInningsSide ?? "SIDE_A";
  const secondSide = firstSide === "SIDE_A" ? "SIDE_B" : "SIDE_A";
  const inn1BattingName =
    firstSide === "SIDE_A"
      ? (match.sideA?.displayName ?? "Team A")
      : (match.sideB?.displayName ?? "Team B");
  const inn2BattingName =
    secondSide === "SIDE_A"
      ? (match.sideA?.displayName ?? "Team A")
      : (match.sideB?.displayName ?? "Team B");

  const inn1Balls = Array.isArray(match.innings1Balls)
    ? match.innings1Balls
    : [];
  const inn2Balls = Array.isArray(match.innings2Balls)
    ? match.innings2Balls
    : [];

  const inn1Computed = useMemo(() => computeInnings(inn1Balls), [inn1Balls]);
  const inn2Computed = useMemo(() => computeInnings(inn2Balls), [inn2Balls]);

  const activeSideKey = activeInnings === 1 ? firstSide : secondSide;
  const bowlingSideKey = activeSideKey === "SIDE_A" ? "SIDE_B" : "SIDE_A";
  const computed = activeInnings === 1 ? inn1Computed : inn2Computed;
  const storedPerfMap =
    activeInnings === 1
      ? (match.innings1Performances ?? match.playerPerformances ?? {})
      : (match.innings2Performances ?? match.playerPerformances ?? {});

  const battingIds =
    (activeSideKey === "SIDE_A"
      ? match.sideA?.playerIds
      : match.sideB?.playerIds) ?? [];
  const bowlingIds =
    (bowlingSideKey === "SIDE_A"
      ? match.sideA?.playerIds
      : match.sideB?.playerIds) ?? [];

  const hasBallLog =
    activeInnings === 1 ? inn1Balls.length > 0 : inn2Balls.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Innings Scorecard"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
    >
      <div className="animate-modal-pop flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3 dark:border-neutral-700">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-black text-neutral-900 dark:text-white">
              {match.sideA?.displayName ?? "Team A"} vs{" "}
              {match.sideB?.displayName ?? "Team B"}
            </h3>
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {match.totalOvers} Ov Match Scorecard
            </p>
          </div>
          <button
            type="button"
            aria-label="Close scorecard"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
          >
            <LuX className="size-4" />
          </button>
        </div>

        {/* Innings Switcher */}
        <div className="p-3 pb-2">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-700 dark:bg-neutral-950">
            <button
              type="button"
              onClick={() => setActiveInnings(1)}
              className={`truncate rounded-lg border px-2 py-2 text-xs font-bold transition-all active:scale-95 ${
                activeInnings === 1
                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                  : "border-transparent text-neutral-600 dark:text-neutral-300"
              }`}
            >
              1st: {inn1BattingName}
            </button>
            <button
              type="button"
              onClick={() => setActiveInnings(2)}
              className={`truncate rounded-lg border px-2 py-2 text-xs font-bold transition-all active:scale-95 ${
                activeInnings === 2
                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                  : "border-transparent text-neutral-600 dark:text-neutral-300"
              }`}
            >
              2nd: {inn2BattingName}
            </button>
          </div>
        </div>

        {/* Scrollable Tables */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-4">
          {/* Batting Table */}
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
              <GiCricketBat className="size-3.5" />
              <span>Batting</span>
            </h4>
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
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
                  {battingIds.map((pid) => {
                    const p = playersById[pid];
                    const liveStats = hasBallLog
                      ? computed.playerStats[pid]
                      : null;
                    const stored = storedPerfMap[pid];
                    const runs = Number(liveStats?.runs ?? stored?.runs ?? 0);
                    const balls = Number(
                      liveStats?.ballsFaced ?? stored?.ballsFaced ?? 0,
                    );
                    const fours = Number(
                      liveStats?.fours ?? stored?.fours ?? 0,
                    );
                    const sixes = Number(
                      liveStats?.sixes ?? stored?.sixes ?? 0,
                    );
                    const detail = hasBallLog
                      ? computed.dismissalDetails?.[pid]
                      : null;
                    const dismissalType =
                      detail?.type ?? stored?.dismissalType ?? null;
                    const didBat =
                      balls > 0 || runs > 0 || Boolean(dismissalType);
                    const isNotOut = didBat && !dismissalType;
                    const sr = balls > 0 ? Math.round((runs / balls) * 100) : 0;

                    return (
                      <tr key={`bat-${pid}`}>
                        <td className="px-2.5 py-2">
                          <span className="flex items-center gap-1.5">
                            {p && <PlayerAvatar player={p} size="size-5" />}
                            <span className="max-w-20 truncate font-semibold text-neutral-900 dark:text-white">
                              {p?.name ?? "Player"}
                            </span>
                            {match.jokerId === pid && (
                              <span className="rounded bg-purple-100 px-1 py-px text-[9px] font-bold text-purple-800">
                                J
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-1.5 py-2 text-[10px] font-semibold">
                          {!didBat ? (
                            <span className="text-neutral-400">-</span>
                          ) : isNotOut ? (
                            <span className="text-lime-700 dark:text-lime-400">
                              Not out
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400">
                              {detail?.isKeeperCatch
                                ? "WK caught"
                                : (DISMISSAL_LABELS[dismissalType] ?? "Out")}
                            </span>
                          )}
                        </td>
                        <td className="px-1.5 py-2 text-right font-bold whitespace-nowrap text-neutral-900 dark:text-white">
                          {didBat ? (
                            <>
                              {runs}
                              {isNotOut ? "*" : ""}
                              <span className="text-[10px] font-normal text-neutral-400">
                                ({balls})
                              </span>
                            </>
                          ) : (
                            <span className="font-normal text-neutral-400">
                              -
                            </span>
                          )}
                        </td>
                        <td className="px-1.5 py-2 text-right text-neutral-600 dark:text-neutral-300">
                          {didBat ? sr : "-"}
                        </td>
                        <td className="px-1.5 py-2 text-right font-bold text-fuchsia-700 dark:text-fuchsia-400">
                          {didBat ? fours : "-"}
                        </td>
                        <td className="px-2.5 py-2 text-right font-bold text-emerald-700 dark:text-emerald-400">
                          {didBat ? sixes : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bowling Table */}
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
              <BiCricketBall className="size-3.5" />
              <span>Bowling</span>
            </h4>
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                  <tr>
                    <th className="px-2.5 py-2">Bowler</th>
                    <th className="px-2 py-2 text-right">Ov</th>
                    <th className="px-2 py-2 text-right">R</th>
                    <th className="px-2 py-2 text-right">W</th>
                    <th className="px-2.5 py-2 text-right">Eco</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {bowlingIds.map((pid) => {
                    const p = playersById[pid];
                    const liveStats = hasBallLog
                      ? computed.playerStats[pid]
                      : null;
                    const stored = storedPerfMap[pid];
                    const ballsBowled = Number(
                      liveStats?.ballsBowled ?? stored?.ballsBowled ?? 0,
                    );
                    const runsConceded = Number(
                      liveStats?.runsConceded ?? stored?.runsConceded ?? 0,
                    );
                    const wickets = Number(
                      liveStats?.wickets ?? stored?.wickets ?? 0,
                    );
                    const totalBalls = Number(
                      liveStats?.totalBallsBowled ??
                        stored?.totalBallsBowled ??
                        ballsBowled,
                    );
                    const didBowl =
                      ballsBowled > 0 ||
                      totalBalls > 0 ||
                      runsConceded > 0 ||
                      wickets > 0;
                    const eco =
                      ballsBowled > 0
                        ? (runsConceded / (ballsBowled / 6)).toFixed(1)
                        : "0.0";

                    return (
                      <tr key={`bowl-${pid}`}>
                        <td className="px-2.5 py-2">
                          <span className="flex items-center gap-1.5">
                            {p && <PlayerAvatar player={p} size="size-5" />}
                            <span className="max-w-24 truncate font-semibold text-neutral-900 dark:text-white">
                              {p?.name ?? "Player"}
                            </span>
                            {match.jokerId === pid && (
                              <span className="rounded bg-purple-100 px-1 py-px text-[9px] font-bold text-purple-800">
                                J
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right text-neutral-600 dark:text-neutral-300">
                          {didBowl ? formatOvers(ballsBowled) : "-"}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-neutral-900 dark:text-white">
                          {didBowl ? runsConceded : "-"}
                        </td>
                        <td className="px-2 py-2 text-right font-black text-lime-700 dark:text-lime-400">
                          {didBowl ? wickets : "-"}
                        </td>
                        <td className="px-2.5 py-2 text-right text-neutral-600 dark:text-neutral-300">
                          {didBowl ? eco : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
