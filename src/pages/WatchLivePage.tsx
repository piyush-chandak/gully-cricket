import React from 'react';
import { useNavigate } from 'react-router-dom';
import { WatchLiveView } from '../components/match/WatchLiveView';
import { useMatch } from '../context/MatchContext';

interface WatchLivePageProps {
  showScorecard?: boolean;
}

export const WatchLivePage: React.FC<WatchLivePageProps> = ({ showScorecard = false }) => {
  const navigate = useNavigate();
  const { controller, livePeer, remoteMatch, setRemoteMatch, copyRemoteSummary } = useMatch();

  const leaveAndGoHome = () => {
    livePeer.stopLive();
    setRemoteMatch(null);
    navigate('/', { replace: true });
  };

  return (
    <WatchLiveView
      remoteMatch={remoteMatch}
      status={livePeer.status}
      errorDetail={livePeer.errorDetail}
      hostName={livePeer.hostName}
      defaultViewerName={livePeer.myName}
      viewers={livePeer.viewers}
      pendingHostOffer={livePeer.pendingHostOffer}
      hostDisconnected={livePeer.hostDisconnected}
      showScorecard={showScorecard}
      pingMs={livePeer.pingMs}
      lastSyncedAt={livePeer.lastSyncedAt}
      reconnectAttempt={livePeer.reconnectAttempt}
      onRefreshSync={livePeer.requestSync}
      onSendReaction={livePeer.sendReaction}
      onDismissHostDisconnected={livePeer.dismissHostDisconnected}
      onJoinRoom={livePeer.joinRoom}
      onLeaveRoom={leaveAndGoHome}
      onStartNewMatch={() => {
        leaveAndGoHome();
        controller.modals.setShowNewMatch(true);
      }}
      onAcceptHost={() => {
        livePeer.acceptHostTransfer();
        navigate('/');
      }}
      onDeclineHost={livePeer.declineHostTransfer}
      onCopySummary={copyRemoteSummary}
    />
  );
};
