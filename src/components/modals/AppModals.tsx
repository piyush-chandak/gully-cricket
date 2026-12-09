import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../ui';
import { LiveShareModal } from '../match/LiveShareModal';
import { TossModal } from '../match/TossModal';
import { useMatch } from '../../context/MatchContext';
import {
  ChangeBowlerModal,
  EditBattersModal,
  ExtraModal,
  NewMatchModal,
  WicketModal,
} from './index';

export const AppModals: React.FC = () => {
  const navigate = useNavigate();
  const {
    controller,
    livePeer,
    showLiveShare,
    setShowLiveShare,
    copyLiveLink,
    shareLiveLink,
  } = useMatch();

  const {
    match,
    currentInnings,
    playerPool,
    confirmState,
    closeConfirm,
    playTossSound,
    modals,
    actions,
  } = controller;

  const battingMembers =
    currentInnings.battingTeam === match.config.teamA
      ? match.config.teamAMembers
      : match.config.teamBMembers;
  const bowlingMembers =
    currentInnings.bowlingTeam === match.config.teamA
      ? match.config.teamAMembers
      : match.config.teamBMembers;

  return (
    <>
      <LiveShareModal
        open={showLiveShare}
        role={livePeer.role}
        status={livePeer.status}
        roomId={livePeer.roomId}
        defaultHostName={livePeer.myName}
        viewers={livePeer.viewers}
        shareUrl={livePeer.getShareUrl()}
        onClose={() => setShowLiveShare(false)}
        onStartHosting={livePeer.startHosting}
        onJoinByRoomId={(targetRoomId, viewerName) => {
          livePeer.joinRoom(targetRoomId, viewerName);
          navigate(`/watch/${targetRoomId}`);
        }}
        onStopLive={() => {
          livePeer.stopLive();
          setShowLiveShare(false);
        }}
        onTransferHost={livePeer.offerHostTransfer}
        onCopyLink={copyLiveLink}
        onShareLink={shareLiveLink}
      />

      <NewMatchModal
        open={modals.showNewMatch}
        playerPool={playerPool}
        onAddPlayer={actions.addPlayerToPool}
        onClose={() => modals.setShowNewMatch(false)}
        onOpenToss={(draft) => {
          modals.setPendingMatchConfig(draft);
          modals.setShowToss(true);
        }}
        onCreate={(cfg) => {
          modals.setPendingMatchConfig(null);
          actions.handleCreateMatch(cfg);
          navigate('/');
        }}
      />

      <TossModal
        open={modals.showToss}
        teamA={modals.pendingMatchConfig?.teamA || match.config.teamA}
        teamB={modals.pendingMatchConfig?.teamB || match.config.teamB}
        onClose={() => {
          modals.setPendingMatchConfig(null);
          modals.setShowToss(false);
        }}
        onFlipSound={playTossSound}
        onApplyToss={(toss) => {
          const baseConfig = modals.pendingMatchConfig ?? match.config;
          modals.setPendingMatchConfig(null);
          actions.handleCreateMatch({ ...baseConfig, toss });
          navigate('/');
        }}
      />

      <EditBattersModal
        open={modals.showEditBatters}
        innings={currentInnings}
        battingMembers={battingMembers ?? []}
        onClose={() => modals.setShowEditBatters(false)}
        onSave={actions.handleEditBatters}
        onRetire={actions.handleRetireBatter}
      />

      <ChangeBowlerModal
        open={modals.showChangeBowler}
        innings={currentInnings}
        bowlingMembers={bowlingMembers ?? []}
        onClose={() => modals.setShowChangeBowler(false)}
        onSave={actions.handleChangeBowler}
      />

      <WicketModal
        open={modals.showWicket}
        innings={currentInnings}
        battingMembers={battingMembers ?? []}
        oneTipOneHand={Boolean(match.config.oneTipOneHand)}
        onClose={() => modals.setShowWicket(false)}
        onConfirm={actions.handleWicket}
      />

      <ExtraModal
        open={modals.showExtra}
        wideRuns={match.config.wideRuns ?? 1}
        noBallRuns={match.config.noBallRuns ?? 1}
        onClose={() => modals.setShowExtra(false)}
        onUpdateRules={actions.handleUpdateExtraRules}
        onConfirm={actions.handleCustomExtra}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={() => confirmState?.onConfirm()}
        onClose={closeConfirm}
      />
    </>
  );
};
