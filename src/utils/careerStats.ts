import { MatchState } from '../types/cricket';
import { calcEconomy, calcMvpPoints } from './cricketEngine';

export interface PlayerCareerStats {
  name: string;
  matches: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  thirties: number;
  fifties: number;
  wickets: number;
  bowledBalls: number;
  concededRuns: number;
  economy: string;
  mvpPoints: number;
}

export function aggregateCareerStats(history: MatchState[]): PlayerCareerStats[] {
  const map = new Map<string, Omit<PlayerCareerStats, 'economy' | 'mvpPoints'>>();

  const ensure = (name: string) => {
    const key = name.trim();
    if (!map.has(key)) {
      map.set(key, {
        name: key,
        matches: 0,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        thirties: 0,
        fifties: 0,
        wickets: 0,
        bowledBalls: 0,
        concededRuns: 0,
      });
    }
    return map.get(key)!;
  };

  history.forEach((match) => {
    const seenInMatch = new Set<string>();

    match.innings.forEach((inn) => {
      Object.entries(inn.batters).forEach(([name, b]) => {
        if (b.balls === 0 && b.runs === 0 && !b.outHow && !b.retired) return;
        const st = ensure(name);
        if (!seenInMatch.has(name)) {
          st.matches += 1;
          seenInMatch.add(name);
        }
        st.runs += b.runs;
        st.balls += b.balls;
        st.fours += b.fours;
        st.sixes += b.sixes;
        if (b.runs >= 50) st.fifties += 1;
        else if (b.runs >= 30) st.thirties += 1;
      });

      Object.entries(inn.bowlers).forEach(([name, bw]) => {
        if (bw.legalBalls === 0 && bw.runs === 0 && bw.wickets === 0) return;
        const st = ensure(name);
        if (!seenInMatch.has(name)) {
          st.matches += 1;
          seenInMatch.add(name);
        }
        st.wickets += bw.wickets;
        st.bowledBalls += bw.legalBalls;
        st.concededRuns += bw.runs;
      });
    });
  });

  return Array.from(map.values())
    .map((st) => ({
      ...st,
      economy: calcEconomy(st.concededRuns, st.bowledBalls),
      mvpPoints: calcMvpPoints({
        runs: st.runs,
        fours: st.fours,
        sixes: st.sixes,
        wickets: st.wickets,
        bowledBalls: st.bowledBalls,
        concededRuns: st.concededRuns,
      }),
    }))
    .sort((a, b) => b.mvpPoints - a.mvpPoints || b.runs - a.runs);
}
