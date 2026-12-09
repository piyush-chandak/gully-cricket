import React from 'react';
import { HeroScoreboard } from '../components/match/HeroScoreboard';
import { PlayersPanel } from '../components/match/PlayersPanel';
import { ScoringPad } from '../components/match/ScoringPad';
import { OverTimeline } from '../components/match/OverTimeline';
import { CheerBar } from '../components/match/CheerBar';
import { useMatch } from '../context/MatchContext';

export const LiveMatchPage: React.FC = () => {
  const { controller, livePeer } = useMatch();
  const { match, currentInnings, undoStack, modals, actions } = controller;
  const isLive = match.status === 'live';

  return (
    <>
      <HeroScoreboard
        match={match}
        onStartSecondInnings={actions.handleStartSecondInnings}
        onStartSuperOver={actions.handleStartSuperOver}
        onNewMatch={() => modals.setShowNewMatch(true)}
        onCopySummary={actions.handleShareSummary}
        onSharePoster={() => actions.handleSharePoster(match)}
      />
      <ScoringPad
        disabled={!isLive}
        canUndo={undoStack.length > 0}
        isFirstInnings={match.currentInningsIndex === 0}
        wideRuns={match.config.wideRuns ?? 1}
        noBallRuns={match.config.noBallRuns ?? 1}
        wallBonusRuns={match.config.wallBonusRuns ?? 0}
        onScoreRun={actions.handleScoreRun}
        onQuickWide={actions.handleQuickWide}
        onQuickNoBall={actions.handleQuickNoBall}
        onOpenWicket={() => modals.setShowWicket(true)}
        onOpenExtra={() => modals.setShowExtra(true)}
        onUndo={actions.handleUndo}
        onNextBowler={() => modals.setShowChangeBowler(true)}
        onEndInnings={actions.handleEndInnings}
      />
      <PlayersPanel
        innings={currentInnings}
        disabled={!isLive}
        onSwapStrike={actions.handleSwapStrike}
        onEditBatters={() => modals.setShowEditBatters(true)}
        onChangeBowler={() => modals.setShowChangeBowler(true)}
      />
      {livePeer.role === 'host' && livePeer.status === 'connected' && (
        <CheerBar title="Live Cheer (Host & Viewers)" onCheer={livePeer.sendReaction} />
      )}
      <OverTimeline
        innings={currentInnings}
        editable={isLive}
        onEditBall={actions.handleEditBall}
      />
    </>
  );
};
