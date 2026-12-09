import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TeamsView } from '../components/match/TeamsView';
import { useMatch } from '../context/MatchContext';

export const TeamsPage: React.FC = () => {
  const navigate = useNavigate();
  const { controller } = useMatch();
  const { match, playerPool, actions } = controller;

  return (
    <TeamsView
      playerPool={playerPool}
      teamA={match.config.teamA}
      teamB={match.config.teamB}
      teamAMembers={match.config.teamAMembers ?? []}
      teamBMembers={match.config.teamBMembers ?? []}
      onAddPlayer={actions.addPlayerToPool}
      onRemovePlayer={actions.removePlayerFromPool}
      onStartWithTeams={(teamAMembers, teamBMembers) => {
        actions.handleCreateMatch({
          ...match.config,
          teamAMembers,
          teamBMembers,
        });
        navigate('/');
      }}
    />
  );
};
