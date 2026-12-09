import React, { useState } from 'react';
import { ClipboardList, Copy, Flame, ImageDown, Target, Zap } from 'lucide-react';
import { MatchState } from '../../types/cricket';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  formatOvers,
  totalExtras,
} from '../../utils/cricketEngine';
import { Badge, Button, Card } from '../ui';
import { WormChart } from './WormChart';

interface ScorecardViewProps {
  match: MatchState;
  onCopySummary: () => void;
  onSharePoster?: () => void;
}

export const ScorecardView: React.FC<ScorecardViewProps> = ({
  match,
  onCopySummary,
  onSharePoster,
}) => {
  const [selectedInnings, setSelectedInnings] = useState<number>(match.currentInningsIndex);
  const inn = match.innings[selectedInnings] || match.innings[0];

  const batterEntries = Object.entries(inn.batters);
  const bowlerEntries = Object.entries(inn.bowlers);

  return (
    <div>
      {match.innings.length > 1 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          {match.innings.map((item, idx) => (
            <Button
              key={idx}
              variant={selectedInnings === idx ? 'yellow' : 'default'}
              onClick={() => setSelectedInnings(idx)}
              style={{ flex: 1 }}
            >
              {idx === 0 ? '1st' : '2nd'}: {item.battingTeam}
            </Button>
          ))}
        </div>
      )}

      <Card
        variant="mint"
        title={
          <>
            <ClipboardList size={16} /> {inn.battingTeam}
          </>
        }
        action={
          <div className="nb-row-gap">
            {onSharePoster && (
              <Button size="sm" variant="blue" onClick={onSharePoster}>
                <ImageDown size={13} /> Poster
              </Button>
            )}
            <Button size="sm" variant="ink" onClick={onCopySummary}>
              <Copy size={13} /> Share
            </Button>
          </div>
        }
      >
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <strong style={{ fontFamily: 'var(--font-mono)', fontSize: 28 }}>
            {inn.runs}/{inn.wickets}
          </strong>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
            {formatOvers(inn.legalBalls)} ov · CRR {calcRunRate(inn.runs, inn.legalBalls)}
          </span>
        </div>
      </Card>

      <WormChart match={match} />

      <Card
        title={
          <>
            <Zap size={16} /> Batting
          </>
        }
      >
        <div className="nb-table-wrap">
          <table className="nb-table">
            <thead>
              <tr>
                <th>Batter</th>
                <th className="num">R</th>
                <th className="num">B</th>
                <th className="num">4s</th>
                <th className="num">6s</th>
                <th className="num">SR</th>
              </tr>
            </thead>
            <tbody>
              {batterEntries.map(([name, st]) => {
                const isAtCrease = !st.outHow && (name === inn.striker || name === inn.nonStriker);
                return (
                  <tr key={name}>
                    <td>
                      <strong>
                        {name}
                        {name === inn.striker && !st.outHow ? ' ★' : ''}
                      </strong>
                      <span className="dismissal-note">
                        {st.outHow
                          ? `${st.outHow}${st.outBy ? ` b ${st.outBy}` : ''}`
                          : st.retired
                          ? 'retired hurt'
                          : isAtCrease
                          ? 'not out'
                          : 'did not bat'}
                      </span>
                    </td>
                    <td className="num">
                      <strong>{st.runs}</strong>
                    </td>
                    <td className="num">{st.balls}</td>
                    <td className="num">{st.fours}</td>
                    <td className="num">{st.sixes}</td>
                    <td className="num">{calcStrikeRate(st.runs, st.balls)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: '2px solid var(--ink)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13,
          }}
        >
          <span>Extras</span>
          <strong>
            {totalExtras(inn.extras)} (Wd {inn.extras.wide}, Nb {inn.extras.nb}, B {inn.extras.bye}, Lb{' '}
            {inn.extras.lb})
          </strong>
        </div>
      </Card>

      <Card
        title={
          <>
            <Target size={16} /> Bowling
          </>
        }
      >
        <div className="nb-table-wrap">
          <table className="nb-table">
            <thead>
              <tr>
                <th>Bowler</th>
                <th className="num">O</th>
                <th className="num">R</th>
                <th className="num">W</th>
                <th className="num">0s</th>
                <th className="num">ECO</th>
              </tr>
            </thead>
            <tbody>
              {bowlerEntries.map(([name, bw]) => (
                <tr key={name}>
                  <td>
                    <strong>{name}</strong>
                  </td>
                  <td className="num">{formatOvers(bw.legalBalls)}</td>
                  <td className="num">{bw.runs}</td>
                  <td className="num">
                    <strong>{bw.wickets}</strong>
                  </td>
                  <td className="num">{bw.dots}</td>
                  <td className="num">{calcEconomy(bw.runs, bw.legalBalls)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {inn.fow.length > 0 && (
        <Card
          title={
            <>
              <Flame size={16} /> Fall of Wickets
            </>
          }
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {inn.fow.map((f) => (
              <Badge key={f.wickets} variant="coral">
                {f.score}/{f.wickets} ({f.batter}, {f.overs} ov)
              </Badge>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
