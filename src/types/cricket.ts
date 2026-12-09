export type DismissalType =
  | 'Bowled'
  | 'Caught'
  | '1-Tip 1-Hand'
  | 'Run out'
  | 'LBW'
  | 'Stumped'
  | 'Hit wicket';

export type BallKind = 'run' | 'wicket' | 'wide' | 'nb' | 'bye' | 'lb';

export type CelebrationType = 'four' | 'six' | 'wicket' | 'win' | 'tie' | 'super_over';

export interface BatterStats {
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  retired?: boolean;
  outHow?: DismissalType;
  outBy?: string;
}

export interface BowlerStats {
  runs: number;
  wickets: number;
  legalBalls: number;
  currentOverIndex?: number;
  ballsInCurrentOver?: number;
  dots: number;
}

export interface BallEvent {
  id: string;
  kind: BallKind;
  runs: number; // bat runs
  extraRuns: number; // wide / nb / bye / lb runs
  legal: boolean;
  striker: string;
  bowler: string;
  how?: DismissalType;
  outPlayer?: string;
  overNumber: number; // 0-indexed over
  wasFreeHit?: boolean;
}

export interface FallOfWicket {
  score: number;
  wickets: number;
  batter: string;
  overs: string;
}

export interface InningsState {
  battingTeam: string;
  bowlingTeam: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  currentOverIndex?: number;
  ballsInCurrentOver?: number;
  extras: {
    wide: number;
    nb: number;
    bye: number;
    lb: number;
  };
  striker: string;
  nonStriker: string | null;
  bowler: string;
  isFreeHit: boolean;
  batters: Record<string, BatterStats>;
  bowlers: Record<string, BowlerStats>;
  balls: BallEvent[];
  fow: FallOfWicket[];
}

export interface TossInfo {
  winner: string;
  decision: 'bat' | 'bowl';
}

export interface MatchConfig {
  teamA: string;
  teamB: string;
  teamAMembers: string[];
  teamBMembers: string[];
  oversLimit: number | null; // null = unlimited
  wicketsLimit: number;
  wideRuns: number;
  noBallRuns: number;
  freeHitOnNoBall: boolean;
  lastManBatting: boolean;
  oneTipOneHand?: boolean;
  doubleLastOver?: boolean;
  wallBonusRuns?: number;
  isSuperOver?: boolean;
  tournamentId?: string;
  fixtureId?: string;
  toss?: TossInfo;
}

export type MatchStatus = 'live' | 'innings_break' | 'completed';

export interface MatchState {
  id: string;
  createdAt: number;
  updatedAt: number;
  config: MatchConfig;
  currentInningsIndex: 0 | 1;
  innings: [InningsState] | [InningsState, InningsState];
  status: MatchStatus;
  resultText: string | null;
}

export interface MatchDelta {
  seq: number;
  inningsIndex: 0 | 1;
  ball: BallEvent;
  runs: number;
  wickets: number;
  legalBalls: number;
  currentOverIndex: number;
  ballsInCurrentOver: number;
  extras: InningsState['extras'];
  striker: string;
  nonStriker: string | null;
  bowler: string;
  isFreeHit: boolean;
  updatedBatters: Record<string, BatterStats>;
  updatedBowlers: Record<string, BowlerStats>;
  newFow?: FallOfWicket;
  status: MatchStatus;
  resultText: string | null;
}
