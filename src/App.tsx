import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Toast } from './components/ui';
import { AppLayout } from './components/layout/AppLayout';
import { CelebrationOverlay } from './components/match/CelebrationOverlay';
import { ReactionOverlay } from './components/match/ReactionOverlay';
import { AppModals } from './components/modals/AppModals';
import { MatchProvider, useMatch } from './context/MatchContext';
import { APP_TITLE } from './constants/appConstants';
import { formatInningsOvers, getCurrentInnings } from './utils/cricketEngine';
import { LiveMatchPage } from './pages/LiveMatchPage';
import { ScorecardPage } from './pages/ScorecardPage';
import { TeamsPage } from './pages/TeamsPage';
import { HistoryPage } from './pages/HistoryPage';
import { WatchLivePage } from './pages/WatchLivePage';

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { controller, livePeer, remoteMatch, reactions } = useMatch();

  // Redirect old host to /watch/:roomId if control was transferred
  useEffect(() => {
    if (
      livePeer.role === 'viewer' &&
      livePeer.roomId &&
      !location.pathname.startsWith('/watch/')
    ) {
      navigate(`/watch/${livePeer.roomId}`);
    }
  }, [livePeer.role, livePeer.roomId, location.pathname, navigate]);

  // Dynamic SEO document title per route & live score
  useEffect(() => {
    const activeMatch = livePeer.role === 'viewer' && remoteMatch ? remoteMatch : controller.match;
    const inn = getCurrentInnings(activeMatch);
    const scoreTag = `${inn.battingTeam} ${inn.runs}/${inn.wickets} (${formatInningsOvers(inn)})`;

    let title = APP_TITLE;

    if (location.pathname.endsWith('/scorecard')) {
      title = `Scorecard · ${scoreTag}`;
    } else if (location.pathname === '/teams') {
      title = 'Teams & Squads';
    } else if (location.pathname === '/history') {
      title = 'Match History';
    } else if (location.pathname.startsWith('/watch/')) {
      title = remoteMatch ? `LIVE: ${scoreTag}` : 'Watch Live';
    } else {
      title = `${scoreTag} — ${APP_TITLE}`;
    }

    document.title = title;
  }, [controller.match, livePeer.role, location.pathname, remoteMatch]);

  return (
    <>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LiveMatchPage />} />
          <Route path="/scorecard" element={<ScorecardPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/watch/:roomId" element={<WatchLivePage />} />
          <Route path="/watch/:roomId/scorecard" element={<WatchLivePage showScorecard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>

      <AppModals />
      <ReactionOverlay reactions={reactions} />
      <CelebrationOverlay
        type={controller.celebration}
        resultText={(remoteMatch || controller.match).resultText}
      />
      <Toast toast={controller.toast} />
    </>
  );
}

export function App() {
  return (
    <HashRouter>
      <MatchProvider>
        <AppShell />
      </MatchProvider>
    </HashRouter>
  );
}

export default App;
