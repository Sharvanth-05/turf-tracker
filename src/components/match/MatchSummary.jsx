"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import { LuCheck, LuPlus } from "react-icons/lu";
import { PiDownloadSimpleBold, PiTrashBold } from "react-icons/pi";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { cookie } from "@/helpers/fonts";
import { formatOvers } from "@/helpers/matchUtils";
import { getAvatarById, resolveAvatarBgColor } from "@/helpers/presets";

export default function MatchSummary({
  winnerInfo,
  winningCaptain,
  superOverCount,
  onDownloadMatch,
  onRequestDelete,
  onNewMatch,
  scorecardData = null,
}) {
  const [showScorecardSheet, setShowScorecardSheet] = useState(false);
  const [sheetInnings, setSheetInnings] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowScorecardSheet(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const avatar = winningCaptain ? getAvatarById(winningCaptain.avatarId) : null;
  const bgColor = winningCaptain
    ? resolveAvatarBgColor(winningCaptain.backgroundId)
    : null;

  const isFirstSideA =
    (scorecardData?.firstInningsSide ?? "SIDE_A") === "SIDE_A";
  const activeInn =
    sheetInnings === 1 ? scorecardData?.innings1 : scorecardData?.innings2;
  const battingIds =
    sheetInnings === 1
      ? isFirstSideA
        ? scorecardData?.sideAPlayerIds
        : scorecardData?.sideBPlayerIds
      : isFirstSideA
        ? scorecardData?.sideBPlayerIds
        : scorecardData?.sideAPlayerIds;
  const bowlingIds =
    sheetInnings === 1
      ? isFirstSideA
        ? scorecardData?.sideBPlayerIds
        : scorecardData?.sideAPlayerIds
      : isFirstSideA
        ? scorecardData?.sideAPlayerIds
        : scorecardData?.sideBPlayerIds;
  const playersById = scorecardData?.playersById ?? {};

  return (
    <div className="flex flex-1 flex-col items-center px-2 pb-4 text-center">
      {/* Winner header: starts centered, smoothly compacts upward after 1s — always visible */}
      <div
        className={`flex w-full flex-col items-center transition-all duration-700 ease-out ${
          showScorecardSheet ? "mt-2 mb-4" : "mt-16 mb-8"
        }`}
      >
        {winningCaptain && avatar && (
          <div
            style={{ backgroundColor: bgColor }}
            className={`relative overflow-hidden rounded-3xl shadow-xl transition-all duration-700 ease-out ${
              showScorecardSheet ? "mb-2.5 size-20" : "mb-5 size-36"
            }`}
          >
            <Image
              src={avatar.image}
              alt={winningCaptain.name}
              fill
              sizes="160px"
              preload
              className="object-contain object-bottom"
            />
          </div>
        )}

        <h2
          className={`${cookie.className} text-5xl leading-tight tracking-wide text-neutral-900 dark:text-white`}
        >
          {winnerInfo.name}
        </h2>
        <p className="-mt-4 text-sm font-bold text-neutral-800 dark:text-neutral-300">
          {winnerInfo.side === "TIE" ? "ended in a draw" : "has won the match"}
        </p>
        <p className="mt-0.5 text-xs font-medium text-neutral-600 dark:text-neutral-400">
          {winnerInfo.margin}
          {superOverCount > 0 ? ` · Super Over #${superOverCount}` : ""}
        </p>
        <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-lime-100 px-2.5 py-0.5 text-[10px] font-bold text-lime-900 dark:bg-lime-950/60 dark:text-lime-300">
          <LuCheck className="size-3" />
          <span>Match saved automatically</span>
        </p>

        {/* Action buttons: always visible right below winner details */}
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onDownloadMatch}
            aria-label="Download match data"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <PiDownloadSimpleBold className="size-4" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={onRequestDelete}
            aria-label="Delete match"
            className="flex size-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 active:scale-95 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-400"
          >
            <PiTrashBold className="size-4" />
          </button>

          <button
            type="button"
            onClick={onNewMatch}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-neutral-200 bg-black px-3.5 text-xs font-semibold text-neutral-100 active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
          >
            <LuPlus className="size-3.5 text-lime-300 dark:text-lime-700" />
            <span>New Match</span>
          </button>
        </div>
      </div>

      {/* Scrollable In-Flow Match Scorecard Card (slides in smoothly after 1s) */}
      {scorecardData && (
        <section
          className={`w-full rounded-3xl border border-neutral-200 bg-white p-3.5 text-left inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 transition-all duration-700 ease-out dark:border-neutral-700 dark:bg-neutral-900 dark:inset-shadow-neutral-700/70 ${
            showScorecardSheet
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-12 opacity-0"
          }`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-white">
              {sheetInnings === 1
                ? "1st Innings Summary"
                : "2nd Innings Summary"}
            </h3>
            <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-50 p-0.5 dark:border-neutral-700 dark:bg-neutral-800">
              {[1, 2].map((inn) => (
                <button
                  key={inn}
                  type="button"
                  onClick={() => setSheetInnings(inn)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all ${
                    sheetInnings === inn
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      : "text-neutral-600 dark:text-neutral-300"
                  }`}
                >
                  {inn === 1 ? "1st Inn" : "2nd Inn"}
                </button>
              ))}
            </div>
          </div>

          {activeInn && (
            <div className="flex flex-col gap-3">
              {/* Team Total Pill */}
              <div className="flex items-center justify-between rounded-2xl bg-neutral-950 px-3.5 py-2.5 text-white dark:bg-neutral-100 dark:text-neutral-900">
                <span className="truncate text-xs font-bold">
                  {sheetInnings === 1
                    ? isFirstSideA
                      ? scorecardData.sideAName
                      : scorecardData.sideBName
                    : isFirstSideA
                      ? scorecardData.sideBName
                      : scorecardData.sideAName}
                </span>
                <span className="shrink-0 text-sm font-black">
                  {activeInn.runs}/{activeInn.wickets} (
                  {formatOvers(activeInn.legalBalls)})
                </span>
              </div>

              {/* Extras Strip (same as LiveScoring 1st Innings Summary) */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
                  <p className="text-sm font-black text-neutral-900 dark:text-white">
                    {activeInn.extras?.noBalls ?? 0}
                  </p>
                  <p className="text-[8px] font-bold uppercase text-neutral-500">
                    NB
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
                  <p className="text-sm font-black text-neutral-900 dark:text-white">
                    {activeInn.extras?.wides ?? 0}
                  </p>
                  <p className="text-[8px] font-bold uppercase text-neutral-500">
                    WD
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
                  <p className="text-sm font-black text-neutral-900 dark:text-white">
                    {activeInn.extras?.deadBalls ?? 0}
                  </p>
                  <p className="text-[8px] font-bold uppercase text-neutral-500">
                    DB
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 py-1.5 dark:border-neutral-700 dark:bg-neutral-800/60">
                  <p className="text-sm font-black text-amber-600 dark:text-amber-400">
                    {activeInn.illegalBalls ?? 0}
                  </p>
                  <p className="text-[8px] font-bold uppercase text-neutral-500">
                    Illegal
                  </p>
                </div>
              </div>

              {/* Batting table with avatars */}
              <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                    <tr>
                      <th className="px-2.5 py-1.5">
                        <span className="inline-flex items-center gap-1">
                          <GiCricketBat className="size-3" />
                          <span>Batter</span>
                        </span>
                      </th>
                      <th className="px-1.5 py-1.5 text-right">R(B)</th>
                      <th className="px-1.5 py-1.5 text-right">4&apos;s</th>
                      <th className="px-2.5 py-1.5 text-right">6&apos;s</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {(battingIds ?? []).map((pid) => {
                      const p = playersById[pid];
                      const st = activeInn.playerStats?.[pid];
                      if (!p) return null;
                      const didBat =
                        (st?.ballsFaced ?? 0) > 0 ||
                        (st?.runs ?? 0) > 0 ||
                        activeInn.outPlayerIds?.includes(pid);
                      const isOut = activeInn.outPlayerIds?.includes(pid);
                      return (
                        <tr key={pid}>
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

              {/* Bowling table with avatars */}
              <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                    <tr>
                      <th className="px-2.5 py-1.5">
                        <span className="inline-flex items-center gap-1">
                          <BiCricketBall className="size-3" />
                          <span>Bowler</span>
                        </span>
                      </th>
                      <th className="px-1.5 py-1.5 text-right">Ov</th>
                      <th className="px-1.5 py-1.5 text-right">R</th>
                      <th className="px-2.5 py-1.5 text-right">W</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {(bowlingIds ?? [])
                      .filter((pid) => {
                        const st = activeInn.playerStats?.[pid];
                        return (
                          st && (st.ballsBowled > 0 || st.runsConceded > 0)
                        );
                      })
                      .map((pid) => {
                        const p = playersById[pid];
                        const st = activeInn.playerStats?.[pid];
                        if (!p || !st) return null;
                        return (
                          <tr key={pid}>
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
            </div>
          )}
        </section>
      )}
    </div>
  );
}
