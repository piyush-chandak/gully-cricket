import { MatchState } from '../types/cricket';
import { calcMvpPoints, formatOvers } from './cricketEngine';

export interface PlayerOfMatch {
  name: string;
  points: number;
  summary: string;
}

export function getPlayerOfMatch(match: MatchState): PlayerOfMatch | null {
  const map = new Map<
    string,
    { runs: number; balls: number; fours: number; sixes: number; wickets: number; conceded: number; bowledBalls: number }
  >();

  const ensure = (name: string) => {
    if (!map.has(name)) {
      map.set(name, {
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        wickets: 0,
        conceded: 0,
        bowledBalls: 0,
      });
    }
    return map.get(name)!;
  };

  match.innings.forEach((inn) => {
    Object.entries(inn.batters).forEach(([name, b]) => {
      if (b.balls === 0 && b.runs === 0 && !b.outHow) return;
      const st = ensure(name);
      st.runs += b.runs;
      st.balls += b.balls;
      st.fours += b.fours;
      st.sixes += b.sixes;
    });

    Object.entries(inn.bowlers).forEach(([name, bw]) => {
      if (bw.legalBalls === 0 && bw.runs === 0 && bw.wickets === 0) return;
      const st = ensure(name);
      st.wickets += bw.wickets;
      st.conceded += bw.runs;
      st.bowledBalls += bw.legalBalls;
    });
  });

  if (map.size === 0) return null;

  let best: PlayerOfMatch | null = null;
  map.forEach((st, name) => {
    const pts = calcMvpPoints({
      runs: st.runs,
      fours: st.fours,
      sixes: st.sixes,
      wickets: st.wickets,
      bowledBalls: st.bowledBalls,
      concededRuns: st.conceded,
    });

    const parts: string[] = [];
    if (st.balls > 0 || st.runs > 0) parts.push(`${st.runs}(${st.balls})`);
    if (st.bowledBalls > 0 || st.wickets > 0) {
      parts.push(`${st.wickets}/${st.conceded} (${formatOvers(st.bowledBalls)})`);
    }

    if (!best || pts > best.points) {
      best = { name, points: pts, summary: parts.join(' & ') };
    }
  });

  return best;
}
