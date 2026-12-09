import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Coins,
  Download,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Settings2,
  Share2,
  Smartphone,
  Trophy,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import { Alert, Button, Modal, Toggle } from '../ui';
import { isSpeechSupported, isWakeLockSupported } from '../../utils/browserEffects';
import { APP_NAME, APP_TAGLINE, APP_TITLE } from '../../constants/appConstants';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { useSwUpdate } from '../../hooks/useSwUpdate';
import { useMatch } from '../../context/MatchContext';

const MinecraftHeart: React.FC = () => (
  <svg
    className="pixel-heart"
    viewBox="0 0 9 8"
    shapeRendering="crispEdges"
    aria-label="love"
  >
    <path
      fill="#121212"
      d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1V0z"
    />
    <path
      fill="#ff3b4e"
      d="M1 1h2v1h1v1h1V2h1V1h2v3H7v1H6v1H5v1H4V6H3V5H2V4H1V1z"
    />
    <rect x="2" y="2" width="1" height="1" fill="#ffb3ba" />
  </svg>
);

export const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { controller, livePeer, setRemoteMatch, setShowLiveShare } = useMatch();
  const { history, soundEnabled, voiceEnabled, theme, wakeLockActive, modals, actions } =
    controller;

  const [showSettings, setShowSettings] = useState(false);
  const [showIosInstall, setShowIosInstall] = useState(false);
  const { isIOS, isInstalled, canPromptInstall, promptAndroidInstall } = usePwaInstall();
  const { updateAvailable, applyUpdate } = useSwUpdate();

  const isHostingLive = livePeer.role === 'host';
  const watchRoomId = livePeer.role === 'viewer' ? livePeer.roomId : null;

  const handleNewClick = () => {
    if (livePeer.role === 'viewer' || location.pathname.startsWith('/watch/')) {
      if (livePeer.role === 'viewer') {
        livePeer.stopLive();
      }
      setRemoteMatch(null);
      navigate('/');
    }
    modals.setShowNewMatch(true);
  };

  return (
    <div className="app-shell">
      {isHostingLive && !livePeer.isOnline && (
        <Alert variant="coral" className="nb-alert--banner" icon={<WifiOff size={16} />}>
          You are offline — Live score updates paused until internet reconnects.
        </Alert>
      )}
      {updateAvailable && (
        <Alert variant="mint" className="nb-alert--banner" icon={<RefreshCw size={15} />}>
          <div className="nb-row-between">
            <span>New app update available!</span>
            <Button size="sm" variant="ink" onClick={applyUpdate}>
              Reload
            </Button>
          </div>
        </Alert>
      )}
      <main className="app-wrap">
        <header className="app-header">
          <div className="brand">
            <div className="brand-logo" aria-hidden="true">
              <img
                src="./favicon.svg"
                alt="Gully Cricket Logo"
                className="nb-brand-img"
              />
            </div>
            <div>
              <h1 className="brand-title">{APP_NAME}</h1>
              <div className="brand-sub">{APP_TAGLINE}</div>
            </div>
          </div>

          <div className="header-actions">
            <Button
              size="sm"
              variant={isHostingLive ? 'lime' : 'pink'}
              onClick={() => setShowLiveShare(true)}
              title="Go Live & Share QR"
              aria-label="Go Live"
            >
              <Radio size={14} /> {isHostingLive ? livePeer.viewers.length : 'Live'}
            </Button>

            <Button size="sm" variant="yellow" onClick={handleNewClick}>
              <Plus size={14} /> New
            </Button>

            <Button
              size="sm"
              onClick={() => setShowSettings(true)}
              title="Controls & Settings"
              aria-label="Open settings"
            >
              <Settings2 size={15} />
            </Button>
          </div>
        </header>

        {watchRoomId ? (
          <nav className="nb-tabs nb-tabs--2" aria-label="Live navigation">
            <NavLink
              to={`/watch/${watchRoomId}`}
              end
              className={({ isActive }) => `nb-tab ${isActive ? 'is-active' : ''}`}
            >
              <Zap size={13} /> Live
            </NavLink>
            <NavLink
              to={`/watch/${watchRoomId}/scorecard`}
              className={({ isActive }) => `nb-tab ${isActive ? 'is-active' : ''}`}
            >
              <ClipboardList size={13} /> Card
            </NavLink>
          </nav>
        ) : (
          <nav className="nb-tabs nb-tabs--4" aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => `nb-tab ${isActive ? 'is-active' : ''}`}>
              <Zap size={13} /> Live
            </NavLink>
            <NavLink
              to="/scorecard"
              className={({ isActive }) => `nb-tab ${isActive ? 'is-active' : ''}`}
            >
              <ClipboardList size={13} /> Card
            </NavLink>
            <NavLink
              to="/teams"
              className={({ isActive }) => `nb-tab ${isActive ? 'is-active' : ''}`}
            >
              <Users size={13} /> Teams
            </NavLink>
            <NavLink
              to="/history"
              className={({ isActive }) => `nb-tab ${isActive ? 'is-active' : ''}`}
            >
              <Trophy size={13} /> ({history.length})
            </NavLink>
          </nav>
        )}

        <Outlet />
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner nb-footer-row">
          <div className="nb-row-gap">
            {!isInstalled && canPromptInstall && (
              <Button size="sm" variant="blue" onClick={promptAndroidInstall} title="Install App">
                <Download size={12} /> Install
              </Button>
            )}
            {!isInstalled && isIOS && (
              <Button
                size="sm"
                variant="blue"
                onClick={() => setShowIosInstall(true)}
                title="Add to Home Screen"
              >
                <Download size={12} />
              </Button>
            )}
            <Button size="sm" variant="lime" onClick={actions.handleShareWebsite} title="Share App">
              <Share2 size={12} /> Share
            </Button>
          </div>

          <div className="footer-links nb-footer-copy">
            Made with <MinecraftHeart /> by{' '}
            <a
              href="https://piyush-chandak.github.io"
              target="_blank"
              rel="noopener noreferrer"
            >
              Piyush
            </a>
          </div>
        </div>
      </footer>

      {/* Match Controls Modal */}
      <Modal
        open={showSettings}
        title="Match Controls"
        onClose={() => setShowSettings(false)}
        footer={
          <Button variant="lime" onClick={() => setShowSettings(false)}>
            Done
          </Button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Toggle
            label={theme === 'dark' ? 'Dark Mode ON' : 'Light Mode ON'}
            description="Switch between Light & Dark Neubrutalism"
            checked={theme === 'dark'}
            onChange={actions.toggleTheme}
          />

          <Toggle
            label={soundEnabled ? 'Sound Effects ON' : 'Sound Effects OFF'}
            description="Arcade audio on boundaries, wickets & wins"
            checked={soundEnabled}
            onChange={actions.toggleSound}
          />

          {isSpeechSupported() && (
            <Toggle
              label={voiceEnabled ? 'Voice Announcer ON' : 'Voice Announcer OFF'}
              description="Announces 4s, 6s, wickets & overs aloud"
              checked={voiceEnabled}
              onChange={actions.toggleVoice}
            />
          )}

          {isWakeLockSupported() && (
            <Toggle
              label={wakeLockActive ? 'Keep Screen Awake ON' : 'Keep Screen Awake'}
              description="Prevents phone sleep while scoring"
              checked={wakeLockActive}
              onChange={actions.toggleWakeLock}
            />
          )}

          <div className="preset-row" style={{ marginTop: 4, marginBottom: 0 }}>
            <Button
              variant="pink"
              onClick={() => {
                setShowSettings(false);
                modals.setShowToss(true);
              }}
            >
              <Coins size={15} /> Coin Toss
            </Button>
            <Button
              variant="coral"
              onClick={() => {
                setShowSettings(false);
                actions.handleResetQuick(() => navigate('/'));
              }}
            >
              <RotateCcw size={15} /> Reset Match
            </Button>
          </div>

          <Button
            variant="blue"
            block
            onClick={() => {
              setShowSettings(false);
              actions.handleShareWebsite();
            }}
          >
            <Smartphone size={15} /> Share {APP_TITLE} App
          </Button>
        </div>
      </Modal>

      {/* iOS Add to Home Screen Guide Modal */}
      <Modal
        open={showIosInstall}
        title="Add to Home Screen"
        onClose={() => setShowIosInstall(false)}
        footer={
          <Button variant="lime" onClick={() => setShowIosInstall(false)}>
            Got It
          </Button>
        }
      >
        <div className="nb-stack">
          <p className="nb-muted-text">
            Install <strong>Gully Cricket</strong> on your iPhone/iPad for full-screen offline
            scoring:
          </p>
          <div className="nb-box">
            <strong>1.</strong> Tap the <strong>Share</strong> icon in Safari.
          </div>
          <div className="nb-box">
            <strong>2.</strong> Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
          </div>
          <div className="nb-box">
            <strong>3.</strong> Tap <strong>Add</strong> in the top-right corner!
          </div>
        </div>
      </Modal>
    </div>
  );
};
