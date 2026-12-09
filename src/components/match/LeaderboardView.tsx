import React from 'react';
import { Award, Crown, Flame, Target } from 'lucide-react';
import { MatchState } from '../../types/cricket';
import { aggregateCareerStats } from '../../utils/careerStats';
import { Badge, Card } from '../ui';

interface LeaderboardViewProps {
  history: MatchState[];
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ history }) => {
  const stats = aggregateCareerStats(history);

  if (stats.length === 0) {
    return (
      <Card title="Career Leaderboard">
        <p className="nb-muted-text">
          Play and score at least one match to unlock Orange Cap, Purple Cap, and MVP rankings.
        </p>
      </Card>
    );
  }

  const mvp = stats[0];
  const orangeCap = [...stats].sort((a, b) => b.runs - a.runs)[0];
  const purpleCap = [...stats].sort(
    (a, b) => b.wickets - a.wickets || a.concededRuns - b.concededRuns
  )[0];

  return (
    <div className="nb-stack">
      <div className="players-grid">
        {orangeCap && (
          <Card variant="yellow" title={<><Flame size={15} /> Orange Cap</>}>
            <div className="player-name">{orangeCap.name}</div>
            <div className="player-stats">{orangeCap.runs} runs</div>
            <div className="player-substats">
              {orangeCap.sixes} sixes · {orangeCap.fifties}×50 / {orangeCap.thirties}×30
            </div>
          </Card>
        )}

        {purpleCap && (
          <Card variant="lavender" title={<><Target size={15} /> Purple Cap</>}>
            <div className="player-name">{purpleCap.name}</div>
            <div className="player-stats">{purpleCap.wickets} wkts</div>
            <div className="player-substats">
              ECO {purpleCap.economy} · {purpleCap.matches} matches
            </div>
          </Card>
        )}
      </div>

      {mvp && (
        <Card
          variant="lime"
          title={<><Crown size={16} /> Gully MVP</>}
          action={<Badge variant="ink">{mvp.mvpPoints} PTS</Badge>}
        >
          <div className="nb-row-between">
            <strong style={{ fontSize: 18 }}>{mvp.name}</strong>
            <span className="player-stats">
              {mvp.runs}r · {mvp.wickets}w · {mvp.matches}M
            </span>
          </div>
        </Card>
      )}

      <Card title={<><Award size={16} /> All-Time Squad Stats</>}>
        <div className="nb-table-wrap">
          <table className="nb-table">
            <thead>
              <tr>
                <th>Player</th>
                <th className="num">M</th>
                <th className="num">R</th>
                <th className="num">30/50</th>
                <th className="num">6s</th>
                <th className="num">W</th>
                <th className="num">ECO</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((p) => (
                <tr key={p.name}>
                  <td>
                    <strong>{p.name}</strong>
                  </td>
                  <td className="num">{p.matches}</td>
                  <td className="num">
                    <strong>{p.runs}</strong>
                  </td>
                  <td className="num">
                    {p.thirties}/{p.fifties}
                  </td>
                  <td className="num">{p.sixes}</td>
                  <td className="num">
                    <strong>{p.wickets}</strong>
                  </td>
                  <td className="num">{p.bowledBalls > 0 ? p.economy : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
