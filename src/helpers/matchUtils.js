export const RUN_OPTIONS = [0, 1, 2, 3, 4, 6];
export const QUICK_OVERS = [3, 5, 6, 8, 10];

export function formatOvers(legalBalls) {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function getOrdinal(num) {
  const n = Math.max(1, Number(num) || 1);
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function getBowlerOverMap(deliveries) {
  const map = {};
  let legalCount = 0;
  for (const ball of deliveries) {
    if (!ball.isLegal) continue;
    const overNum = Math.floor(legalCount / 6) + 1;
    legalCount += 1;
    if (!ball.bowlerId) continue;
    if (!map[ball.bowlerId]) {
      map[ball.bowlerId] = [];
    }
    if (!map[ball.bowlerId].includes(overNum)) {
      map[ball.bowlerId].push(overNum);
    }
  }
  return map;
}

/**
 * Returns every bowler ID who bowled a legal delivery in the most recently
 * completed over. Handles Baby Overs so BOTH bowlers who bowled in that over
 * are blocked from bowling the next consecutive over.
 */
export function getPreviousOverBowlerIds(deliveries) {
  const totalLegal = deliveries.filter((d) => d.isLegal).length;
  const completedOvers = Math.floor(totalLegal / 6);
  if (completedOvers === 0) return [];
  const startLegal = (completedOvers - 1) * 6;
  const endLegal = completedOvers * 6;
  let seenLegal = 0;
  const ids = new Set();
  for (const ball of deliveries) {
    if (!ball.isLegal) continue;
    if (seenLegal >= startLegal && seenLegal < endLegal && ball.bowlerId) {
      ids.add(ball.bowlerId);
    }
    seenLegal += 1;
  }
  return Array.from(ids);
}

export function getInitialLetter(name) {
  const trimmed = String(name ?? "").trim();
  return trimmed ? trimmed[0].toUpperCase() : "T";
}

export function getLetterTextColor(hexColor) {
  const hex = hexColor.replace("#", "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : hex;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 155 ? "text-neutral-900" : "text-white";
}

export function createEmptyStats() {
  return {
    // Batting
    runs: 0,
    ballsFaced: 0,
    totalBallsFaced: 0,
    sixes: 0,
    fours: 0,
    threes: 0,
    twos: 0,
    singles: 0,
    dots: 0,
    noBallsFaced: 0,
    widesFaced: 0,
    deadBallsFaced: 0,
    nbWFaced: 0,
    dbWFaced: 0,
    // Bowling
    wickets: 0,
    ballsBowled: 0,
    totalBallsBowled: 0,
    illegalBallsBowled: 0,
    runsConceded: 0,
    noBalls: 0,
    wides: 0,
    deadBalls: 0,
    nbW: 0,
    dbW: 0,
    dotsBowled: 0,
    singlesConceded: 0,
    twosConceded: 0,
    threesConceded: 0,
    foursConceded: 0,
    sixesConceded: 0,
    bowledWickets: 0,
    caughtWickets: 0,
    stumpedWickets: 0,
    runsFromNoBalls: 0,
    runsFromDeadBalls: 0,
    maidenOvers: 0,
  };
}

export function computeInnings(
  deliveries,
  target = null,
  maxWickets = Infinity,
  runRules = null,
) {
  const wideExtraRun = runRules?.wideRun ? 1 : 0;
  const noBallExtraRun = runRules?.noBallRun ? 1 : 0;

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let illegalBalls = 0;
  const extras = {
    noBalls: 0,
    wides: 0,
    deadBalls: 0,
    nbW: 0,
    dbW: 0,
  };
  const outPlayerIds = [];
  const dismissals = {};
  const dismissalDetails = {};
  const catches = {};
  const keeperCatches = {};
  const stumpings = {};
  const playerStats = {};
  const fallOfWickets = [];
  const partnerships = [];
  const completedOversSummary = [];

  let activeP = {
    batterIds: [],
    batterRuns: {},
    batterBalls: {},
    runs: 0,
    balls: 0,
    isOut: false,
    wicketNumber: null,
    outBatterId: null,
  };

  const ensureBatterInPartnership = (id) => {
    if (!id) return;
    if (!activeP.batterIds.includes(id)) {
      if (activeP.batterIds.length < 2) {
        activeP.batterIds.push(id);
      }
    }
  };

  const ensurePlayer = (id) => {
    if (!id) return null;
    if (!playerStats[id]) {
      playerStats[id] = createEmptyStats();
    }
    return playerStats[id];
  };

  // Track maiden overs & per-over summaries
  let currentOverLegal = 0;
  let currentOverRuns = 0;
  let currentOverWickets = 0;
  const currentOverBowlers = new Set();
  const currentOverBatters = new Set();
  let currentOverBalls = [];

  for (const ball of deliveries) {
    const isNoBall = ball.type === "NB" || ball.type === "NB_W";
    const isWide = ball.type === "WD" || ball.type === "WD_STUMP";
    const isDeadBall = ball.type === "DB" || ball.type === "DB_W";
    const isNbW = ball.type === "NB_W";
    const isDbW = ball.type === "DB_W";
    const extraPenalty =
      (isWide ? wideExtraRun : 0) + (isNoBall ? noBallExtraRun : 0);
    const totalBallRuns = ball.runs + extraPenalty;

    runs += totalBallRuns;
    if (isNoBall) extras.noBalls += 1;
    if (isWide) extras.wides += 1;
    if (isDeadBall) extras.deadBalls += 1;
    if (isNbW) extras.nbW += 1;
    if (isDbW) extras.dbW += 1;

    // Check for manual batter switch (single-batter or two-batter switch)
    // Normal strike rotation (A/B <-> B/A) keeps the exact same pair and continues the partnership.
    const incomingPair = [ball.batterId, ball.nonStrikerId].filter(Boolean);
    const activePairSet = new Set(activeP.batterIds);
    const pairChanged =
      incomingPair.length > 0 &&
      activeP.batterIds.length > 0 &&
      (activeP.runs > 0 || activeP.balls > 0) &&
      (incomingPair.length !== activeP.batterIds.length ||
        incomingPair.some((id) => !activePairSet.has(id)));
    if (pairChanged) {
      partnerships.push({
        ...activeP,
        batterIds: [...activeP.batterIds],
        batterRuns: { ...activeP.batterRuns },
        batterBalls: { ...activeP.batterBalls },
        isOut: false,
        wicketNumber: null,
        outBatterId: null,
      });
      activeP = {
        batterIds: [...incomingPair].slice(0, 2),
        batterRuns: {},
        batterBalls: {},
        runs: 0,
        balls: 0,
        isOut: false,
        wicketNumber: null,
        outBatterId: null,
      };
    }

    ensureBatterInPartnership(ball.batterId);
    ensureBatterInPartnership(ball.nonStrikerId);
    activeP.runs += totalBallRuns;
    if (ball.isLegal) activeP.balls += 1;
    if (ball.batterId) {
      activeP.batterRuns[ball.batterId] =
        (activeP.batterRuns[ball.batterId] ?? 0) + ball.runs;
      if (ball.isLegal) {
        activeP.batterBalls[ball.batterId] =
          (activeP.batterBalls[ball.batterId] ?? 0) + 1;
      }
    }

    if (ball.isWicket) {
      wickets += 1;
      currentOverWickets += 1;
      const outId = ball.dismissedBatterId || ball.batterId;
      ensureBatterInPartnership(outId);
      const dismissalType =
        ball.dismissalType ?? (ball.isRunOut ? "RUN_OUT" : "BOWLED");
      if (outId && !outPlayerIds.includes(outId)) {
        outPlayerIds.push(outId);
        dismissals[outId] = dismissalType;
        dismissalDetails[outId] = {
          type: dismissalType,
          fielderId: ball.fielderId ?? null,
          bowlerId: ball.bowlerId ?? null,
          isKeeperCatch: Boolean(ball.isKeeperCatch),
          isWide: Boolean(isWide),
        };
      }
      if (ball.dismissalType === "CAUGHT" && ball.fielderId) {
        catches[ball.fielderId] = (catches[ball.fielderId] ?? 0) + 1;
        if (ball.isKeeperCatch) {
          keeperCatches[ball.fielderId] =
            (keeperCatches[ball.fielderId] ?? 0) + 1;
        }
      }
      if (ball.dismissalType === "STUMPED" && ball.fielderId) {
        stumpings[ball.fielderId] = (stumpings[ball.fielderId] ?? 0) + 1;
      }

      const overNumAtWkt = Math.floor(legalBalls / 6);
      const ballNumAtWkt = (legalBalls % 6) + (ball.isLegal ? 1 : 0);
      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        overLabel: ball.isLegal
          ? `${overNumAtWkt}.${ballNumAtWkt}`
          : `${overNumAtWkt}.${ballNumAtWkt}${isWide ? " wd" : ""}`,
        batterId: outId,
        dismissalType,
        fielderId: ball.fielderId ?? null,
        bowlerId: ball.bowlerId ?? null,
        isWide: Boolean(isWide),
      });

      partnerships.push({
        ...activeP,
        batterIds: [...activeP.batterIds],
        batterRuns: { ...activeP.batterRuns },
        batterBalls: { ...activeP.batterBalls },
        isOut: true,
        wicketNumber: wickets,
        outBatterId: outId,
      });
      activeP = {
        batterIds: activeP.batterIds.filter((bid) => bid !== outId),
        batterRuns: {},
        batterBalls: {},
        runs: 0,
        balls: 0,
        isOut: false,
        wicketNumber: null,
        outBatterId: null,
      };
    }

    if (ball.isLegal) {
      legalBalls += 1;
    } else {
      illegalBalls += 1;
    }

    const batter = ensurePlayer(ball.batterId);
    if (batter) {
      batter.runs += ball.runs;
      batter.totalBallsFaced += 1;
      if (isNoBall) batter.noBallsFaced += 1;
      if (isWide) batter.widesFaced += 1;
      if (isDeadBall) batter.deadBallsFaced += 1;
      if (isNbW) batter.nbWFaced += 1;
      if (isDbW) batter.dbWFaced += 1;
      if (ball.isLegal || isNoBall || isDeadBall) {
        batter.ballsFaced += 1;
      }
      if (ball.isLegal) {
        if (ball.runs === 6) batter.sixes += 1;
        else if (ball.runs === 4) batter.fours += 1;
        else if (ball.runs === 3) batter.threes += 1;
        else if (ball.runs === 2) batter.twos += 1;
        else if (ball.runs === 1) batter.singles += 1;
        else if (ball.runs === 0) batter.dots += 1;
      }
    }

    const bowler = ensurePlayer(ball.bowlerId);
    if (bowler) {
      bowler.runsConceded += totalBallRuns;
      bowler.totalBallsBowled += 1;
      if (isNoBall) {
        bowler.noBalls += 1;
        bowler.runsFromNoBalls += ball.runs + noBallExtraRun;
      }
      if (isWide) bowler.wides += 1;
      if (isDeadBall) {
        bowler.deadBalls += 1;
        bowler.runsFromDeadBalls += ball.runs;
      }
      if (isNbW) bowler.nbW += 1;
      if (isDbW) bowler.dbW += 1;

      if (ball.isLegal) {
        bowler.ballsBowled += 1;
        if (ball.runs === 6) bowler.sixesConceded += 1;
        else if (ball.runs === 4) bowler.foursConceded += 1;
        else if (ball.runs === 3) bowler.threesConceded += 1;
        else if (ball.runs === 2) bowler.twosConceded += 1;
        else if (ball.runs === 1) bowler.singlesConceded += 1;
        else if (ball.runs === 0) bowler.dotsBowled += 1;
      } else {
        bowler.illegalBallsBowled += 1;
      }

      if (ball.isWicket && !ball.isRunOut) {
        bowler.wickets += 1;
        const dType = ball.dismissalType ?? "BOWLED";
        if (dType === "CAUGHT") bowler.caughtWickets += 1;
        else if (dType === "STUMPED") bowler.stumpedWickets += 1;
        else bowler.bowledWickets += 1;
      }
    }

    currentOverRuns += totalBallRuns;
    if (ball.bowlerId) currentOverBowlers.add(ball.bowlerId);
    if (ball.batterId) currentOverBatters.add(ball.batterId);
    currentOverBalls.push(ball);
    if (ball.isLegal) {
      currentOverLegal += 1;
      if (currentOverLegal === 6) {
        if (currentOverRuns === 0 && currentOverBowlers.size === 1) {
          const [maidenBowlerId] = currentOverBowlers;
          const maidenBowler = ensurePlayer(maidenBowlerId);
          if (maidenBowler) maidenBowler.maidenOvers += 1;
        }
        completedOversSummary.push({
          overNumber: completedOversSummary.length + 1,
          bowlerIds: Array.from(currentOverBowlers),
          batterIds: Array.from(currentOverBatters),
          balls: currentOverBalls,
          runs: currentOverRuns,
          wickets: currentOverWickets,
        });
        currentOverLegal = 0;
        currentOverRuns = 0;
        currentOverWickets = 0;
        currentOverBowlers.clear();
        currentOverBatters.clear();
        currentOverBalls = [];
      }
    }
  }

  const allPartnerships = [...partnerships];
  if (activeP.runs > 0 || activeP.balls > 0) {
    allPartnerships.push({ ...activeP, batterIds: [...activeP.batterIds] });
  }

  return {
    runs,
    wickets,
    legalBalls,
    illegalBalls,
    extras,
    outPlayerIds,
    dismissals,
    dismissalDetails,
    catches,
    keeperCatches,
    stumpings,
    playerStats,
    fallOfWickets,
    partnerships: allPartnerships,
    activePartnership:
      activeP.batterIds.length > 0 || activeP.runs > 0 || activeP.balls > 0
        ? { ...activeP, batterIds: [...activeP.batterIds] }
        : null,
    completedOversSummary,
    allOut: maxWickets > 0 && wickets >= maxWickets,
    chased: target !== null && runs > target,
  };
}

export function getCurrentOverBalls(deliveries) {
  if (deliveries.length === 0) return [];
  const totalLegal = deliveries.filter((d) => d.isLegal).length;

  // At an exact over boundary (6, 12, 18...):
  // - If extras (WD/NB/DB) were bowled AFTER the 6th legal ball, show the new over's extras.
  // - Otherwise keep the just-completed over's balls visible so the 6th ball never vanishes.
  if (totalLegal > 0 && totalLegal % 6 === 0) {
    let lastLegalIdx = -1;
    for (let i = deliveries.length - 1; i >= 0; i -= 1) {
      if (deliveries[i].isLegal) {
        lastLegalIdx = i;
        break;
      }
    }
    const nextOverExtras = deliveries.slice(lastLegalIdx + 1);
    if (nextOverExtras.length > 0) return nextOverExtras;

    const legalBeforeCompletedOver = totalLegal - 6;
    let seen = 0;
    const completed = [];
    for (const ball of deliveries) {
      if (seen >= legalBeforeCompletedOver) {
        completed.push(ball);
      }
      if (ball.isLegal) seen += 1;
    }
    return completed;
  }

  const legalBeforeCurrentOver = Math.floor(totalLegal / 6) * 6;
  let seenLegal = 0;
  const overBalls = [];
  for (const d of deliveries) {
    if (seenLegal >= legalBeforeCurrentOver) {
      overBalls.push(d);
    }
    if (d.isLegal) seenLegal += 1;
  }
  return overBalls;
}

export function mergePlayerPerformances(
  statsA,
  statsB,
  allPlayerIds,
  dismissalsA = {},
  dismissalsB = {},
  catchesA = {},
  catchesB = {},
  stumpingsA = {},
  stumpingsB = {},
  keeperCatchesA = {},
  keeperCatchesB = {},
) {
  const merged = {};
  for (const id of allPlayerIds) {
    const a = statsA[id] ?? createEmptyStats();
    const b = statsB[id] ?? createEmptyStats();
    const ballsBowled = (a.ballsBowled ?? 0) + (b.ballsBowled ?? 0);
    const dismissalType = dismissalsA[id] ?? dismissalsB[id] ?? null;
    merged[id] = {
      // Batting
      runs: (a.runs ?? 0) + (b.runs ?? 0),
      ballsFaced: (a.ballsFaced ?? 0) + (b.ballsFaced ?? 0),
      totalBallsFaced: (a.totalBallsFaced ?? 0) + (b.totalBallsFaced ?? 0),
      sixes: (a.sixes ?? 0) + (b.sixes ?? 0),
      fours: (a.fours ?? 0) + (b.fours ?? 0),
      threes: (a.threes ?? 0) + (b.threes ?? 0),
      twos: (a.twos ?? 0) + (b.twos ?? 0),
      singles: (a.singles ?? 0) + (b.singles ?? 0),
      dots: (a.dots ?? 0) + (b.dots ?? 0),
      noBallsFaced: (a.noBallsFaced ?? 0) + (b.noBallsFaced ?? 0),
      widesFaced: (a.widesFaced ?? 0) + (b.widesFaced ?? 0),
      deadBallsFaced: (a.deadBallsFaced ?? 0) + (b.deadBallsFaced ?? 0),
      nbWFaced: (a.nbWFaced ?? 0) + (b.nbWFaced ?? 0),
      dbWFaced: (a.dbWFaced ?? 0) + (b.dbWFaced ?? 0),
      // Bowling
      wickets: (a.wickets ?? 0) + (b.wickets ?? 0),
      ballsBowled,
      totalBallsBowled: (a.totalBallsBowled ?? 0) + (b.totalBallsBowled ?? 0),
      illegalBallsBowled:
        (a.illegalBallsBowled ?? 0) + (b.illegalBallsBowled ?? 0),
      oversBowled: Number(`${Math.floor(ballsBowled / 6)}.${ballsBowled % 6}`),
      runsConceded: (a.runsConceded ?? 0) + (b.runsConceded ?? 0),
      noBalls: (a.noBalls ?? 0) + (b.noBalls ?? 0),
      wides: (a.wides ?? 0) + (b.wides ?? 0),
      deadBalls: (a.deadBalls ?? 0) + (b.deadBalls ?? 0),
      nbW: (a.nbW ?? 0) + (b.nbW ?? 0),
      dbW: (a.dbW ?? 0) + (b.dbW ?? 0),
      dotsBowled: (a.dotsBowled ?? 0) + (b.dotsBowled ?? 0),
      singlesConceded: (a.singlesConceded ?? 0) + (b.singlesConceded ?? 0),
      twosConceded: (a.twosConceded ?? 0) + (b.twosConceded ?? 0),
      threesConceded: (a.threesConceded ?? 0) + (b.threesConceded ?? 0),
      foursConceded: (a.foursConceded ?? 0) + (b.foursConceded ?? 0),
      sixesConceded: (a.sixesConceded ?? 0) + (b.sixesConceded ?? 0),
      bowledWickets: (a.bowledWickets ?? 0) + (b.bowledWickets ?? 0),
      caughtWickets: (a.caughtWickets ?? 0) + (b.caughtWickets ?? 0),
      stumpedWickets: (a.stumpedWickets ?? 0) + (b.stumpedWickets ?? 0),
      runsFromNoBalls: (a.runsFromNoBalls ?? 0) + (b.runsFromNoBalls ?? 0),
      runsFromDeadBalls:
        (a.runsFromDeadBalls ?? 0) + (b.runsFromDeadBalls ?? 0),
      maidenOvers: (a.maidenOvers ?? 0) + (b.maidenOvers ?? 0),
      // Dismissal & Fielding
      notOut: !dismissalType,
      dismissalType,
      catches: (catchesA[id] ?? 0) + (catchesB[id] ?? 0),
      keeperCatches: (keeperCatchesA[id] ?? 0) + (keeperCatchesB[id] ?? 0),
      stumpings: (stumpingsA[id] ?? 0) + (stumpingsB[id] ?? 0),
    };
  }
  return merged;
}

export function getDeliveryChipClass(label) {
  if (label.startsWith("W") && !label.startsWith("WD")) {
    return "border-rose-300 bg-rose-100 text-rose-800";
  }
  if (label === "6" || label.includes("+6")) {
    return "border-lime-400 bg-lime-200 text-lime-950";
  }
  if (label === "4" || label.includes("+4")) {
    return "border-emerald-300 bg-emerald-100 text-emerald-900";
  }
  if (
    label.startsWith("WD") ||
    label.startsWith("NB") ||
    label.startsWith("DB")
  ) {
    return "border-amber-300 bg-amber-100 text-amber-900";
  }
  return "border-neutral-200 bg-white text-neutral-800";
}
