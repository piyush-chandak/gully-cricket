import React from 'react';
import { TrendingUp } from 'lucide-react';
import { InningsState, MatchState } from '../../types/cricket';
import { Card } from '../ui';

interface WormChartProps {
  match: MatchState;
}

interface OverPoint {
  over: number;
  runs: number;
  wickets: number;
}

function getCumulativeOvers(inn: InningsState): OverPoint[] {
  const overMap = new Map<number, { runs: number; wickets: number }>();
  inn.balls.forEach((b) => {
    const prev = overMap.get(b.overNumber) || { runs: 0, wickets: 0 };
    prev.runs += b.runs + b.extraRuns;
    if (b.kind === 'wicket') prev.wickets += 1;
    overMap.set(b.overNumber, prev);
  });

  const maxOver = overMap.size > 0 ? Math.max(...Array.from(overMap.keys())) : -1;
  const points: OverPoint[] = [{ over: 0, runs: 0, wickets: 0 }];
  let cumulative = 0;

  for (let i = 0; i <= maxOver; i++) {
    const data = overMap.get(i) || { runs: 0, wickets: 0 };
    cumulative += data.runs;
    points.push({ over: i + 1, runs: cumulative, wickets: data.wickets });
  }
  return points;
}

export const WormChart: React.FC<WormChartProps> = ({ match }) => {
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];
  const pts1 = getCumulativeOvers(inn1);
  const pts2 = inn2 ? getCumulativeOvers(inn2) : [];

  if (pts1.length <= 1 && pts2.length <= 1) return null;

  const maxOver = Math.max(
    pts1[pts1.length - 1]?.over ?? 1,
    pts2[pts2.length - 1]?.over ?? 1,
    1
  );
  const maxRuns = Math.max(
    pts1[pts1.length - 1]?.runs ?? 10,
    pts2[pts2.length - 1]?.runs ?? 10,
    10
  );

  const W = 320;
  const H = 140;
  const padL = 28;
  const padR = 12;
  const padT = 12;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (over: number) => padL + (over / maxOver) * plotW;
  const toY = (runs: number) => padT + plotH - (runs / maxRuns) * plotH;

  const toPolyline = (pts: OverPoint[]) =>
    pts.map((p) => `${toX(p.over).toFixed(1)},${toY(p.runs).toFixed(1)}`).join(' ');

  return (
    <Card
      title={
        <>
          <TrendingUp size={16} /> Run Worm
        </>
      }
    >
      <div style={{ display: 'flex', gap: 12, marginBottom: 8, fontSize: 12, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span
            style={{
              width: 12,
              height: 12,
              background: '#2563eb',
              border: '2px solid var(--shadow-color)',
              display: 'inline-block',
            }}
          />
          {inn1.battingTeam}
        </span>
        {inn2 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                width: 12,
                height: 12,
                background: '#e11d48',
                border: '2px solid var(--shadow-color)',
                display: 'inline-block',
              }}
            />
            {inn2.battingTeam}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          background: 'var(--bg)',
          border: '2px solid var(--shadow-color)',
          borderRadius: 8,
        }}
      >
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + plotH * (1 - ratio);
          const label = Math.round(maxRuns * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.18}
                strokeDasharray="3 3"
              />
              <text
                x={padL - 5}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fontWeight="800"
                fill="currentColor"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Innings 1 Line */}
        <polyline
          fill="none"
          stroke="#2563eb"
          strokeWidth="3"
          strokeLinejoin="round"
          points={toPolyline(pts1)}
        />
        {pts1.map((p) =>
          p.wickets > 0 ? (
            <circle
              key={`i1-${p.over}`}
              cx={toX(p.over)}
              cy={toY(p.runs)}
              r="4"
              fill="#ff6b5b"
              stroke="#121212"
              strokeWidth="1.5"
            />
          ) : null
        )}

        {/* Innings 2 Line */}
        {pts2.length > 0 && (
          <>
            <polyline
              fill="none"
              stroke="#e11d48"
              strokeWidth="3"
              strokeLinejoin="round"
              points={toPolyline(pts2)}
            />
            {pts2.map((p) =>
              p.wickets > 0 ? (
                <circle
                  key={`i2-${p.over}`}
                  cx={toX(p.over)}
                  cy={toY(p.runs)}
                  r="4"
                  fill="#ffd166"
                  stroke="#121212"
                  strokeWidth="1.5"
                />
              ) : null
            )}
          </>
        )}

        {/* X-Axis label */}
        <text
          x={padL + plotW / 2}
          y={H - 5}
          textAnchor="middle"
          fontSize="9"
          fontWeight="800"
          fill="currentColor"
        >
          Overs (0 – {maxOver})
        </text>
      </svg>
    </Card>
  );
};
