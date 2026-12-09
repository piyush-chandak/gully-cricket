import { MatchState } from '../types/cricket';
import {
  PointsRow,
  TournamentFixture,
  TournamentMode,
  TournamentState,
} from '../types/tournament';
import { formatInningsOvers, getCurrentOverIndex, getBallsInCurrentOver } from './cricketEngine';

const TOURNAMENTS_KEY = 'gully_cricket_tournaments_v1';

export function loadTournaments(): TournamentState[] {
  try {
    const raw = localStorage.getItem(TOURNAMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TournamentState[]) : [];
  } catch {
    return [];
  }
}

export function saveTournaments(list: TournamentState[]): void {
  try {
    localStorage.setItem(TOURNAMENTS_KEY, JSON.stringify(list.slice(0, 15)));
  } catch {
    // Ignore quota errors
  }
}

export function createTournament(
  name: string,
  mode: TournamentMode,
  rawTeams: string[],
  oversLimit: number
): TournamentState {
  const teams = rawTeams.map((t) => t.trim()).filter(Boolean);
  const id = `tour_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const fixtures: TournamentFixture[] = [];

  if (mode === 'series' && teams.length >= 2) {
    const [t1, t2] = [teams[0]!, teams[1]!];
    for (let i = 1; i <= 3; i++) {
      fixtures.push({
        id: `${id}_m${i}`,
        label: `Match ${i}`,
        teamA: i % 2 === 1 ? t1 : t2,
        teamB: i % 2 === 1 ? t2 : t1,
      });
    }
  } else {
    let matchNum = 1;
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        fixtures.push({
          id: `${id}_m${matchNum}`,
          label: `Match ${matchNum}`,
          teamA: teams[i]!,
          teamB: teams[j]!,
        });
        matchNum++;
      }
    }
  }

  return {
    id,
    name: name.trim() || (mode === 'series' ? 'Best of 3 Series' : 'Gully Cup'),
    mode,
    oversLimit: Math.max(1, oversLimit),
    teams,
    fixtures,
    createdAt: Date.now(),
  };
}

export function findMatchForFixture(
  fixture: TournamentFixture,
  tournamentId: string,
  history: MatchState[]
): MatchState | undefined {
  return history.find(
    (m) =>
      m.id === fixture.matchId ||
      (m.config.tournamentId === tournamentId && m.config.fixtureId === fixture.id)
  );
}

export function computePointsTable(
  tournament: TournamentState,
  history: MatchState[]
): PointsRow[] {
  const stats = new Map<
    string,
    {
      played: number;
      won: number;
      lost: number;
      tied: number;
      pts: number;
      runsFor: number;
      oversFor: number;
      runsAgainst: number;
      oversAgainst: number;
    }
  >();

  tournament.teams.forEach((team) => {
    stats.set(team, {
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      pts: 0,
      runsFor: 0,
      oversFor: 0,
      runsAgainst: 0,
      oversAgainst: 0,
    });
  });

  tournament.fixtures.forEach((fix) => {
    const match = findMatchForFixture(fix, tournament.id, history);
    if (!match || match.status !== 'completed' || match.innings.length < 2) return;

    const inn1 = match.innings[0];
    const inn2 = match.innings[1];
    if (!inn2) return;

    const t1 = stats.get(inn1.battingTeam);
    const t2 = stats.get(inn2.battingTeam);
    if (!t1 || !t2) return;

    const ov1 = getCurrentOverIndex(inn1) + getBallsInCurrentOver(inn1) / 6 || 0.1;
    const ov2 = getCurrentOverIndex(inn2) + getBallsInCurrentOver(inn2) / 6 || 0.1;

    t1.played += 1;
    t2.played += 1;
    t1.runsFor += inn1.runs;
    t1.oversFor += ov1;
    t1.runsAgainst += inn2.runs;
    t1.oversAgainst += ov2;

    t2.runsFor += inn2.runs;
    t2.oversFor += ov2;
    t2.runsAgainst += inn1.runs;
    t2.oversAgainst += ov1;

    if (inn1.runs > inn2.runs) {
      t1.won += 1;
      t1.pts += 2;
      t2.lost += 1;
    } else if (inn2.runs > inn1.runs) {
      t2.won += 1;
      t2.pts += 2;
      t1.lost += 1;
    } else {
      t1.tied += 1;
      t2.tied += 1;
      t1.pts += 1;
      t2.pts += 1;
    }
  });

  return Array.from(stats.entries())
    .map(([team, s]) => {
      const rateFor = s.oversFor > 0 ? s.runsFor / s.oversFor : 0;
      const rateAgainst = s.oversAgainst > 0 ? s.runsAgainst / s.oversAgainst : 0;
      const nrrNum = s.played > 0 ? rateFor - rateAgainst : 0;
      const nrrStr = `${nrrNum >= 0 ? '+' : ''}${nrrNum.toFixed(2)}`;
      return {
        team,
        played: s.played,
        won: s.won,
        lost: s.lost,
        tied: s.tied,
        pts: s.pts,
        nrr: nrrStr,
        nrrNum,
      };
    })
    .sort((a, b) => b.pts - a.pts || b.nrrNum - a.nrrNum || b.won - a.won);
}

export function formatFixtureScore(match: MatchState): string {
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];
  const s1 = `${inn1.battingTeam} ${inn1.runs}/${inn1.wickets} (${formatInningsOvers(inn1)})`;
  if (!inn2) return s1;
  const s2 = `${inn2.battingTeam} ${inn2.runs}/${inn2.wickets} (${formatInningsOvers(inn2)})`;
  return `${s1} vs ${s2}`;
}
