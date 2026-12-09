import React from 'react';
import { ArrowLeftRight, Edit3, Handshake, RefreshCw, Target, Users } from 'lucide-react';
import { InningsState } from '../../types/cricket';
import {
  calcCurrentPartnership,
  calcEconomy,
  calcStrikeRate,
  formatOvers,
} from '../../utils/cricketEngine';
import { Button, Card } from '../ui';

interface PlayersPanelProps {
  innings: InningsState;
  disabled: boolean;
  readOnly?: boolean;
  onSwapStrike: () => void;
  onEditBatters: () => void;
  onChangeBowler: () => void;
}

export const PlayersPanel: React.FC<PlayersPanelProps> = ({
  innings,
  disabled,
  readOnly = false,
  onSwapStrike,
  onEditBatters,
  onChangeBowler,
}) => {
  const strikerStats = innings.batters[innings.striker] || {
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
  };
  const nonStrikerStats = innings.nonStriker
    ? innings.batters[innings.nonStriker] || { runs: 0, balls: 0, fours: 0, sixes: 0 }
    : null;
  const bowlerStats = innings.bowlers[innings.bowler] || {
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    dots: 0,
  };
  const partnership = calcCurrentPartnership(innings);

  return (
    <>
      <Card
        title={
          <>
            <Users size={16} /> Batters
          </>
        }
        action={
          readOnly ? undefined : (
            <div style={{ display: 'flex', gap: 6 }}>
              <Button
                size="sm"
                onClick={onSwapStrike}
                disabled={disabled || !innings.nonStriker}
                title="Swap Strike"
              >
                <ArrowLeftRight size={13} /> Swap
              </Button>
              <Button size="sm" variant="yellow" onClick={onEditBatters} disabled={disabled}>
                <Edit3 size={13} /> Edit
              </Button>
            </div>
          )
        }
      >
        <div className="players-grid">
          <div className="player-box is-striker">
            <div className="player-role">
              <span>Striker</span>
            </div>
            <div className="player-name">{innings.striker}</div>
            <div className="player-stats">
              {strikerStats.runs} ({strikerStats.balls})
            </div>
            <div className="player-substats">
              4s: {strikerStats.fours} · 6s: {strikerStats.sixes} · SR{' '}
              {calcStrikeRate(strikerStats.runs, strikerStats.balls)}
            </div>
          </div>

          <div className="player-box">
            <div className="player-role">
              <span>Non-Striker</span>
            </div>
            {innings.nonStriker && nonStrikerStats ? (
              <>
                <div className="player-name">{innings.nonStriker}</div>
                <div className="player-stats">
                  {nonStrikerStats.runs} ({nonStrikerStats.balls})
                </div>
                <div className="player-substats">
                  4s: {nonStrikerStats.fours} · 6s: {nonStrikerStats.sixes} · SR{' '}
                  {calcStrikeRate(nonStrikerStats.runs, nonStrikerStats.balls)}
                </div>
              </>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10 }}>
                Last Man Batting (Solo)
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            marginTop: 9,
            padding: '6px 10px',
            border: '2px solid var(--shadow-color)',
            borderRadius: 7,
            background: 'var(--bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 800 }}>
            <Handshake size={14} /> Partnership
          </span>
          <strong style={{ fontFamily: 'var(--font-mono)' }}>
            {partnership.runs} ({partnership.balls} balls)
          </strong>
        </div>
      </Card>

      <Card
        variant="blue"
        title={
          <>
            <Target size={16} /> Bowler
          </>
        }
        action={
          readOnly ? undefined : (
            <Button size="sm" variant="yellow" onClick={onChangeBowler} disabled={disabled}>
              <RefreshCw size={13} /> Change
            </Button>
          )
        }
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <strong style={{ fontSize: 19 }}>{innings.bowler}</strong>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
            {formatOvers(bowlerStats.legalBalls)} ov · {bowlerStats.runs}r · {bowlerStats.wickets}w ·
            ECO {calcEconomy(bowlerStats.runs, bowlerStats.legalBalls)}
          </span>
        </div>
      </Card>
    </>
  );
};
