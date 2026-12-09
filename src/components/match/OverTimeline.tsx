import React, { useState } from 'react';
import { Edit3, History } from 'lucide-react';
import { BallEvent, BallKind, InningsState } from '../../types/cricket';
import { formatBallLabel } from '../../utils/cricketEngine';
import { Badge, Button, Card, Modal } from '../ui';
import { BallChip } from './BallChip';

interface OverTimelineProps {
  innings: InningsState;
  editable?: boolean;
  onEditBall?: (
    ballId: string,
    updated: { kind: Exclude<BallKind, 'wicket'>; runs: number; extraRuns: number }
  ) => void;
}

export const OverTimeline: React.FC<OverTimelineProps> = ({
  innings,
  editable = false,
  onEditBall,
}) => {
  const [editingBall, setEditingBall] = useState<BallEvent | null>(null);

  if (innings.balls.length === 0) {
    return (
      <Card
        title={
          <>
            <History size={16} /> Over-By-Over
          </>
        }
      >
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          No balls bowled yet. Tap a run button above to start!
        </div>
      </Card>
    );
  }

  const oversMap = new Map<number, BallEvent[]>();
  innings.balls.forEach((b) => {
    const arr = oversMap.get(b.overNumber) || [];
    arr.push(b);
    oversMap.set(b.overNumber, arr);
  });

  const overs = Array.from(oversMap.entries()).sort((a, b) => b[0] - a[0]);

  const applyQuickEdit = (
    kind: Exclude<BallKind, 'wicket'>,
    runs: number,
    extraRuns: number
  ) => {
    if (!editingBall || !onEditBall) return;
    onEditBall(editingBall.id, { kind, runs, extraRuns });
    setEditingBall(null);
  };

  return (
    <>
      <Card
        title={
          <>
            <History size={16} /> Over-By-Over
          </>
        }
        action={
          editable ? (
            <span style={{ fontSize: 10, color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Edit3 size={11} /> Tap ball to edit
            </span>
          ) : undefined
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {overs.map(([overIdx, balls]) => {
            const overRuns = balls.reduce((sum, b) => sum + b.runs + b.extraRuns, 0);
            const bowlerName = balls[0]?.bowler || '';
            return (
              <div
                key={overIdx}
                style={{
                  borderBottom: '1.5px dashed rgba(18,18,18,0.2)',
                  paddingBottom: 9,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Badge variant="yellow">OV {overIdx + 1}</Badge>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>{bowlerName}</span>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 800 }}>
                    {overRuns} run{overRuns === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="ball-strip">
                  {balls.map((b) => (
                    <BallChip
                      key={b.id}
                      ball={b}
                      onClick={editable && onEditBall ? (ball) => setEditingBall(ball) : undefined}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Modal
        open={Boolean(editingBall)}
        title="Quick Ball Editor"
        onClose={() => setEditingBall(null)}
        footer={<Button onClick={() => setEditingBall(null)}>Cancel</Button>}
      >
        {editingBall && (
          <div>
            <p style={{ fontSize: 13, marginTop: 0, color: 'var(--muted)' }}>
              Replace <strong>{formatBallLabel(editingBall)}</strong> (Over{' '}
              {editingBall.overNumber + 1} · {editingBall.striker}):
            </p>
            <div className="run-grid" style={{ marginBottom: 10 }}>
              {[0, 1, 2, 3, 4, 6].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`run-btn ${
                    r === 4 ? 'run-btn--four' : r === 6 ? 'run-btn--six' : ''
                  }`}
                  style={{ height: 52, fontSize: 19 }}
                  onClick={() => applyQuickEdit('run', r, 0)}
                >
                  {r}
                </button>
              ))}
              <button
                type="button"
                className="run-btn run-btn--extra"
                style={{ height: 52, fontSize: 16 }}
                onClick={() => applyQuickEdit('wide', 0, 1)}
              >
                Wd
              </button>
              <button
                type="button"
                className="run-btn run-btn--pink"
                style={{ height: 52, fontSize: 16 }}
                onClick={() => applyQuickEdit('nb', 0, 1)}
              >
                Nb
              </button>
            </div>
            <div className="preset-row" style={{ marginBottom: 0 }}>
              <Button variant="blue" onClick={() => applyQuickEdit('bye', 0, 1)}>
                Bye (+1)
              </Button>
              <Button variant="yellow" onClick={() => applyQuickEdit('lb', 0, 1)}>
                Leg Bye (+1)
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
