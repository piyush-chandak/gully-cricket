import React, { useState } from 'react';
import { Play, Plus, Trash2, Trophy } from 'lucide-react';
import { DEFAULT_TEAM_A, DEFAULT_TEAM_B, LIMITS } from '../../constants/appConstants';
import { MatchConfig, MatchState } from '../../types/cricket';
import { TournamentMode, TournamentState } from '../../types/tournament';
import {
  computePointsTable,
  createTournament,
  findMatchForFixture,
  formatFixtureScore,
  loadTournaments,
  saveTournaments,
} from '../../utils/tournamentEngine';
import { Badge, Button, Card, Input, Select } from '../ui';

interface TournamentViewProps {
  history: MatchState[];
  onStartFixtureMatch: (config: Partial<MatchConfig>) => void;
}

export const TournamentView: React.FC<TournamentViewProps> = ({
  history,
  onStartFixtureMatch,
}) => {
  const [tournaments, setTournaments] = useState<TournamentState[]>(() => loadTournaments());
  const [showCreate, setShowCreate] = useState(tournaments.length === 0);
  const [name, setName] = useState('Sunday Gully Cup');
  const [mode, setMode] = useState<TournamentMode>('series');
  const [overs, setOvers] = useState('6');
  const [team1, setTeam1] = useState(DEFAULT_TEAM_A);
  const [team2, setTeam2] = useState(DEFAULT_TEAM_B);
  const [team3, setTeam3] = useState('Nukkad XI');
  const [team4, setTeam4] = useState('Boundary Boys');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const list = mode === 'series' ? [team1, team2] : [team1, team2, team3, team4];
    const unique = Array.from(new Set(list.map((t) => t.trim()).filter(Boolean)));
    if (unique.length < 2) return;

    const created = createTournament(name, mode, unique, parseInt(overs, 10) || 6);
    const updated = [created, ...tournaments];
    setTournaments(updated);
    saveTournaments(updated);
    setShowCreate(false);
  };

  const handleDelete = (id: string) => {
    const updated = tournaments.filter((t) => t.id !== id);
    setTournaments(updated);
    saveTournaments(updated);
  };

  return (
    <div className="nb-stack">
      <div className="nb-row-between">
        <strong style={{ fontSize: 14 }}>Tournaments &amp; Series</strong>
        <Button size="sm" variant="lime" onClick={() => setShowCreate((v) => !v)}>
          <Plus size={14} /> {showCreate ? 'Close' : 'New Series / Cup'}
        </Button>
      </div>

      {showCreate && (
        <Card title="Create Series or Tournament" variant="lavender">
          <form onSubmit={handleCreate}>
            <Input
              label="Tournament / Series Name"
              maxLength={LIMITS.TEAM_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Select
                label="Format"
                value={mode}
                onChange={(e) => setMode(e.target.value as TournamentMode)}
                options={[
                  { label: 'Best of 3 Series (2 Teams)', value: 'series' },
                  { label: 'Round-Robin (3-4 Teams)', value: 'tournament' },
                ]}
              />
              <Input
                label="Overs per Match"
                type="number"
                min={LIMITS.OVERS_MIN}
                max={LIMITS.OVERS_MAX}
                value={overs}
                onChange={(e) => setOvers(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Input
                label="Team 1"
                maxLength={LIMITS.TEAM_NAME_MAX}
                value={team1}
                onChange={(e) => setTeam1(e.target.value)}
              />
              <Input
                label="Team 2"
                maxLength={LIMITS.TEAM_NAME_MAX}
                value={team2}
                onChange={(e) => setTeam2(e.target.value)}
              />
              {mode === 'tournament' && (
                <>
                  <Input
                    label="Team 3"
                    maxLength={LIMITS.TEAM_NAME_MAX}
                    value={team3}
                    onChange={(e) => setTeam3(e.target.value)}
                  />
                  <Input
                    label="Team 4 (optional)"
                    maxLength={LIMITS.TEAM_NAME_MAX}
                    value={team4}
                    onChange={(e) => setTeam4(e.target.value)}
                  />
                </>
              )}
            </div>

            <Button type="submit" variant="ink" block>
              Create Fixtures
            </Button>
          </form>
        </Card>
      )}

      {tournaments.map((tour) => {
        const table = computePointsTable(tour, history);
        const completedCount = tour.fixtures.filter((f) => {
          const m = findMatchForFixture(f, tour.id, history);
          return m?.status === 'completed';
        }).length;
        const allDone = completedCount === tour.fixtures.length && tour.fixtures.length > 0;
        const leader = table[0];

        return (
          <Card
            key={tour.id}
            title={
              <>
                <Trophy size={15} /> {tour.name}
              </>
            }
            action={
              <div className="nb-row-gap">
                <Badge variant="yellow">{tour.oversLimit} OV</Badge>
                <Button size="sm" variant="coral" onClick={() => handleDelete(tour.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            }
          >
            {allDone && leader && (
              <div style={{ marginBottom: 10 }}>
                <Badge variant="lime">
                  <Trophy size={12} /> Winner: {leader.team} ({leader.pts} pts · NRR {leader.nrr})
                </Badge>
              </div>
            )}

            {/* Points Table */}
            <div className="nb-table-wrap" style={{ marginBottom: 12 }}>
              <table className="nb-table">
                <thead>
                  <tr>
                    <th>Team</th>
                    <th className="num">P</th>
                    <th className="num">W</th>
                    <th className="num">L</th>
                    <th className="num">Pts</th>
                    <th className="num">NRR</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((row) => (
                    <tr key={row.team}>
                      <td>
                        <strong>{row.team}</strong>
                      </td>
                      <td className="num">{row.played}</td>
                      <td className="num">{row.won}</td>
                      <td className="num">{row.lost}</td>
                      <td className="num">
                        <strong>{row.pts}</strong>
                      </td>
                      <td className="num">{row.nrr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Fixtures */}
            <div className="nb-label" style={{ marginBottom: 6 }}>
              Fixtures ({completedCount}/{tour.fixtures.length} Completed)
            </div>
            <div className="nb-stack">
              {tour.fixtures.map((fix) => {
                const match = findMatchForFixture(fix, tour.id, history);
                const isDone = match?.status === 'completed';

                return (
                  <div key={fix.id} className="nb-viewer-row">
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800 }}>
                        {fix.label}: {fix.teamA} vs {fix.teamB}
                      </div>
                      {match && (
                        <div className="nb-muted-text" style={{ marginTop: 2 }}>
                          {isDone ? match.resultText : formatFixtureScore(match)}
                        </div>
                      )}
                    </div>
                    {isDone ? (
                      <Badge variant="mint">Done</Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="lime"
                        onClick={() =>
                          onStartFixtureMatch({
                            teamA: fix.teamA,
                            teamB: fix.teamB,
                            oversLimit: tour.oversLimit,
                            tournamentId: tour.id,
                            fixtureId: fix.id,
                          })
                        }
                      >
                        <Play size={12} /> Play
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
};
