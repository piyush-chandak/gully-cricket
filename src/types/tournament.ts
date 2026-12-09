export type TournamentMode = 'series' | 'tournament';

export interface TournamentFixture {
  id: string;
  label: string;
  teamA: string;
  teamB: string;
  matchId?: string;
}

export interface TournamentState {
  id: string;
  name: string;
  mode: TournamentMode;
  oversLimit: number;
  teams: string[];
  fixtures: TournamentFixture[];
  createdAt: number;
}

export interface PointsRow {
  team: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  pts: number;
  nrr: string;
  nrrNum: number;
}
