import React from 'react';
import { Flag, RefreshCw, Undo2, Zap } from 'lucide-react';
import { Button, Card } from '../ui';

interface ScoringPadProps {
  disabled: boolean;
  canUndo: boolean;
  isFirstInnings: boolean;
  wideRuns: number;
  noBallRuns: number;
  wallBonusRuns?: number;
  onScoreRun: (runs: number) => void;
  onQuickWide: () => void;
  onQuickNoBall: () => void;
  onOpenWicket: () => void;
  onOpenExtra: () => void;
  onUndo: () => void;
  onNextBowler: () => void;
  onEndInnings: () => void;
}

export const ScoringPad: React.FC<ScoringPadProps> = ({
  disabled,
  canUndo,
  isFirstInnings,
  wideRuns,
  noBallRuns,
  wallBonusRuns = 0,
  onScoreRun,
  onQuickWide,
  onQuickNoBall,
  onOpenWicket,
  onOpenExtra,
  onUndo,
  onNextBowler,
  onEndInnings,
}) => {
  return (
    <Card
      title={
        <>
          <Zap size={16} /> Tap To Score
        </>
      }
      action={<span style={{ fontSize: 11, color: 'var(--muted)' }}>1 tap = 1 ball</span>}
    >
      <div className="run-grid">
        <button type="button" className="run-btn" disabled={disabled} onClick={() => onScoreRun(0)}>
          0<small>DOT</small>
        </button>
        <button type="button" className="run-btn" disabled={disabled} onClick={() => onScoreRun(1)}>
          1<small>RUN</small>
        </button>
        <button type="button" className="run-btn" disabled={disabled} onClick={() => onScoreRun(2)}>
          2<small>RUNS</small>
        </button>
        <button type="button" className="run-btn" disabled={disabled} onClick={() => onScoreRun(3)}>
          3<small>RUNS</small>
        </button>
        <button
          type="button"
          className="run-btn run-btn--four"
          disabled={disabled}
          onClick={() => onScoreRun(4)}
        >
          4<small>FOUR</small>
        </button>
        <button
          type="button"
          className="run-btn run-btn--six"
          disabled={disabled}
          onClick={() => onScoreRun(6)}
        >
          6<small>SIX</small>
        </button>
        <button
          type="button"
          className="run-btn run-btn--wicket run-btn--span2"
          disabled={disabled}
          onClick={onOpenWicket}
        >
          W<small>WICKET</small>
        </button>
      </div>

      {/* Dedicated Extras Row on New Line */}
      <div className="extra-row">
        <button
          type="button"
          className="run-btn run-btn--extra run-btn--compact"
          disabled={disabled}
          onClick={onQuickWide}
        >
          Wd<small>WIDE +{wideRuns}</small>
        </button>
        <button
          type="button"
          className="run-btn run-btn--pink run-btn--compact"
          disabled={disabled}
          onClick={onQuickNoBall}
        >
          Nb<small>NO BALL +{noBallRuns}</small>
        </button>
        <button
          type="button"
          className="run-btn run-btn--yellow run-btn--compact"
          disabled={disabled}
          onClick={onOpenExtra}
        >
          +<small>EXTRA</small>
        </button>
      </div>

      <div className="pad-actions">
        <Button onClick={onUndo} disabled={!canUndo}>
          <Undo2 size={15} /> Undo
        </Button>
        <Button variant="lime" onClick={onNextBowler} disabled={disabled}>
          <RefreshCw size={15} /> Next Bowler
        </Button>
      </div>

      {wallBonusRuns > 0 && !disabled && (
        <div style={{ marginTop: 9 }}>
          <Button size="sm" variant="blue" block onClick={() => onScoreRun(wallBonusRuns)}>
            Wall / Zone Bonus (+{wallBonusRuns})
          </Button>
        </div>
      )}

      {isFirstInnings && !disabled && (
        <div style={{ marginTop: 9 }}>
          <Button size="sm" variant="yellow" block onClick={onEndInnings}>
            <Flag size={13} /> Declare / End 1st Innings
          </Button>
        </div>
      )}
    </Card>
  );
};
