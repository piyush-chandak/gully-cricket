import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, History, Trophy } from 'lucide-react';
import { Button } from '../components/ui';
import { HistoryView } from '../components/match/HistoryView';
import { LeaderboardView } from '../components/match/LeaderboardView';
import { TournamentView } from '../components/match/TournamentView';
import { useMatch } from '../context/MatchContext';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { controller } = useMatch();
  const { match, history, actions } = controller;
  const [view, setView] = useState<'matches' | 'leaderboard' | 'series'>('matches');

  return (
    <div>
      <div className="nb-tabs" style={{ marginBottom: 14 }}>
        <Button
          size="sm"
          variant={view === 'matches' ? 'yellow' : 'default'}
          onClick={() => setView('matches')}
        >
          <History size={14} /> Matches ({history.length})
        </Button>
        <Button
          size="sm"
          variant={view === 'leaderboard' ? 'yellow' : 'default'}
          onClick={() => setView('leaderboard')}
        >
          <Award size={14} /> Stats
        </Button>
        <Button
          size="sm"
          variant={view === 'series' ? 'yellow' : 'default'}
          onClick={() => setView('series')}
        >
          <Trophy size={14} /> Series
        </Button>
      </div>

      {view === 'matches' && (
        <HistoryView
          history={history}
          activeMatchId={match.id}
          onLoadMatch={(m) => {
            actions.handleLoadMatch(m);
            navigate('/');
          }}
          onDeleteMatch={actions.handleDeleteMatch}
        />
      )}
      {view === 'leaderboard' && <LeaderboardView history={history} />}
      {view === 'series' && (
        <TournamentView
          history={history}
          onStartFixtureMatch={(cfg) => {
            actions.handleCreateMatch(cfg);
            navigate('/');
          }}
        />
      )}
    </div>
  );
};
