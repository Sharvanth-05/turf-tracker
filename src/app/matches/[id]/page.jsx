"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import { LuArrowLeftRight, LuClock, LuCrown } from "react-icons/lu";
import { PiArrowLeftBold } from "react-icons/pi";
import { LocationAvatar, PlayerAvatar } from "@/components/match/MatchPickers";
import { cookie } from "@/helpers/fonts";
import { computeInnings, formatOvers } from "@/helpers/matchUtils";
import { getLocations, getMatches, getPlayers } from "@/helpers/storage";

const DISMISSAL_LABELS = {
  CAUGHT: "Caught",
  STUMPED: "Stumped",
  BOWLED: "Bowled",
  RUN_OUT: "Run Out",
  SELF_OUT: "Self-Out",
};

export default function MatchDetailPage() {
  const params = useParams();
  const matchId = params?.id ? String(params.id) : "";

  const [hydrated, setHydrated] = useState(false);
  const [match, setMatch] = useState(null);
  const [playersById, setPlayersById] = useState({});
  const [locationsById, setLocationsById] = useState({});
  const [activeInningsTab, setActiveInningsTab] = useState(1);

  useEffect(() => {
    const players = getPlayers();
    const locations = getLocations();
    const matches = getMatches();
    setPlayersById(Object.fromEntries(players.map((p) => [p.id, p])));
    setLocationsById(Object.fromEntries(locations.map((l) => [l.id, l])));
    setMatch(matches.find((m) => m.id === matchId) ?? null);
    setHydrated(true);
  }, [matchId]);

  const computed = useMemo(() => {
    if (!match) return null;
    const balls1 = match.innings1Deliveries ?? match.innings1Balls ?? [];
    const balls2 = match.innings2Deliveries ?? match.innings2Balls ?? [];
    const runRules = match.runRules ?? null;
    const inn1 = computeInnings(
      balls1,
      null,
      Number.POSITIVE_INFINITY,
      runRules,
    );
    const inn2 = computeInnings(
      balls2,
      inn1.runs,
      Number.POSITIVE_INFINITY,
      runRules,
    );
    return { balls1, balls2, inn1, inn2 };
  }, [match]);

  if (!hydrated) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-10 text-center">
        <p className="text-xs font-semibold text-neutral-500">
          Loading match scorecard...
        </p>
      </main>
    );
  }

  if (!match || !computed) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm font-bold text-neutral-900 dark:text-white">
          Match not found.
        </p>
        <Link
          href="/stats"
          className="rounded-xl bg-neutral-900 px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-neutral-900"
        >
          Back to Stats
        </Link>
      </main>
    );
  }

  const venue = locationsById[match.locationId] ?? null;
  const capA = playersById[match.sideA?.captainId] ?? null;
  const capB = playersById[match.sideB?.captainId] ?? null;
  const isFirstSideA = (match.firstInningsSide ?? "SIDE_A") === "SIDE_A";
  const activeInn = activeInningsTab === 1 ? computed.inn1 : computed.inn2;
  const activeBalls =
    activeInningsTab === 1 ? computed.balls1 : computed.balls2;
  const battingName =
    activeInningsTab === 1
      ? isFirstSideA
        ? (match.sideA?.displayName ?? "Team A")
        : (match.sideB?.displayName ?? "Team B")
      : isFirstSideA
        ? (match.sideB?.displayName ?? "Team B")
        : (match.sideA?.displayName ?? "Team A");
  const battingIds =
    activeInningsTab === 1
      ? isFirstSideA
        ? (match.sideA?.playerIds ?? [])
        : (match.sideB?.playerIds ?? [])
      : isFirstSideA
        ? (match.sideB?.playerIds ?? [])
        : (match.sideA?.playerIds ?? []);
  const bowlingIds =
    activeInningsTab === 1
      ? isFirstSideA
        ? (match.sideB?.playerIds ?? [])
        : (match.sideA?.playerIds ?? [])
      : isFirstSideA
        ? (match.sideA?.playerIds ?? [])
        : (match.sideB?.playerIds ?? []);

  // Group ball-by-ball deliveries by over
  const overGroups = [];
  let legalSeen = 0;
  for (const ball of activeBalls) {
    const overIdx = Math.floor(legalSeen / 6);
    if (!overGroups[overIdx]) {
      overGroups[overIdx] = { overNumber: overIdx + 1, balls: [] };
    }
    overGroups[overIdx].balls.push(ball);
    if (ball.isLegal) legalSeen += 1;
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32">
      {/* Top Bar */}
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between bg-white px-4 pt-4 pb-2.5 dark:bg-neutral-900">
        <Link
          href="/stats"
          className="flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-800 active:scale-95 dark:border-neutral-700 dark:text-neutral-200"
        >
          <PiArrowLeftBold className="size-3.5" />
          <span>Stats</span>
        </Link>
        <h1
          className={`${cookie.className} text-3xl text-neutral-900 dark:text-white`}
        >
          Scorecard
        </h1>
        <span className="w-16" />
      </div>

      {/* Match Header Card */}
      <section className="mb-3 rounded-3xl border border-neutral-200 bg-neutral-950 p-4 text-white dark:border-neutral-700">
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-neutral-400">
          <span className="inline-flex items-center gap-1">
            {venue && <LocationAvatar location={venue} size="size-4" />}
            <span>{venue?.name ?? "Unknown Turf"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <LuClock className="size-3" />
            {match.totalOvers} Ov
            {match.durationMinutes ? ` · ${match.durationMinutes} min` : ""}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {capA && <PlayerAvatar player={capA} size="size-9" />}
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 truncate text-xs font-bold text-neutral-300">
                <LuCrown className="size-3 shrink-0 text-amber-400" />
                <span className="truncate">
                  {match.sideA?.displayName ?? "Team A"}
                </span>
              </p>
              <p className="text-2xl font-black">
                {match.sideA?.score ?? 0}/{match.sideA?.wickets ?? 0}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-lime-400 px-2 py-1 text-[10px] font-black text-lime-950">
            {match.winnerSide === "SIDE_A"
              ? `${capA?.name ?? "A"} Won`
              : match.winnerSide === "SIDE_B"
                ? `${capB?.name ?? "B"} Won`
                : "Tied"}
          </span>
          <div className="flex min-w-0 items-center justify-end gap-2 text-right">
            <div className="min-w-0">
              <p className="inline-flex items-center justify-end gap-1 truncate text-xs font-bold text-neutral-300">
                <span className="truncate">
                  {match.sideB?.displayName ?? "Team B"}
                </span>
                <LuCrown className="size-3 shrink-0 text-indigo-400" />
              </p>
              <p className="text-2xl font-black">
                {match.sideB?.score ?? 0}/{match.sideB?.wickets ?? 0}
              </p>
            </div>
            {capB && <PlayerAvatar player={capB} size="size-9" />}
          </div>
        </div>
      </section>

      {/* Innings Tabs */}
      <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-700 dark:bg-neutral-900">
        {[1, 2].map((inn) => (
          <button
            key={inn}
            type="button"
            onClick={() => setActiveInningsTab(inn)}
            className={`rounded-xl py-2 text-xs font-bold transition-all ${
              activeInningsTab === inn
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "text-neutral-600 dark:text-neutral-300"
            }`}
          >
            {inn === 1 ? "1st Innings" : "2nd Innings"}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {/* Batting Table */}
        <section className="rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-600 dark:text-white">
              <GiCricketBat className="size-4" />
              <span>{battingName} Batting</span>
            </h2>
            <span className="text-xs font-black text-neutral-900 dark:text-white">
              {activeInn.runs}/{activeInn.wickets} (
              {formatOvers(activeInn.legalBalls)})
            </span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                <tr>
                  <th className="px-2.5 py-2">Batter</th>
                  <th className="px-1.5 py-2">Out</th>
                  <th className="px-1.5 py-2 text-right">R(B)</th>
                  <th className="px-1.5 py-2 text-right">SR</th>
                  <th className="px-1.5 py-2 text-right">4s</th>
                  <th className="px-2 py-2 text-right">6s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {battingIds.map((pid) => {
                  const p = playersById[pid];
                  const st = activeInn.playerStats?.[pid];
                  if (!p) return null;
                  const runs = st?.runs ?? 0;
                  const balls = st?.ballsFaced ?? 0;
                  const isOut = activeInn.outPlayerIds?.includes(pid);
                  const didBat = balls > 0 || runs > 0 || isOut;
                  const detail = activeInn.dismissalDetails?.[pid];
                  const sr = balls > 0 ? Math.round((runs / balls) * 100) : 0;
                  return (
                    <tr key={pid}>
                      <td className="px-2.5 py-2">
                        <span className="flex items-center gap-1.5">
                          <PlayerAvatar player={p} size="size-5" />
                          <span className="truncate font-semibold text-neutral-900 dark:text-white">
                            {p.name}
                          </span>
                        </span>
                      </td>
                      <td className="px-1.5 py-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                        {!didBat
                          ? "—"
                          : isOut
                            ? `${detail?.isWide ? "WD+" : ""}${DISMISSAL_LABELS[detail?.type] ?? "Out"}`
                            : "Not out"}
                      </td>
                      <td className="px-1.5 py-2 text-right font-bold text-neutral-900 dark:text-white">
                        {didBat ? (
                          <>
                            {runs}
                            {!isOut ? "*" : ""}
                            <span className="ml-0.5 text-[10px] font-normal text-neutral-400">
                              ({balls})
                            </span>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-1.5 py-2 text-right text-neutral-600 dark:text-neutral-300">
                        {didBat ? sr : "-"}
                      </td>
                      <td className="px-1.5 py-2 text-right font-bold text-fuchsia-700 dark:text-fuchsia-400">
                        {didBat ? (st?.fours ?? 0) : "-"}
                      </td>
                      <td className="px-2 py-2 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {didBat ? (st?.sixes ?? 0) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Extras Summary */}
        <section className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-2xl border border-neutral-200 p-2.5 inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <p className="text-lg font-black text-neutral-900 dark:text-white">
              {activeInn.extras.noBalls}
            </p>
            <p className="text-[9px] font-bold uppercase text-neutral-500">
              No Balls
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 p-2.5 inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <p className="text-lg font-black text-neutral-900 dark:text-white">
              {activeInn.extras.wides}
            </p>
            <p className="text-[9px] font-bold uppercase text-neutral-500">
              Wides
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 p-2.5 inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <p className="text-lg font-black text-neutral-900 dark:text-white">
              {activeInn.extras.deadBalls}
            </p>
            <p className="text-[9px] font-bold uppercase text-neutral-500">
              Dead Balls
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 p-2.5 inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <p className="text-lg font-black text-amber-600 dark:text-amber-400">
              {activeInn.illegalBalls}
            </p>
            <p className="text-[9px] font-bold uppercase text-neutral-500">
              Illegal
            </p>
          </div>
        </section>

        {/* Bowling Table */}
        <section className="rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
          <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-600 dark:text-white">
            <BiCricketBall className="size-4" />
            <span>Bowling</span>
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] font-bold uppercase text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                <tr>
                  <th className="px-2.5 py-2">Bowler</th>
                  <th className="px-1.5 py-2 text-right">Ov</th>
                  <th className="px-1.5 py-2 text-right">M</th>
                  <th className="px-1.5 py-2 text-right">R</th>
                  <th className="px-1.5 py-2 text-right">W</th>
                  <th className="px-2 py-2 text-right">Eco</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {bowlingIds
                  .filter((pid) => {
                    const st = activeInn.playerStats?.[pid];
                    return st && (st.ballsBowled > 0 || st.runsConceded > 0);
                  })
                  .map((pid) => {
                    const p = playersById[pid];
                    const st = activeInn.playerStats?.[pid];
                    if (!p || !st) return null;
                    const econ =
                      st.ballsBowled > 0
                        ? (st.runsConceded / (st.ballsBowled / 6)).toFixed(1)
                        : "0.0";
                    return (
                      <tr key={pid}>
                        <td className="px-2.5 py-2 font-semibold text-neutral-900 dark:text-white">
                          <span className="flex items-center gap-1.5">
                            <PlayerAvatar player={p} size="size-5" />
                            <span className="truncate">{p.name}</span>
                          </span>
                        </td>
                        <td className="px-1.5 py-2 text-right text-neutral-600 dark:text-neutral-400">
                          {formatOvers(st.ballsBowled)}
                        </td>
                        <td className="px-1.5 py-2 text-right text-neutral-600 dark:text-neutral-400">
                          {st.maidenOvers ?? 0}
                        </td>
                        <td className="px-1.5 py-2 text-right font-semibold text-neutral-900 dark:text-white">
                          {st.runsConceded}
                        </td>
                        <td className="px-1.5 py-2 text-right font-black text-lime-700 dark:text-lime-400">
                          {st.wickets}
                        </td>
                        <td className="px-2 py-2 text-right text-neutral-600 dark:text-neutral-400">
                          {econ}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Partnerships */}
        {activeInn.partnerships.length > 0 && (
          <section className="rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-600 dark:text-white">
              <LuArrowLeftRight className="size-3.5" />
              <span>Partnerships</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {activeInn.partnerships.map((p, idx) => {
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
                    key={`${idx}-${p.batterIds.join("-")}`}
                    className="flex flex-col gap-2 rounded-2xl border border-neutral-200 px-3 py-2.5 text-xs dark:border-neutral-700"
                  >
                    <div className="flex items-center justify-center">
                      <span className="text-xs font-black tabular-nums text-neutral-900 dark:text-white">
                        {p.runs}
                        <span className="ml-0.5 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                          ({p.balls})
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex w-[31%] min-w-0 items-center gap-1.5">
                        {p1 && <PlayerAvatar player={p1} size="size-5" />}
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
                        {p2 && <PlayerAvatar player={p2} size="size-5" />}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Fall of Wickets */}
        {activeInn.fallOfWickets.length > 0 && (
          <section className="rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-rose-500">
              Fall of Wickets
            </h2>
            <ul className="flex flex-col gap-1.5">
              {activeInn.fallOfWickets.map((fow) => {
                const outBatter = playersById[fow.batterId] ?? null;
                const bowler = fow.bowlerId
                  ? (playersById[fow.bowlerId] ?? null)
                  : null;
                const fielder =
                  (fow.dismissalType === "CAUGHT" ||
                    fow.dismissalType === "STUMPED") &&
                  fow.fielderId
                    ? (playersById[fow.fielderId] ?? null)
                    : null;
                const howText = `${fow.isWide ? "WD + " : ""}${DISMISSAL_LABELS[fow.dismissalType] ?? "Out"}`;
                const showSeparateBowler =
                  bowler &&
                  (fow.dismissalType === "CAUGHT" ||
                    fow.dismissalType === "STUMPED");
                return (
                  <li
                    key={`${fow.wicketNumber}-${fow.batterId}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 px-3 py-2 text-xs dark:border-neutral-700"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-neutral-800 dark:text-neutral-200">
                        <strong className="shrink-0 text-rose-600 dark:text-rose-400">
                          {fow.score}/{fow.wicketNumber}
                        </strong>
                        {outBatter && (
                          <PlayerAvatar player={outBatter} size="size-5" />
                        )}
                        <span className="truncate">
                          {outBatter?.name ?? "Batter"}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-1 pl-8 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                        <span>{howText}</span>
                        {fielder && (
                          <>
                            <span>by</span>
                            <PlayerAvatar player={fielder} size="size-4" />
                            <span className="truncate font-semibold text-neutral-700 dark:text-neutral-300">
                              {fielder.name}
                            </span>
                          </>
                        )}
                        {fow.dismissalType === "BOWLED" && bowler && (
                          <>
                            <span>by</span>
                            <PlayerAvatar player={bowler} size="size-4" />
                            <span className="truncate font-semibold text-neutral-700 dark:text-neutral-300">
                              {bowler.name}
                            </span>
                          </>
                        )}
                        {showSeparateBowler && (
                          <>
                            <span className="mx-0.5 text-neutral-300 dark:text-neutral-600">
                              ·
                            </span>
                            <span>b</span>
                            <PlayerAvatar player={bowler} size="size-4" />
                            <span className="truncate font-semibold text-neutral-700 dark:text-neutral-300">
                              {bowler.name}
                            </span>
                          </>
                        )}
                      </span>
                    </div>
                    <span className="shrink-0 text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                      Ov {fow.overLabel}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Ball-by-Ball Commentary */}
        {overGroups.length > 0 && (
          <section className="rounded-3xl border border-neutral-200 p-3.5 inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-600 dark:text-white">
              Ball by Ball
            </h2>
            <div className="flex flex-col gap-2">
              {overGroups.map((og) => {
                const overBowlers = Array.from(
                  new Set(og.balls.map((b) => b.bowlerId).filter(Boolean)),
                )
                  .map((id) => playersById[id])
                  .filter(Boolean);
                const overBatters = Array.from(
                  new Set(og.balls.map((b) => b.batterId).filter(Boolean)),
                )
                  .map((id) => playersById[id])
                  .filter(Boolean);
                return (
                  <div
                    key={og.overNumber}
                    className="rounded-2xl border border-neutral-200 p-2.5 inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100 dark:border-neutral-700 dark:inset-shadow-neutral-700/70"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                        Over {og.overNumber}
                      </span>
                      {overBowlers.map((b) => (
                        <span
                          key={b.id}
                          className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 py-0.5 pr-2 pl-0.5 text-[10px] font-bold text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                        >
                          <PlayerAvatar player={b} size="size-4" />
                          <span className="max-w-20 truncate">{b.name}</span>
                        </span>
                      ))}
                    </div>

                    {overBatters.length > 0 && (
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[9px] font-bold uppercase text-neutral-400">
                          Faced:
                        </span>
                        {overBatters.map((bat) => (
                          <span
                            key={bat.id}
                            className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 py-0.5 pr-2 pl-0.5 text-[10px] font-semibold text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                          >
                            <PlayerAvatar player={bat} size="size-4" />
                            <span className="max-w-20 truncate">
                              {bat.name}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {og.balls.map((b, bi) => (
                        <span
                          key={`${og.overNumber}-${bi}-${b.label}`}
                          title={`${playersById[b.bowlerId]?.name ?? ""} to ${playersById[b.batterId]?.name ?? ""}`}
                          className="rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] font-black text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
