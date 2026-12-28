import { computeInnings, mergePlayerPerformances } from "./matchUtils";

export function formatMatchDate(isoDate) {
  if (!isoDate) return "";
  try {
    return new Date(isoDate).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

export function getMatchUniquePlayerIds(match) {
  const ids = new Set([
    ...(match.sideA?.playerIds ?? []),
    ...(match.sideB?.playerIds ?? []),
  ]);
  if (match.jokerId) ids.add(match.jokerId);
  return Array.from(ids);
}

/**
 * Derives up-to-date player performances directly from raw ball-by-ball arrays
 * (`innings1Balls` / `innings2Balls`) whenever present so that adding new stats
 * in the future automatically backfills every saved match. Falls back to the
 * stored `playerPerformances` / `innings1Performances` / `innings2Performances`
 * for legacy matches without ball arrays.
 */
function resolveMatchPerformance(match, playerId, filter) {
  const hasBallLogs =
    Array.isArray(match.innings1Balls) || Array.isArray(match.innings2Balls);

  if (hasBallLogs) {
    const balls1 = Array.isArray(match.innings1Balls)
      ? match.innings1Balls
      : [];
    const balls2 = Array.isArray(match.innings2Balls)
      ? match.innings2Balls
      : [];
    const allIds = getMatchUniquePlayerIds(match);
    const inn1 = computeInnings(balls1);
    const inn2 = computeInnings(balls2);

    if (filter === "hitting") {
      const merged = mergePlayerPerformances(
        inn1.playerStats,
        {},
        allIds,
        inn1.dismissals,
        {},
        inn1.catches,
        {},
        inn1.stumpings,
        {},
        inn1.keeperCatches,
        {},
      );
      return { perf: merged[playerId] ?? null, fromInningsMap: true };
    }
    if (filter === "chasing") {
      const merged = mergePlayerPerformances(
        {},
        inn2.playerStats,
        allIds,
        {},
        inn2.dismissals,
        {},
        inn2.catches,
        {},
        inn2.stumpings,
        {},
        inn2.keeperCatches,
      );
      return { perf: merged[playerId] ?? null, fromInningsMap: true };
    }
    const merged = mergePlayerPerformances(
      inn1.playerStats,
      inn2.playerStats,
      allIds,
      inn1.dismissals,
      inn2.dismissals,
      inn1.catches,
      inn2.catches,
      inn1.stumpings,
      inn2.stumpings,
      inn1.keeperCatches,
      inn2.keeperCatches,
    );
    return { perf: merged[playerId] ?? null, fromInningsMap: true };
  }

  if (filter === "hitting") {
    return {
      perf: match.innings1Performances?.[playerId] ?? null,
      fromInningsMap: Boolean(match.innings1Performances),
    };
  }
  if (filter === "chasing") {
    return {
      perf: match.innings2Performances?.[playerId] ?? null,
      fromInningsMap: Boolean(match.innings2Performances),
    };
  }
  return {
    perf: match.playerPerformances?.[playerId] ?? null,
    fromInningsMap: false,
  };
}

function hasPlayerInningsActivity(perf) {
  if (!perf) return false;
  return (
    (perf.ballsFaced ?? 0) > 0 ||
    (perf.totalBallsFaced ?? 0) > 0 ||
    (perf.runs ?? 0) > 0 ||
    (perf.oversBowled ?? 0) > 0 ||
    (perf.totalBallsBowled ?? 0) > 0 ||
    (perf.wickets ?? 0) > 0 ||
    (perf.catches ?? 0) > 0 ||
    (perf.stumpings ?? 0) > 0 ||
    (perf.noBalls ?? 0) > 0 ||
    (perf.wides ?? 0) > 0 ||
    (perf.deadBalls ?? 0) > 0 ||
    Boolean(perf.dismissalType)
  );
}

export function computePlayerStats(playerId, matches, filter = "overall") {
  let matchesPlayed = 0;
  let matchesBatted = 0;
  let matchesBowled = 0;
  let matchesNeither = 0;
  let totalRuns = 0;
  let totalBallsFaced = 0;
  let totalBallsFacedAll = 0;
  let totalSixes = 0;
  let totalFours = 0;
  let totalThrees = 0;
  let totalTwos = 0;
  let totalSingles = 0;
  let totalDots = 0;
  let totalFifties = 0;
  let totalHundreds = 0;
  let totalNoBallsFaced = 0;
  let totalWidesFaced = 0;
  let totalDeadBallsFaced = 0;
  let highScore = 0;
  let totalWickets = 0;
  let totalBallsBowled = 0;
  let totalLegalBallsBowled = 0;
  let totalIllegalBallsBowled = 0;
  let totalOversBowled = 0;
  let totalRunsConceded = 0;
  let totalNoBalls = 0;
  let totalWides = 0;
  let totalDeadBalls = 0;
  let totalNbW = 0;
  let totalDbW = 0;
  let totalDotsBowled = 0;
  let totalSinglesConceded = 0;
  let totalTwosConceded = 0;
  let totalThreesConceded = 0;
  let totalFoursConceded = 0;
  let totalSixesConceded = 0;
  let totalBowledWickets = 0;
  let totalCaughtWickets = 0;
  let totalStumpedWickets = 0;
  let totalRunsFromNoBalls = 0;
  let totalRunsFromDeadBalls = 0;
  let totalMaidenOvers = 0;
  let totalCatches = 0;
  let totalKeeperCatches = 0;
  let totalDucks = 0;
  let highestPartnership = 0;
  let highestPartnershipDetail = null;
  let totalStumpings = 0;
  let notOuts = 0;
  let matchesCaptained = 0;
  let captainWins = 0;
  let winningTeamMatches = 0;
  const dismissalCounts = {
    CAUGHT: 0,
    STUMPED: 0,
    BOWLED: 0,
    RUN_OUT: 0,
    SELF_OUT: 0,
  };
  const scoreLog = [];

  // Process oldest → newest for chronological score trend
  const chronological = [...matches].sort(
    (a, b) => new Date(a.date ?? 0).getTime() - new Date(b.date ?? 0).getTime(),
  );

  for (const match of chronological) {
    const inA = match.sideA?.playerIds?.includes(playerId);
    const inB = match.sideB?.playerIds?.includes(playerId);
    const isJoker = match.jokerId === playerId;

    const { perf, fromInningsMap } = resolveMatchPerformance(
      match,
      playerId,
      filter,
    );

    if (filter === "hitting" || filter === "chasing") {
      if (fromInningsMap) {
        if (!perf && !inA && !inB && !isJoker) continue;
        if (!hasPlayerInningsActivity(perf)) continue;
      } else {
        if (isJoker || !match.firstInningsSide) continue;
        const battedFirst =
          (inA && match.firstInningsSide === "SIDE_A") ||
          (inB && match.firstInningsSide === "SIDE_B");
        if (filter === "hitting" && !battedFirst) continue;
        if (filter === "chasing" && battedFirst) continue;
      }
    } else if (!inA && !inB && !isJoker && !perf) {
      continue;
    }

    matchesPlayed += 1;

    const runs = Number(perf?.runs ?? 0);
    const ballsFaced = Number(perf?.ballsFaced ?? 0);
    const ballsFacedAll = Number(perf?.totalBallsFaced ?? ballsFaced);
    const sixes = Number(perf?.sixes ?? 0);
    const fours = Number(perf?.fours ?? 0);
    const threes = Number(perf?.threes ?? 0);
    const twos = Number(perf?.twos ?? 0);
    const singles = Number(perf?.singles ?? 0);
    const dots = Number(perf?.dots ?? 0);
    const noBallsFaced = Number(perf?.noBallsFaced ?? 0);
    const widesFaced = Number(perf?.widesFaced ?? 0);
    const deadBallsFaced = Number(perf?.deadBallsFaced ?? 0);
    const wickets = Number(perf?.wickets ?? 0);
    const legalBallsBowled = Number(perf?.ballsBowled ?? 0);
    const ballsBowledAll = Number(perf?.totalBallsBowled ?? legalBallsBowled);
    const illegalBallsBowled = Number(perf?.illegalBallsBowled ?? 0);
    const oversBowled = Number(perf?.oversBowled ?? 0);
    const runsConceded = Number(perf?.runsConceded ?? 0);
    const noBalls = Number(perf?.noBalls ?? 0);
    const wides = Number(perf?.wides ?? 0);
    const deadBalls = Number(perf?.deadBalls ?? 0);
    const nbW = Number(perf?.nbW ?? 0);
    const dbW = Number(perf?.dbW ?? 0);
    const dotsBowled = Number(perf?.dotsBowled ?? 0);
    const singlesConceded = Number(perf?.singlesConceded ?? 0);
    const twosConceded = Number(perf?.twosConceded ?? 0);
    const threesConceded = Number(perf?.threesConceded ?? 0);
    const foursConceded = Number(perf?.foursConceded ?? 0);
    const sixesConceded = Number(perf?.sixesConceded ?? 0);
    const bowledWickets = Number(perf?.bowledWickets ?? 0);
    const caughtWickets = Number(perf?.caughtWickets ?? 0);
    const stumpedWickets = Number(perf?.stumpedWickets ?? 0);
    const runsFromNoBalls = Number(perf?.runsFromNoBalls ?? 0);
    const runsFromDeadBalls = Number(perf?.runsFromDeadBalls ?? 0);
    const maidenOvers = Number(perf?.maidenOvers ?? 0);
    const catches = Number(perf?.catches ?? 0);
    const keeperCatches = Number(perf?.keeperCatches ?? 0);
    const stumpings = Number(perf?.stumpings ?? 0);
    const notOut = Boolean(perf?.notOut);
    const dismissalType = perf?.dismissalType ?? null;

    const didBatThisMatch =
      ballsFaced > 0 || ballsFacedAll > 0 || Boolean(dismissalType);
    const didBowlThisMatch =
      legalBallsBowled > 0 || ballsBowledAll > 0 || oversBowled > 0;
    if (didBatThisMatch) {
      matchesBatted += 1;
    }
    if (dismissalType && runs === 0) {
      totalDucks += 1;
    }
    if (didBowlThisMatch) {
      matchesBowled += 1;
    }
    if (!didBatThisMatch && !didBowlThisMatch) {
      matchesNeither += 1;
    }

    if (dismissalType && dismissalType in dismissalCounts) {
      dismissalCounts[dismissalType] += 1;
    }
    if (notOut) notOuts += 1;
    totalCatches += catches;
    totalKeeperCatches += keeperCatches;
    totalStumpings += stumpings;

    totalRuns += runs;
    totalBallsFaced += ballsFaced;
    totalBallsFacedAll += ballsFacedAll;
    totalSixes += sixes;
    totalFours += fours;
    totalThrees += threes;
    totalTwos += twos;
    totalSingles += singles;
    totalDots += dots;
    totalNoBallsFaced += noBallsFaced;
    totalWidesFaced += widesFaced;
    totalDeadBallsFaced += deadBallsFaced;
    if (runs > highScore) highScore = runs;
    if (runs >= 100) totalHundreds += 1;
    else if (runs >= 50) totalFifties += 1;
    totalWickets += wickets;
    totalBallsBowled += ballsBowledAll;
    totalLegalBallsBowled += legalBallsBowled;
    totalIllegalBallsBowled += illegalBallsBowled;
    totalOversBowled += oversBowled;
    totalRunsConceded += runsConceded;
    totalNoBalls += noBalls;
    totalWides += wides;
    totalDeadBalls += deadBalls;
    totalNbW += nbW;
    totalDbW += dbW;
    totalDotsBowled += dotsBowled;
    totalSinglesConceded += singlesConceded;
    totalTwosConceded += twosConceded;
    totalThreesConceded += threesConceded;
    totalFoursConceded += foursConceded;
    totalSixesConceded += sixesConceded;
    totalBowledWickets += bowledWickets;
    totalCaughtWickets += caughtWickets;
    totalStumpedWickets += stumpedWickets;
    totalRunsFromNoBalls += runsFromNoBalls;
    totalRunsFromDeadBalls += runsFromDeadBalls;
    totalMaidenOvers += maidenOvers;

    if (
      !isJoker &&
      ((inA && match.winnerSide === "SIDE_A") ||
        (inB && match.winnerSide === "SIDE_B"))
    ) {
      winningTeamMatches += 1;
    }

    const didBat =
      ballsFaced > 0 || ballsFacedAll > 0 || Boolean(dismissalType);
    const inn1Deliveries =
      match.innings1Deliveries ?? match.innings1Balls ?? [];
    const inn2Deliveries =
      match.innings2Deliveries ?? match.innings2Balls ?? [];
    const checkDeliveries = (dels) => {
      if (!dels.length) return;
      const { partnerships } = computeInnings(
        dels,
        null,
        Infinity,
        match.runRules,
      );
      for (const p of partnerships) {
        if (!p.batterIds || p.batterIds.length !== 2) continue;
        if (!p.batterIds.includes(playerId)) continue;
        if (
          p.runs > highestPartnership ||
          (p.runs === highestPartnership &&
            highestPartnershipDetail &&
            p.balls < highestPartnershipDetail.balls)
        ) {
          const sumBatterRuns = p.batterIds.reduce(
            (sum, id) => sum + Number(p.batterRuns?.[id] ?? 0),
            0,
          );
          highestPartnership = p.runs;
          highestPartnershipDetail = {
            runs: p.runs,
            balls: p.balls,
            extras: Math.max(0, p.runs - sumBatterRuns),
            batterIds: [...p.batterIds],
            batterRuns: { ...p.batterRuns },
            batterBalls: { ...p.batterBalls },
          };
        }
      }
    };
    if (filter === "hitting") checkDeliveries(inn1Deliveries);
    else if (filter === "chasing") checkDeliveries(inn2Deliveries);
    else {
      checkDeliveries(inn1Deliveries);
      checkDeliveries(inn2Deliveries);
    }

    scoreLog.push({
      matchId: match.id,
      date: formatMatchDate(match.date),
      runs,
      ballsFaced,
      didBat,
      wickets,
      notOut,
      dismissalType,
      isJoker,
      opponent: isJoker
        ? "Both"
        : inA
          ? (match.sideB?.displayName ?? "Team B")
          : (match.sideA?.displayName ?? "Team A"),
    });

    if (match.sideA?.captainId === playerId) {
      matchesCaptained += 1;
      if (match.winnerSide === "SIDE_A") captainWins += 1;
    } else if (match.sideB?.captainId === playerId) {
      matchesCaptained += 1;
      if (match.winnerSide === "SIDE_B") captainWins += 1;
    }
  }

  const totalDismissals =
    dismissalCounts.CAUGHT +
    dismissalCounts.STUMPED +
    dismissalCounts.BOWLED +
    dismissalCounts.RUN_OUT +
    dismissalCounts.SELF_OUT;
  const hasBattingAverage = totalDismissals > 0;
  const battingAverage = hasBattingAverage ? totalRuns / totalDismissals : 0;
  const hasBowlingAverage = totalWickets > 0;
  const bowlingAverage = hasBowlingAverage
    ? totalRunsConceded / totalWickets
    : 0;
  const strikeRate =
    totalBallsFaced > 0 ? (totalRuns / totalBallsFaced) * 100 : 0;
  const economyRate =
    totalLegalBallsBowled > 0
      ? totalRunsConceded / (totalLegalBallsBowled / 6)
      : totalOversBowled > 0
        ? totalRunsConceded / totalOversBowled
        : 0;
  const captainWinRate =
    matchesCaptained > 0 ? (captainWins / matchesCaptained) * 100 : 0;
  const teamWinRate =
    matchesPlayed > 0 ? (winningTeamMatches / matchesPlayed) * 100 : 0;

  return {
    matchesPlayed,
    matchesBatted,
    matchesBowled,
    matchesNotBatted: Math.max(0, matchesPlayed - matchesBatted),
    matchesNotBowled: Math.max(0, matchesPlayed - matchesBowled),
    matchesNeither,
    totalRuns,
    totalBallsFaced,
    totalBallsFacedAll,
    totalSixes,
    totalFours,
    totalThrees,
    totalTwos,
    totalSingles,
    totalDots,
    totalFifties,
    totalHundreds,
    totalNoBallsFaced,
    totalWidesFaced,
    totalDeadBallsFaced,
    battingAverage,
    hasBattingAverage,
    totalDismissals,
    bowlingAverage,
    hasBowlingAverage,
    strikeRate,
    highScore,
    totalWickets,
    totalBallsBowled,
    totalLegalBallsBowled,
    totalIllegalBallsBowled,
    totalOversBowled,
    totalRunsConceded,
    totalNoBalls,
    totalWides,
    totalDeadBalls,
    totalNbW,
    totalDbW,
    totalDotsBowled,
    totalSinglesConceded,
    totalTwosConceded,
    totalThreesConceded,
    totalFoursConceded,
    totalSixesConceded,
    totalBowledWickets,
    totalCaughtWickets,
    totalStumpedWickets,
    totalRunsFromNoBalls,
    totalRunsFromDeadBalls,
    totalMaidenOvers,
    totalCatches,
    totalKeeperCatches,
    totalDucks,
    highestPartnership,
    highestPartnershipDetail,
    totalStumpings,
    notOuts,
    economyRate,
    matchesCaptained,
    captainWins,
    captainWinRate,
    winningTeamMatches,
    teamWinRate,
    dismissalCounts,
    scoreLog,
  };
}

export function computeHighestPartnershipsByPair(matches) {
  const bestByPair = new Map();

  for (const match of matches) {
    const inn1Deliveries =
      match.innings1Deliveries ?? match.innings1Balls ?? [];
    const inn2Deliveries =
      match.innings2Deliveries ?? match.innings2Balls ?? [];

    const scanDeliveries = (dels) => {
      if (!dels.length) return;
      const { partnerships } = computeInnings(
        dels,
        null,
        Infinity,
        match.runRules,
      );
      for (const p of partnerships) {
        if (!p.batterIds || p.batterIds.length !== 2) continue;
        if (p.runs === 0 && p.balls === 0) continue;
        const canonical = [...p.batterIds].sort().join("__");
        const existing = bestByPair.get(canonical);
        if (
          !existing ||
          p.runs > existing.runs ||
          (p.runs === existing.runs && p.balls < existing.balls)
        ) {
          const sumBatterRuns = p.batterIds.reduce(
            (sum, id) => sum + Number(p.batterRuns?.[id] ?? 0),
            0,
          );
          bestByPair.set(canonical, {
            key: canonical,
            runs: p.runs,
            balls: p.balls,
            extras: Math.max(0, p.runs - sumBatterRuns),
            batterIds: [...p.batterIds],
            batterRuns: { ...p.batterRuns },
            batterBalls: { ...p.batterBalls },
            matchId: match.id,
            date: match.date,
          });
        }
      }
    };

    scanDeliveries(inn1Deliveries);
    scanDeliveries(inn2Deliveries);
  }

  return Array.from(bestByPair.values());
}

export function computeRoleRank(player, players, matches) {
  if (!player) return { rank: 0, total: 0, label: "" };

  const role = player.roleTag;
  const peers = players.filter((p) => p.roleTag === role);
  const scored = peers.map((p) => {
    const stats = computePlayerStats(p.id, matches);
    let score = 0;
    if (role === "Batsman") {
      score = stats.totalRuns;
    } else if (role === "Bowler") {
      score = stats.totalWickets * 100 - stats.economyRate;
    } else {
      score =
        stats.totalRuns + stats.totalWickets * 15 + stats.totalCatches * 5;
    }
    return { id: p.id, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const index = scored.findIndex((item) => item.id === player.id);

  return {
    rank: index >= 0 ? index + 1 : peers.length,
    total: peers.length,
    label:
      role === "Batsman"
        ? "Ranking"
        : role === "Bowler"
          ? "Bowler Ranking"
          : "AR Ranking",
  };
}

export function computeOverallTotals(matches) {
  let totalRuns = 0;
  let totalWickets = 0;
  let sideAWins = 0;
  let sideBWins = 0;
  let ties = 0;

  for (const match of matches) {
    totalRuns +=
      Number(match.sideA?.score ?? 0) + Number(match.sideB?.score ?? 0);
    totalWickets +=
      Number(match.sideA?.wickets ?? 0) + Number(match.sideB?.wickets ?? 0);
    if (match.winnerSide === "SIDE_A") sideAWins += 1;
    else if (match.winnerSide === "SIDE_B") sideBWins += 1;
    else ties += 1;
  }

  return {
    totalMatches: matches.length,
    totalRuns,
    totalWickets,
    sideAWins,
    sideBWins,
    ties,
  };
}

export function computeLocationStats(
  locations,
  matches,
  defaultHours = 2,
  sessionHoursMap = {},
) {
  const map = new Map();
  for (const loc of locations) {
    map.set(loc.id, {
      location: loc,
      matchesPlayed: 0,
      totalSpent: 0,
      dayMatches: 0,
      nightMatches: 0,
      sideAWins: 0,
      sideBWins: 0,
      ties: 0,
      totalRuns: 0,
      totalWickets: 0,
      totalCatches: 0,
      highestScore: 0,
      avgTeamScore: 0,
      _inningsCount: 0,
      _sessions: new Map(),
    });
  }

  for (const match of matches) {
    const entry = map.get(match.locationId);
    if (!entry) continue;
    entry.matchesPlayed += 1;
    if (match.timeSlot === "BEFORE_6PM") entry.dayMatches += 1;
    else if (match.timeSlot === "AFTER_6PM") entry.nightMatches += 1;
    if (match.winnerSide === "SIDE_A") entry.sideAWins += 1;
    else if (match.winnerSide === "SIDE_B") entry.sideBWins += 1;
    else entry.ties += 1;

    const scoreA = Number(match.sideA?.score ?? 0);
    const scoreB = Number(match.sideB?.score ?? 0);
    const wktsA = Number(match.sideA?.wickets ?? 0);
    const wktsB = Number(match.sideB?.wickets ?? 0);
    entry.totalRuns += scoreA + scoreB;
    entry.totalWickets += wktsA + wktsB;
    if (match.playerPerformances) {
      for (const perf of Object.values(match.playerPerformances)) {
        entry.totalCatches += Number(perf?.catches ?? 0);
      }
    }
    entry.highestScore = Math.max(entry.highestScore, scoreA, scoreB);
    entry._inningsCount += 2;

    if (match.totalCost) {
      entry.totalSpent += Number(match.totalCost);
    } else {
      const refIso = match.startedAt || match.date;
      if (refIso) {
        const d = new Date(refIso);
        if (!Number.isNaN(d.getTime())) {
          const dateKey = d.toISOString().slice(0, 10);
          const startMinutes = d.getHours() * 60 + d.getMinutes();
          const prev = entry._sessions.get(dateKey);
          if (prev === undefined || startMinutes < prev) {
            entry._sessions.set(dateKey, startMinutes);
          }
        }
      }
    }
  }

  for (const entry of map.values()) {
    const dayRate = Number(entry.location.rateBefore6PM ?? 0);
    const nightRate = Number(entry.location.rateAfter6PM ?? 0);
    const cutoff = 18 * 60;
    for (const [dateKey, startMinutes] of entry._sessions.entries()) {
      const sessionKey = `${dateKey}__${entry.location.id}`;
      const hours = Number(sessionHoursMap?.[sessionKey] ?? defaultHours) || 2;
      const endMinutes = startMinutes + Math.round(hours * 60);
      const beforeMin = Math.max(
        0,
        Math.min(endMinutes, cutoff) - startMinutes,
      );
      const afterMin = Math.max(0, endMinutes - Math.max(startMinutes, cutoff));
      entry.totalSpent += Math.round((beforeMin / 60) * dayRate);
      entry.totalSpent += Math.round((afterMin / 60) * nightRate);
    }
    entry.avgTeamScore =
      entry._inningsCount > 0
        ? Number((entry.totalRuns / entry._inningsCount).toFixed(1))
        : 0;
    delete entry._sessions;
    delete entry._inningsCount;
  }

  return Array.from(map.values()).sort(
    (a, b) => b.matchesPlayed - a.matchesPlayed || b.totalSpent - a.totalSpent,
  );
}
