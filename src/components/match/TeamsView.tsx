import React, { useState } from 'react';
import { Shuffle, UserPlus, Users, X, Zap } from 'lucide-react';
import { LIMITS } from '../../constants/appConstants';
import { Badge, Button, Card, Input } from '../ui';

interface TeamsViewProps {
  playerPool: string[];
  teamA: string;
  teamB: string;
  teamAMembers: string[];
  teamBMembers: string[];
  onAddPlayer: (name: string) => boolean;
  onRemovePlayer: (name: string) => void;
  onStartWithTeams: (teamAMembers: string[], teamBMembers: string[]) => void;
}

export const TeamsView: React.FC<TeamsViewProps> = ({
  playerPool,
  teamA,
  teamB,
  teamAMembers: initialA,
  teamBMembers: initialB,
  onAddPlayer,
  onRemovePlayer,
  onStartWithTeams,
}) => {
  const [newName, setNewName] = useState('');
  const [teamAMembers, setTeamAMembers] = useState<string[]>(initialA);
  const [teamBMembers, setTeamBMembers] = useState<string[]>(initialB);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (onAddPlayer(newName)) {
      setNewName('');
    }
  };

  const getTeamOf = (player: string): 'A' | 'B' | 'BOTH' | null => {
    const inA = teamAMembers.includes(player);
    const inB = teamBMembers.includes(player);
    if (inA && inB) return 'BOTH';
    if (inA) return 'A';
    if (inB) return 'B';
    return null;
  };

  const cycleAssignment = (player: string) => {
    const current = getTeamOf(player);
    if (current === null) {
      setTeamAMembers((prev) => [...prev, player]);
    } else if (current === 'A') {
      setTeamAMembers((prev) => prev.filter((p) => p !== player));
      setTeamBMembers((prev) => [...prev, player]);
    } else if (current === 'B') {
      setTeamAMembers((prev) => [...prev, player]);
    } else {
      setTeamAMembers((prev) => prev.filter((p) => p !== player));
      setTeamBMembers((prev) => prev.filter((p) => p !== player));
    }
  };

  const autoDistribute = () => {
    const shuffled = [...playerPool].sort(() => Math.random() - 0.5);
    const mid = Math.ceil(shuffled.length / 2);
    setTeamAMembers(shuffled.slice(0, mid));
    setTeamBMembers(shuffled.slice(mid));
  };

  return (
    <div>
      <Card
        title={
          <>
            <Users size={16} /> Gully Squad Roster
          </>
        }
        variant="lavender"
      >
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <Input
              placeholder="Add player name (e.g. Dhoni)"
              maxLength={LIMITS.PLAYER_NAME_MAX}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
          <Button type="submit" variant="lime" style={{ height: 43 }}>
            <UserPlus size={16} /> Add
          </Button>
        </form>

        <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>
          Tap any player to cycle: <strong>Pool → {teamA} → {teamB} → Common (Both)</strong>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {playerPool.map((p) => {
            const team = getTeamOf(p);
            const bg =
              team === 'BOTH'
                ? 'var(--yellow)'
                : team === 'A'
                ? 'var(--lime)'
                : team === 'B'
                ? 'var(--blue)'
                : 'var(--surface)';
            return (
              <div
                key={p}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '2px solid var(--ink)',
                  borderRadius: 7,
                  background: bg,
                  color: team ? '#121212' : 'var(--ink)',
                  boxShadow: '2px 2px 0 var(--ink)',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => cycleAssignment(p)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: '6px 9px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {p}{' '}
                  {team === 'BOTH'
                    ? '(BOTH)'
                    : team === 'A'
                    ? '(T1)'
                    : team === 'B'
                    ? '(T2)'
                    : ''}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTeamAMembers((prev) => prev.filter((x) => x !== p));
                    setTeamBMembers((prev) => prev.filter((x) => x !== p));
                    onRemovePlayer(p);
                  }}
                  aria-label={`Remove ${p}`}
                  style={{
                    border: 'none',
                    borderLeft: '1.5px solid var(--ink)',
                    background: 'rgba(255,255,255,0.5)',
                    padding: '6px 6px',
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title={
          <>
            <Zap size={16} /> Quick Team Split
          </>
        }
        action={
          <Button size="sm" variant="yellow" onClick={autoDistribute}>
            <Shuffle size={13} /> Random Split
          </Button>
        }
      >
        <div className="players-grid" style={{ marginBottom: 12 }}>
          <div className="player-box" style={{ background: 'var(--lime)' }}>
            <div className="player-role">
              <span>{teamA}</span>
              <Badge>{teamAMembers.length}</Badge>
            </div>
            <div style={{ fontSize: 12, marginTop: 6 }}>
              {teamAMembers.length ? teamAMembers.join(', ') : 'No players assigned'}
            </div>
          </div>

          <div className="player-box" style={{ background: 'var(--blue)' }}>
            <div className="player-role">
              <span>{teamB}</span>
              <Badge>{teamBMembers.length}</Badge>
            </div>
            <div style={{ fontSize: 12, marginTop: 6 }}>
              {teamBMembers.length ? teamBMembers.join(', ') : 'No players assigned'}
            </div>
          </div>
        </div>

        <Button
          variant="ink"
          block
          onClick={() => onStartWithTeams(teamAMembers, teamBMembers)}
        >
          Apply Teams & Start New Match
        </Button>
      </Card>
    </div>
  );
};
