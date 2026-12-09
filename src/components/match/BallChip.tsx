import React from 'react';
import { BallEvent } from '../../types/cricket';
import { formatBallLabel } from '../../utils/cricketEngine';

function getBallChipClass(ball: BallEvent): string {
  if (ball.kind === 'wicket') return 'ball-chip--wicket';
  if (ball.kind === 'wide' || ball.kind === 'nb') return 'ball-chip--extra';
  if (ball.kind === 'run' && ball.runs === 4) return 'ball-chip--four';
  if (ball.kind === 'run' && ball.runs === 6) return 'ball-chip--six';
  if (ball.kind === 'run' && ball.runs === 0) return 'ball-chip--dot';
  return '';
}

interface BallChipProps {
  ball: BallEvent;
  onClick?: (ball: BallEvent) => void;
}

export const BallChip: React.FC<BallChipProps> = ({ ball, onClick }) => {
  const cls = `ball-chip ${getBallChipClass(ball)}`.trim();
  const label = formatBallLabel(ball);

  if (onClick) {
    return (
      <button
        type="button"
        className={cls}
        style={{ cursor: 'pointer' }}
        onClick={() => onClick(ball)}
        title="Tap to edit this ball"
      >
        {label}
      </button>
    );
  }

  return <span className={cls}>{label}</span>;
};
