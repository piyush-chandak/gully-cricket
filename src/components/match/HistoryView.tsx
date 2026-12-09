import React from 'react';
import { Award, FolderOpen, Trash2, Trophy } from 'lucide-react';
import { MatchState } from '../../types/cricket';
import { formatOvers } from '../../utils/cricketEngine';
import { getPlayerOfMatch } from '../../utils/playerOfMatch';
import { Badge, Button, Card } from '../ui';

interface HistoryViewProps {
  history: MatchState[];
  activeMatchId: string;
  onLoadMatch: (match: MatchState) => void;
  onDeleteMatch: (matchId: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  activeMatchId,
  onLoadMatch,
  onDeleteMatch,
}) => {
  if (history.length === 0) {
    return (
      <Card
        title={
          <>
            <Trophy size={16} /> Saved Matches
          </>
        }
      >
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          No saved matches yet. Matches are automatically saved here when you start a new match or
          complete a chase!
        </div>
      </Card>
    );
  }

  return (
    <div>
      {history.map((m) => {
        const inn1 = m.innings[0];
        const inn2 = m.innings[1];
        const dateStr = new Date(m.createdAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });

        const potm = m.status === 'completed' ? getPlayerOfMatch(m) : null;

        return (
          <Card
            key={m.id}
            variant={m.id === activeMatchId ? 'lime' : 'default'}
            title={`${m.config.teamA} vs ${m.config.teamB}`}
            action={<Badge variant={m.status === 'completed' ? 'yellow' : 'blue'}>{dateStr}</Badge>}
          >
            <div style={{ fontSize: 13, fontFamily: 'var(--font-mono)', marginBottom: 6 }}>
              <div>
                {inn1.battingTeam}: <strong>{inn1.runs}/{inn1.wickets}</strong> ({formatOvers(inn1.legalBalls)} ov)
              </div>
              {inn2 && (
                <div>
                  {inn2.battingTeam}: <strong>{inn2.runs}/{inn2.wickets}</strong> ({formatOvers(inn2.legalBalls)} ov)
                </div>
              )}
            </div>

            {m.resultText && (
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                <Trophy size={14} /> {m.resultText}
              </div>
            )}
            {potm && (
              <div style={{ marginBottom: 10 }}>
                <Badge variant="pink">
                  <Award size={11} /> POTM: {potm.name} ({potm.summary})
                </Badge>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                size="sm"
                variant="yellow"
                onClick={() => onLoadMatch(m)}
                disabled={m.id === activeMatchId}
                style={{ flex: 1 }}
              >
                <FolderOpen size={13} /> {m.id === activeMatchId ? 'Currently Open' : 'Open Match'}
              </Button>
              <Button size="sm" variant="coral" onClick={() => onDeleteMatch(m.id)}>
                <Trash2 size={13} />
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
};
