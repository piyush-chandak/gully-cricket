import React from 'react';
import { Award, Copy, Flag, ImageDown, Play, Trophy, Zap } from 'lucide-react';
import { MatchState } from '../../types/cricket';
import {
  calcRunRate,
  formatInningsOvers,
  getBallsInCurrentOver,
  getCurrentInnings,
  getCurrentOverIndex,
  totalExtras,
} from '../../utils/cricketEngine';
import { getPlayerOfMatch } from '../../utils/playerOfMatch';
import { Badge, Button, Card } from '../ui';
import { BallChip } from './BallChip';

interface HeroScoreboardProps {
  match: MatchState;
  isViewer?: boolean;
  onStartSecondInnings: () => void;
  onStartSuperOver?: () => void;
  onNewMatch: () => void;
  onCopySummary: () => void;
  onSharePoster?: () => void;
}

export const HeroScoreboard: React.FC<HeroScoreboardProps> = ({
  match,
  isViewer = false,
  onStartSecondInnings,
  onStartSuperOver,
  onNewMatch,
  onCopySummary,
  onSharePoster,
}) => {
  const inn = getCurrentInnings(match);
  const currentOverIndex = getCurrentOverIndex(inn);
  const ballsInOver = getBallsInCurrentOver(inn);
  // Show balls from current over (or last over if just finished and no balls in new over yet)
  let overBalls = inn.balls.filter((b) => b.overNumber === currentOverIndex);
  if (overBalls.length === 0 && inn.balls.length > 0 && ballsInOver === 0) {
    overBalls = inn.balls.filter((b) => b.overNumber === currentOverIndex - 1);
  }

  const target = match.currentInningsIndex === 1 ? match.innings[0].runs + 1 : null;
  const runsNeeded = target !== null ? Math.max(0, target - inn.runs) : null;
  const ballsLeft =
    match.config.oversLimit !== null
      ? Math.max(0, (match.config.oversLimit - currentOverIndex) * 6 - ballsInOver)
      : null;
  const rrr =
    runsNeeded !== null && ballsLeft !== null && ballsLeft > 0
      ? ((runsNeeded / ballsLeft) * 6).toFixed(2)
      : null;

  const potm = match.status === 'completed' ? getPlayerOfMatch(match) : null;

  return (
    <Card variant="lime">
      <div className="nb-muted-text" style={{ marginBottom: 6, color: '#121212', fontWeight: 800 }}>
        {inn.battingTeam} vs {inn.bowlingTeam}
      </div>
      <div className="hero-top">
        <div className="nb-row-gap">
          <Badge variant="ink">
            {match.currentInningsIndex === 0 ? '1ST INNINGS' : '2ND INNINGS'}
          </Badge>
          <Badge variant="mint">{inn.battingTeam} - BATTING</Badge>
        </div>
      </div>
      <div className="hero-score-row">
        <div className="hero-score">
          {inn.runs}/{inn.wickets}
        </div>
        <div className="hero-overs">
          {formatInningsOvers(inn)}
          {match.config.oversLimit ? ` / ${match.config.oversLimit}` : ''} ov
        </div>
      </div>

      <div className="hero-meta">
        <Badge>CRR {calcRunRate(inn.runs, inn.legalBalls)}</Badge>
        <Badge>EXTRAS {totalExtras(inn.extras)}</Badge>
        {target !== null && <Badge variant="mint">TARGET {target}</Badge>}
        {match.config.doubleLastOver &&
          match.config.oversLimit !== null &&
          currentOverIndex === match.config.oversLimit - 1 && (
            <Badge variant="pink">2X LAST OVER</Badge>
          )}
      </div>

      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 10, letterSpacing: 1, marginBottom: 6, textTransform: 'uppercase' }}>
          This Over
        </div>
        <div className="ball-strip">
          {overBalls.length === 0 ? (
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>No balls bowled yet</span>
          ) : (
            overBalls.map((b) => <BallChip key={b.id} ball={b} />)
          )}
        </div>
      </div>

      {match.status === 'live' && inn.isFreeHit && (
        <div className="free-hit-banner">FREE HIT — ONLY RUN-OUT ALLOWED</div>
      )}

      {match.status === 'live' && target !== null && runsNeeded !== null && (
        <div className="chase-banner">
          <div>
            <div>
              Need <strong>{runsNeeded}</strong> run{runsNeeded === 1 ? '' : 's'}
              {ballsLeft !== null ? ` in ${ballsLeft} ball${ballsLeft === 1 ? '' : 's'}` : ''}
            </div>
          </div>
          {rrr && <Badge variant="yellow">RRR {rrr}</Badge>}
        </div>
      )}

      {!isViewer && match.status === 'innings_break' && (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            border: '2px solid var(--ink)',
            borderRadius: 8,
            background: 'var(--mint)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flag size={16} /> 1st Innings Complete! Target for {inn.bowlingTeam}: {inn.runs + 1}
          </div>
          <Button variant="ink" block onClick={onStartSecondInnings}>
            <Play size={16} /> Start 2nd Innings Chase
          </Button>
        </div>
      )}

      {match.status === 'completed' && (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            border: '2px solid var(--ink)',
            borderRadius: 8,
            background: 'var(--yellow)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 800 }}>
            <Trophy size={20} />
            <span>{match.resultText}</span>
          </div>
          {potm && (
            <div style={{ marginTop: 8 }}>
              <Badge variant="pink">
                <Award size={12} /> POTM: {potm.name} ({potm.summary})
              </Badge>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <Button size="sm" variant="ink" onClick={onCopySummary} style={{ flex: 1 }}>
              <Copy size={14} /> Summary
            </Button>
            {onSharePoster && (
              <Button size="sm" variant="blue" onClick={onSharePoster} style={{ flex: 1 }}>
                <ImageDown size={14} /> Poster
              </Button>
            )}
            {!isViewer && match.resultText === 'Match Tied!' && onStartSuperOver && (
              <Button size="sm" variant="pink" onClick={onStartSuperOver} style={{ flex: 1 }}>
                <Zap size={14} /> Super Over
              </Button>
            )}
            {!isViewer && (
              <Button size="sm" variant="lime" onClick={onNewMatch} style={{ flex: 1 }}>
                New Match
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
};
