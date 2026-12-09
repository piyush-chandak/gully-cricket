import React from 'react';
import { ScorecardView } from '../components/match/ScorecardView';
import { useMatch } from '../context/MatchContext';

export const ScorecardPage: React.FC = () => {
  const { controller, livePeer, remoteMatch, copyRemoteSummary } = useMatch();
  const isWatching = livePeer.role === 'viewer' && remoteMatch !== null;
  const targetMatch = isWatching ? remoteMatch : controller.match;

  return (
    <ScorecardView
      match={targetMatch}
      onCopySummary={
        isWatching ? () => copyRemoteSummary(remoteMatch) : controller.actions.handleShareSummary
      }
      onSharePoster={() => controller.actions.handleSharePoster(targetMatch)}
    />
  );
};
