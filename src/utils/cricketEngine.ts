import {
  DEFAULT_EXTRA_RUNS,
  DEFAULT_OVERS_LIMIT,
  DEFAULT_TEAM_A,
  DEFAULT_TEAM_B,
  DEFAULT_WICKETS_LIMIT,
} from '../constants/appConstants';
import {
  BallEvent,
  BallKind,
  BatterStats,
  BowlerStats,
  DismissalType,
  InningsState,
  MatchConfig,
  MatchDelta,
  MatchState,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function getCurrentOverIndex(inn: InningsState): number {
  return inn.currentOverIndex ?? Math.floor(inn.legalBalls / 6);
}

export function getBallsInCurrentOver(inn: InningsState): number {
  return inn.ballsInCurrentOver ?? inn.legalBalls % 6;
}

export function formatInningsOvers(inn: InningsState): string {
  return `${getCurrentOverIndex(inn)}.${getBallsInCurrentOver(inn)}`;
}

export function calcRunRate(runs: number, legalBalls: number): string {
  if (legalBalls === 0) return '0.00';
  return (runs / (legalBalls / 6)).toFixed(2);
}

export function calcStrikeRate(runs: number, balls: number): string {
  if (balls === 0) return '0.0';
  return ((runs / balls) * 100).toFixed(1);
}

export function calcEconomy(runs: number, legalBalls: number): string {
  if (legalBalls === 0) return '0.00';
  return (runs / (legalBalls / 6)).toFixed(2);
}

export function totalExtras(extras: InningsState['extras']): number {
  return extras.wide + extras.nb + extras.bye + extras.lb;
}

export function createInnings(
  battingTeam: string,
  bowlingTeam: string,
  striker = 'Batter 1',
  nonStriker: string | null = 'Batter 2',
  bowler = 'Bowler 1'
): InningsState {
  const batters: Record<string, BatterStats> = {
    [striker]: { runs: 0, balls: 0, fours: 0, sixes: 0 },
  };
  if (nonStriker) {
    batters[nonStriker] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
  }
  const bowlers: Record<string, BowlerStats> = {
    [bowler]: { runs: 0, wickets: 0, legalBalls: 0, dots: 0 },
  };
  return {
    battingTeam,
    bowlingTeam,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    currentOverIndex: 0,
    ballsInCurrentOver: 0,
    extras: { wide: 0, nb: 0, bye: 0, lb: 0 },
    striker,
    nonStriker,
    bowler,
    isFreeHit: false,
    batters,
    bowlers,
    balls: [],
    fow: [],
  };
}

export function createMatch(partialConfig?: Partial<MatchConfig>): MatchState {
  const teamA = partialConfig?.teamA?.trim() || DEFAULT_TEAM_A;
  const teamB = partialConfig?.teamB?.trim() || DEFAULT_TEAM_B;
  const teamAMembers = partialConfig?.teamAMembers ?? [];
  const teamBMembers = partialConfig?.teamBMembers ?? [];

  const config: MatchConfig = {
    teamA,
    teamB,
    teamAMembers,
    teamBMembers,
    oversLimit:
      partialConfig?.oversLimit !== undefined ? partialConfig.oversLimit : DEFAULT_OVERS_LIMIT,
    wicketsLimit: partialConfig?.wicketsLimit ?? DEFAULT_WICKETS_LIMIT,
    wideRuns: partialConfig?.wideRuns ?? DEFAULT_EXTRA_RUNS,
    noBallRuns: partialConfig?.noBallRuns ?? DEFAULT_EXTRA_RUNS,
    freeHitOnNoBall: partialConfig?.freeHitOnNoBall ?? true,
    lastManBatting: partialConfig?.lastManBatting ?? false,
    oneTipOneHand: partialConfig?.oneTipOneHand ?? false,
    doubleLastOver: partialConfig?.doubleLastOver ?? false,
    wallBonusRuns: partialConfig?.wallBonusRuns ?? 0,
    isSuperOver: partialConfig?.isSuperOver,
    tournamentId: partialConfig?.tournamentId,
    fixtureId: partialConfig?.fixtureId,
    toss: partialConfig?.toss,
  };

  // Determine batting first based on toss if provided
  let battingFirst = teamA;
  let bowlingFirst = teamB;
  let batMembers = teamAMembers;
  let bowlMembers = teamBMembers;

  if (config.toss) {
    const winnerIsA = config.toss.winner === teamA;
    const winnerBats = config.toss.decision === 'bat';
    const aBatsFirst = (winnerIsA && winnerBats) || (!winnerIsA && !winnerBats);
    if (!aBatsFirst) {
      battingFirst = teamB;
      bowlingFirst = teamA;
      batMembers = teamBMembers;
      bowlMembers = teamAMembers;
    }
  }

  const striker = batMembers[0] || 'Batter 1';
  const nonStriker = batMembers[1] || 'Batter 2';
  const bowler = bowlMembers[0] || 'Bowler 1';

  const now = Date.now();
  return {
    id: `match_${now}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
    config,
    currentInningsIndex: 0,
    innings: [createInnings(battingFirst, bowlingFirst, striker, nonStriker, bowler)],
    status: 'live',
    resultText: null,
  };
}

export function getCurrentInnings(match: MatchState): InningsState {
  return match.innings[match.currentInningsIndex] ?? match.innings[0];
}

function cloneInnings(inn: InningsState): InningsState {
  return JSON.parse(JSON.stringify(inn)) as InningsState;
}

function ensurePlayers(inn: InningsState): void {
  if (!inn.batters[inn.striker]) {
    inn.batters[inn.striker] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
  }
  if (inn.nonStriker && !inn.batters[inn.nonStriker]) {
    inn.batters[inn.nonStriker] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
  }
  if (!inn.bowlers[inn.bowler]) {
    inn.bowlers[inn.bowler] = { runs: 0, wickets: 0, legalBalls: 0, dots: 0 };
  }
}

export function getEffectiveWicketsLimit(match: MatchState, battingTeam: string): number {
  const members =
    battingTeam === match.config.teamA
      ? match.config.teamAMembers
      : match.config.teamBMembers;

  if (members && members.length >= 2) {
    const teamWickets = match.config.lastManBatting ? members.length : members.length - 1;
    return Math.max(1, Math.min(match.config.wicketsLimit, teamWickets));
  }
  return Math.max(1, match.config.wicketsLimit);
}

function evaluateMatchProgress(match: MatchState): MatchState {
  const inn = getCurrentInnings(match);
  const { oversLimit } = match.config;
  const oversDone = oversLimit !== null && getCurrentOverIndex(inn) >= oversLimit;
  const maxWickets = getEffectiveWicketsLimit(match, inn.battingTeam);
  const allOut = inn.wickets >= maxWickets;

  if (match.currentInningsIndex === 0) {
    if (oversDone || allOut) {
      return {
        ...match,
        status: 'innings_break',
        updatedAt: Date.now(),
      };
    }
    return { ...match, updatedAt: Date.now() };
  }

  // 2nd Innings chase evaluation
  const target = match.innings[0].runs + 1;
  if (inn.runs >= target) {
    const wicketsLeft = Math.max(1, maxWickets - inn.wickets);
    return {
      ...match,
      status: 'completed',
      resultText: `${inn.battingTeam} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}!`,
      updatedAt: Date.now(),
    };
  }

  if (oversDone || allOut) {
    const firstRuns = match.innings[0].runs;
    let resultText = 'Match Tied!';
    if (inn.runs < firstRuns) {
      const margin = firstRuns - inn.runs;
      resultText = `${match.innings[0].battingTeam} won by ${margin} run${margin === 1 ? '' : 's'}!`;
    }
    return {
      ...match,
      status: 'completed',
      resultText,
      updatedAt: Date.now(),
    };
  }

  return { ...match, updatedAt: Date.now() };
}

export function scoreDelivery(
  match: MatchState,
  payload: {
    kind: Exclude<BallKind, 'wicket'>;
    runs?: number;
    extraRuns?: number;
  }
): MatchState {
  if (match.status !== 'live') return match;

  const inn = cloneInnings(getCurrentInnings(match));
  ensurePlayers(inn);

  const kind = payload.kind;
  const overNumber = getCurrentOverIndex(inn);
  const isDoubleOver =
    Boolean(match.config.doubleLastOver) &&
    match.config.oversLimit !== null &&
    overNumber === match.config.oversLimit - 1;
  const multiplier = isDoubleOver ? 2 : 1;

  const batRuns = (payload.runs ?? 0) * multiplier;
  const extraRuns = (payload.extraRuns ?? 0) * multiplier;
  const legal = kind !== 'wide' && kind !== 'nb';

  const ball: BallEvent = {
    id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    runs: batRuns,
    extraRuns,
    legal,
    striker: inn.striker,
    bowler: inn.bowler,
    overNumber,
    wasFreeHit: inn.isFreeHit,
  };

  inn.balls.push(ball);
  inn.runs += batRuns + extraRuns;

  const batter = inn.batters[inn.striker];
  const bowler = inn.bowlers[inn.bowler];

  if (kind === 'run') {
    batter.runs += batRuns;
    batter.balls += 1;
    if (batRuns === 4) batter.fours += 1;
    if (batRuns === 6) batter.sixes += 1;
    bowler.runs += batRuns;
    if (batRuns === 0) bowler.dots += 1;
    inn.isFreeHit = false;
  } else if (kind === 'wide') {
    inn.extras.wide += extraRuns;
    bowler.runs += extraRuns;
  } else if (kind === 'nb') {
    inn.extras.nb += extraRuns;
    batter.runs += batRuns;
    batter.balls += 1;
    if (batRuns === 4) batter.fours += 1;
    if (batRuns === 6) batter.sixes += 1;
    bowler.runs += extraRuns + batRuns;
    if (match.config.freeHitOnNoBall) {
      inn.isFreeHit = true;
    }
  } else if (kind === 'bye' || kind === 'lb') {
    inn.extras[kind] += extraRuns;
    batter.balls += 1;
    inn.isFreeHit = false;
  }

  let overCompletedNow = false;
  if (legal) {
    inn.legalBalls += 1;
    bowler.legalBalls += 1;
    const nextBallsInOver = getBallsInCurrentOver(inn) + 1;
    if (nextBallsInOver >= 6) {
      inn.currentOverIndex = getCurrentOverIndex(inn) + 1;
      inn.ballsInCurrentOver = 0;
      overCompletedNow = true;
    } else {
      inn.currentOverIndex = getCurrentOverIndex(inn);
      inn.ballsInCurrentOver = nextBallsInOver;
    }
  }

  // Rotate strike on odd runs
  const runsForStrikeRotation =
    kind === 'run' || kind === 'nb'
      ? batRuns
      : kind === 'bye' || kind === 'lb'
      ? extraRuns
      : Math.max(0, extraRuns - 1);

  if (runsForStrikeRotation % 2 === 1 && inn.nonStriker) {
    [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
  }

  // Rotate strike at end of over
  if (overCompletedNow && inn.nonStriker) {
    [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
  }

  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;

  return evaluateMatchProgress({
    ...match,
    innings: nextInnings,
  });
}

export function scoreWicket(
  match: MatchState,
  payload: {
    outSlot: 'striker' | 'nonStriker';
    how: DismissalType;
    nextBatter?: string;
    runsCompleted?: number;
  }
): MatchState {
  if (match.status !== 'live') return match;

  const inn = cloneInnings(getCurrentInnings(match));
  ensurePlayers(inn);

  const outName =
    payload.outSlot === 'nonStriker' && inn.nonStriker ? inn.nonStriker : inn.striker;
  const runsCompleted = payload.runsCompleted ?? 0;
  const overNumber = getCurrentOverIndex(inn);

  inn.runs += runsCompleted;
  inn.wickets += 1;
  inn.legalBalls += 1;

  let overCompletedNow = false;
  const nextBallsInOver = getBallsInCurrentOver(inn) + 1;
  if (nextBallsInOver >= 6) {
    inn.currentOverIndex = overNumber + 1;
    inn.ballsInCurrentOver = 0;
    overCompletedNow = true;
  } else {
    inn.currentOverIndex = overNumber;
    inn.ballsInCurrentOver = nextBallsInOver;
  }

  const strikerStats = inn.batters[inn.striker];
  strikerStats.balls += 1;
  strikerStats.runs += runsCompleted;

  const bowler = inn.bowlers[inn.bowler];
  bowler.legalBalls += 1;
  bowler.runs += runsCompleted;
  if (payload.how !== 'Run out') {
    bowler.wickets += 1;
  }
  if (runsCompleted === 0) {
    bowler.dots += 1;
  }

  const outBatterStats = inn.batters[outName];
  outBatterStats.outHow = payload.how;
  outBatterStats.outBy = payload.how === 'Run out' ? undefined : inn.bowler;

  inn.fow.push({
    score: inn.runs,
    wickets: inn.wickets,
    batter: outName,
    overs: formatOvers(inn.legalBalls),
  });

  inn.balls.push({
    id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'wicket',
    runs: runsCompleted,
    extraRuns: 0,
    legal: true,
    striker: inn.striker,
    bowler: inn.bowler,
    how: payload.how,
    outPlayer: outName,
    overNumber,
    wasFreeHit: inn.isFreeHit,
  });

  inn.isFreeHit = false;

  const incoming = payload.nextBatter?.trim();
  const effectiveLimit = getEffectiveWicketsLimit(match, inn.battingTeam);
  const isAllOut = inn.wickets >= effectiveLimit;

  if (!isAllOut) {
    if (incoming) {
      if (!inn.batters[incoming]) {
        inn.batters[incoming] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
      }
      if (outName === inn.striker) {
        inn.striker = incoming;
      } else {
        inn.nonStriker = incoming;
      }
    } else if (match.config.lastManBatting) {
      // Last man batting solo
      if (outName === inn.striker && inn.nonStriker) {
        inn.striker = inn.nonStriker;
        inn.nonStriker = null;
      } else {
        inn.nonStriker = null;
      }
    } else {
      const autoName = `Batter ${Object.keys(inn.batters).length + 1}`;
      inn.batters[autoName] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
      if (outName === inn.striker) {
        inn.striker = autoName;
      } else {
        inn.nonStriker = autoName;
      }
    }
  }

  if (overCompletedNow && inn.nonStriker) {
    [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
  }

  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;

  return evaluateMatchProgress({
    ...match,
    innings: nextInnings,
  });
}

export function swapStrike(match: MatchState): MatchState {
  const inn = cloneInnings(getCurrentInnings(match));
  if (!inn.nonStriker) return match;
  [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;
  return { ...match, innings: nextInnings, updatedAt: Date.now() };
}

export function updateBatterNames(
  match: MatchState,
  strikerName: string,
  nonStrikerName: string | null
): MatchState {
  const inn = cloneInnings(getCurrentInnings(match));
  const sTrim = strikerName.trim();
  const nTrim = nonStrikerName?.trim() || null;
  if (!sTrim) return match;

  if (sTrim !== inn.striker) {
    const oldStats = inn.batters[inn.striker];
    if (!inn.batters[sTrim] && oldStats && oldStats.balls === 0 && oldStats.runs === 0) {
      delete inn.batters[inn.striker];
      inn.batters[sTrim] = oldStats;
    } else if (!inn.batters[sTrim]) {
      inn.batters[sTrim] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
    }
    inn.striker = sTrim;
  }

  if (nTrim && nTrim !== inn.nonStriker) {
    const oldNon = inn.nonStriker ? inn.batters[inn.nonStriker] : undefined;
    if (
      inn.nonStriker &&
      !inn.batters[nTrim] &&
      oldNon &&
      oldNon.balls === 0 &&
      oldNon.runs === 0
    ) {
      delete inn.batters[inn.nonStriker];
      inn.batters[nTrim] = oldNon;
    } else if (!inn.batters[nTrim]) {
      inn.batters[nTrim] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
    }
    inn.nonStriker = nTrim;
  }

  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;
  return { ...match, innings: nextInnings, updatedAt: Date.now() };
}

export function retireBatter(
  match: MatchState,
  slot: 'striker' | 'nonStriker',
  nextBatterName: string
): MatchState {
  const incoming = nextBatterName.trim();
  if (!incoming) return match;

  const inn = cloneInnings(getCurrentInnings(match));
  ensurePlayers(inn);

  const outgoing = slot === 'nonStriker' && inn.nonStriker ? inn.nonStriker : inn.striker;
  if (outgoing === incoming) return match;

  if (inn.batters[outgoing]) {
    inn.batters[outgoing].retired = true;
  }

  if (!inn.batters[incoming]) {
    inn.batters[incoming] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
  } else {
    inn.batters[incoming].retired = false;
  }

  if (slot === 'nonStriker' && inn.nonStriker !== null) {
    inn.nonStriker = incoming;
  } else {
    inn.striker = incoming;
  }

  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;
  return { ...match, innings: nextInnings, updatedAt: Date.now() };
}

export function changeBowler(
  match: MatchState,
  bowlerName: string,
  options?: { babyOver?: boolean }
): MatchState {
  const trimmed = bowlerName.trim();
  if (!trimmed) return match;
  const inn = cloneInnings(getCurrentInnings(match));
  if (!inn.bowlers[trimmed]) {
    const oldBowler = inn.bowlers[inn.bowler];
    if (oldBowler && oldBowler.legalBalls === 0 && oldBowler.runs === 0 && oldBowler.wickets === 0) {
      delete inn.bowlers[inn.bowler];
      inn.bowlers[trimmed] = oldBowler;
    } else {
      inn.bowlers[trimmed] = { runs: 0, wickets: 0, legalBalls: 0, dots: 0 };
    }
  }
  inn.bowler = trimmed;

  if (options?.babyOver && getBallsInCurrentOver(inn) > 0) {
    inn.currentOverIndex = getCurrentOverIndex(inn) + 1;
    inn.ballsInCurrentOver = 0;
    if (inn.nonStriker) {
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }
  }

  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;
  return evaluateMatchProgress({
    ...match,
    innings: nextInnings,
  });
}

export function updateExtraRules(
  match: MatchState,
  wideRuns: number,
  noBallRuns: number
): MatchState {
  return {
    ...match,
    config: {
      ...match.config,
      wideRuns: Math.max(0, Math.min(5, wideRuns)),
      noBallRuns: Math.max(0, Math.min(5, noBallRuns)),
    },
    updatedAt: Date.now(),
  };
}

export function startSecondInnings(match: MatchState): MatchState {
  if (match.currentInningsIndex === 1) return match;
  const first = match.innings[0];
  const battingTeam = first.bowlingTeam;
  const bowlingTeam = first.battingTeam;
  const batMembers =
    battingTeam === match.config.teamA ? match.config.teamAMembers : match.config.teamBMembers;
  const bowlMembers =
    bowlingTeam === match.config.teamA ? match.config.teamAMembers : match.config.teamBMembers;

  const second = createInnings(
    battingTeam,
    bowlingTeam,
    batMembers[0] || 'Batter 1',
    batMembers[1] || 'Batter 2',
    bowlMembers[0] || 'Bowler 1'
  );
  return {
    ...match,
    currentInningsIndex: 1,
    innings: [first, second],
    status: 'live',
    resultText: null,
    updatedAt: Date.now(),
  };
}

export function endFirstInningsManually(match: MatchState): MatchState {
  if (match.currentInningsIndex !== 0) return match;
  return {
    ...match,
    status: 'innings_break',
    updatedAt: Date.now(),
  };
}

export function formatBallLabel(ball: BallEvent): string {
  if (ball.kind === 'run') return String(ball.runs);
  if (ball.kind === 'wicket') return ball.runs > 0 ? `W+${ball.runs}` : 'W';
  if (ball.kind === 'wide') return ball.extraRuns > 1 ? `Wd+${ball.extraRuns - 1}` : 'Wd';
  if (ball.kind === 'nb') return ball.runs > 0 ? `Nb+${ball.runs}` : 'Nb';
  if (ball.kind === 'bye') return `B${ball.extraRuns}`;
  return `Lb${ball.extraRuns}`;
}

export function calcMvpPoints(params: {
  runs: number;
  fours: number;
  sixes: number;
  wickets: number;
  bowledBalls?: number;
  concededRuns?: number;
}): number {
  let pts = params.runs + params.fours * 2 + params.sixes * 4 + params.wickets * 20;
  if (params.bowledBalls && params.bowledBalls >= 6 && params.concededRuns !== undefined) {
    const eco = params.concededRuns / (params.bowledBalls / 6);
    pts += Math.max(0, Math.round((8 - eco) * 2));
  }
  return pts;
}

export function calcCurrentPartnership(inn: InningsState): { runs: number; balls: number } {
  let runs = 0;
  let balls = 0;
  for (let i = inn.balls.length - 1; i >= 0; i--) {
    const b = inn.balls[i];
    if (!b || b.kind === 'wicket') break;
    runs += b.runs + b.extraRuns;
    if (b.legal) balls += 1;
  }
  return { runs, balls };
}

export function startSuperOver(match: MatchState): MatchState {
  const first = match.innings[0];
  const second = match.innings[1];
  const teamBatFirst = second ? second.battingTeam : first.bowlingTeam;
  const teamBowlFirst = second ? second.bowlingTeam : first.battingTeam;

  return createMatch({
    ...match.config,
    teamA: teamBatFirst,
    teamB: teamBowlFirst,
    teamAMembers:
      teamBatFirst === match.config.teamA
        ? match.config.teamAMembers
        : match.config.teamBMembers,
    teamBMembers:
      teamBowlFirst === match.config.teamB
        ? match.config.teamBMembers
        : match.config.teamAMembers,
    oversLimit: 1,
    wicketsLimit: 2,
    isSuperOver: true,
    toss: undefined,
  });
}

export function editBallInInnings(
  match: MatchState,
  ballId: string,
  updated: { kind: Exclude<BallKind, 'wicket'>; runs: number; extraRuns: number }
): MatchState {
  const inn = cloneInnings(getCurrentInnings(match));
  const idx = inn.balls.findIndex((b) => b.id === ballId);
  if (idx === -1) return match;

  const target = inn.balls[idx];
  if (!target) return match;

  const legal = updated.kind !== 'wide' && updated.kind !== 'nb';
  inn.balls[idx] = {
    ...target,
    kind: updated.kind,
    runs: updated.runs,
    extraRuns: updated.extraRuns,
    legal,
    how: undefined,
    outPlayer: undefined,
  };

  // Recompute innings totals & player stats cleanly from balls
  inn.runs = 0;
  inn.wickets = 0;
  inn.legalBalls = 0;
  inn.extras = { wide: 0, nb: 0, bye: 0, lb: 0 };
  inn.fow = [];

  Object.keys(inn.batters).forEach((name) => {
    inn.batters[name] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
  });
  Object.keys(inn.bowlers).forEach((name) => {
    inn.bowlers[name] = { runs: 0, wickets: 0, legalBalls: 0, dots: 0 };
  });

  let maxOver = 0;
  let ballsInLastOver = 0;

  inn.balls.forEach((b) => {
    if (!inn.batters[b.striker]) {
      inn.batters[b.striker] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
    }
    if (!inn.bowlers[b.bowler]) {
      inn.bowlers[b.bowler] = { runs: 0, wickets: 0, legalBalls: 0, dots: 0 };
    }

    const bat = inn.batters[b.striker]!;
    const bowl = inn.bowlers[b.bowler]!;

    inn.runs += b.runs + b.extraRuns;

    if (b.kind === 'run') {
      bat.runs += b.runs;
      bat.balls += 1;
      if (b.runs === 4) bat.fours += 1;
      if (b.runs === 6) bat.sixes += 1;
      bowl.runs += b.runs;
      if (b.runs === 0) bowl.dots += 1;
    } else if (b.kind === 'wide') {
      inn.extras.wide += b.extraRuns;
      bowl.runs += b.extraRuns;
    } else if (b.kind === 'nb') {
      inn.extras.nb += b.extraRuns;
      bat.runs += b.runs;
      bat.balls += 1;
      if (b.runs === 4) bat.fours += 1;
      if (b.runs === 6) bat.sixes += 1;
      bowl.runs += b.extraRuns + b.runs;
    } else if (b.kind === 'bye' || b.kind === 'lb') {
      inn.extras[b.kind] += b.extraRuns;
      bat.balls += 1;
    } else if (b.kind === 'wicket') {
      inn.wickets += 1;
      bat.balls += 1;
      bat.runs += b.runs;
      bowl.runs += b.runs;
      if (b.runs === 0) bowl.dots += 1;
      if (b.how !== 'Run out') bowl.wickets += 1;
      const outName = b.outPlayer || b.striker;
      if (!inn.batters[outName]) {
        inn.batters[outName] = { runs: 0, balls: 0, fours: 0, sixes: 0 };
      }
      inn.batters[outName]!.outHow = b.how;
      inn.batters[outName]!.outBy = b.how === 'Run out' ? undefined : b.bowler;
      inn.fow.push({
        score: inn.runs,
        wickets: inn.wickets,
        batter: outName,
        overs: formatOvers(inn.legalBalls + 1),
      });
    }

    if (b.legal) {
      inn.legalBalls += 1;
      bowl.legalBalls += 1;
      if (b.overNumber > maxOver) {
        maxOver = b.overNumber;
        ballsInLastOver = 1;
      } else if (b.overNumber === maxOver) {
        ballsInLastOver += 1;
      }
    }
  });

  if (ballsInLastOver >= 6) {
    inn.currentOverIndex = maxOver + 1;
    inn.ballsInCurrentOver = 0;
  } else {
    inn.currentOverIndex = maxOver;
    inn.ballsInCurrentOver = ballsInLastOver;
  }

  const nextInnings = [...match.innings] as MatchState['innings'];
  nextInnings[match.currentInningsIndex] = inn;

  return evaluateMatchProgress({
    ...match,
    innings: nextInnings,
  });
}

export function buildMatchDelta(
  prev: MatchState,
  next: MatchState,
  seq: number
): MatchDelta | null {
  if (prev.id !== next.id || prev.currentInningsIndex !== next.currentInningsIndex) {
    return null;
  }
  const prevInn = getCurrentInnings(prev);
  const nextInn = getCurrentInnings(next);
  if (nextInn.balls.length !== prevInn.balls.length + 1) {
    return null;
  }
  const lastBall = nextInn.balls[nextInn.balls.length - 1];
  if (!lastBall) return null;

  const updatedBatters: Record<string, BatterStats> = {};
  [prevInn.striker, prevInn.nonStriker, nextInn.striker, nextInn.nonStriker, lastBall.outPlayer].forEach(
    (name) => {
      if (name && nextInn.batters[name]) {
        updatedBatters[name] = nextInn.batters[name]!;
      }
    }
  );

  const updatedBowlers: Record<string, BowlerStats> = {};
  if (nextInn.bowlers[lastBall.bowler]) {
    updatedBowlers[lastBall.bowler] = nextInn.bowlers[lastBall.bowler]!;
  }

  const newFow =
    nextInn.fow.length > prevInn.fow.length
      ? nextInn.fow[nextInn.fow.length - 1]
      : undefined;

  return {
    seq,
    inningsIndex: next.currentInningsIndex,
    ball: lastBall,
    runs: nextInn.runs,
    wickets: nextInn.wickets,
    legalBalls: nextInn.legalBalls,
    currentOverIndex: getCurrentOverIndex(nextInn),
    ballsInCurrentOver: getBallsInCurrentOver(nextInn),
    extras: nextInn.extras,
    striker: nextInn.striker,
    nonStriker: nextInn.nonStriker,
    bowler: nextInn.bowler,
    isFreeHit: nextInn.isFreeHit,
    updatedBatters,
    updatedBowlers,
    newFow,
    status: next.status,
    resultText: next.resultText,
  };
}

export function applyMatchDelta(current: MatchState, delta: MatchDelta): MatchState | null {
  if (current.currentInningsIndex !== delta.inningsIndex) {
    return null;
  }
  const inn = cloneInnings(getCurrentInnings(current));
  if (inn.balls.some((b) => b.id === delta.ball.id)) {
    return current;
  }

  inn.balls.push(delta.ball);
  inn.runs = delta.runs;
  inn.wickets = delta.wickets;
  inn.legalBalls = delta.legalBalls;
  inn.currentOverIndex = delta.currentOverIndex;
  inn.ballsInCurrentOver = delta.ballsInCurrentOver;
  inn.extras = delta.extras;
  inn.striker = delta.striker;
  inn.nonStriker = delta.nonStriker;
  inn.bowler = delta.bowler;
  inn.isFreeHit = delta.isFreeHit;
  inn.batters = { ...inn.batters, ...delta.updatedBatters };
  inn.bowlers = { ...inn.bowlers, ...delta.updatedBowlers };
  if (delta.newFow) {
    inn.fow.push(delta.newFow);
  }

  const nextInnings = [...current.innings] as MatchState['innings'];
  nextInnings[delta.inningsIndex] = inn;

  return {
    ...current,
    innings: nextInnings,
    status: delta.status,
    resultText: delta.resultText,
    updatedAt: Date.now(),
  };
}
