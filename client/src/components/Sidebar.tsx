import { ACCOUNTS } from '../constants';
import type { AccountKey, PublicEnv, QueuePost, WorkspaceView } from '../types';

interface SidebarProps {
  view: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
  posts: QueuePost[];
  studioCount: number;
  accountFilter: 'all' | AccountKey;
  onToggleAccount: (key: AccountKey) => void;
  connected: boolean;
  schedulerRunning: boolean;
  env: PublicEnv;
  userEmail: string;
  onToggleScheduler: () => void;
  onToggleCollapse: () => void;
  onBrandHome: () => void;
  onLogout: () => void;
}

export default function Sidebar({
  view,
  onNavigate,
  posts,
  studioCount,
  accountFilter,
  onToggleAccount,
  connected,
  schedulerRunning,
  env,
  userEmail,
  onToggleScheduler,
  onToggleCollapse,
  onBrandHome,
  onLogout,
}: SidebarProps) {
  const brand = window.CIKKABRAND || {};
  const photoCount = posts.filter((p) => p.hasPhoto).length;

  let dotClass = 'pulse-dot';
  let statusText = 'Connecting...';
  let modeBadge = 'LOCAL';
  let runtimeTip = 'Open Bot Setup';

  if (connected) {
    dotClass += env.dryRun ? ' dry' : ' live';
    statusText = schedulerRunning ? 'Bot Running' : 'Bot Ready';
    modeBadge = env.dryRun ? 'DRY' : 'LIVE';
    runtimeTip = schedulerRunning ? 'Pause Bot Scheduler' : 'Start Bot Scheduler';
  }

  return (
    <aside className="sidebar" id="sidebar">
      <div className="sb-head">
        <button className="sb-brand-btn" id="btnBrandHome" data-tip="Cikka Club" onClick={onBrandHome}>
          <div className="sb-logo" id="botBrandLogo">
            {brand.cikkaPfp ? <img src={brand.cikkaPfp} alt="Cikka Club" /> : 'CK'}
          </div>
          <span className="sb-brand-text">Cikka Club</span>
        </button>
        <button
          className="sb-icon-btn sb-collapse-inline"
          id="btnSidebarCollapse"
          title="Collapse navbar to SVGs (Ctrl+B)"
          onClick={onToggleCollapse}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
            <path d="m15 15-3-3 3-3" />
          </svg>
        </button>
      </div>

      <div className="sb-section-label">Workspace</div>
      <nav className="sb-nav" id="sidebarNav">
        <button
          className={`sb-item ${view === 'feed' ? 'active' : ''}`}
          data-nav="feed"
          data-tip="Queue & Feed"
          onClick={() => onNavigate('feed')}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span className="sb-label">Queue &amp; Feed</span>
          </span>
          <span className="sb-num" id="navCountTotal">{posts.length}</span>
        </button>

        <button
          className={`sb-item ${view === 'table' ? 'active' : ''}`}
          data-nav="table"
          data-tip="Schedule Matrix"
          onClick={() => onNavigate('table')}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="17" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <span className="sb-label">Schedule</span>
          </span>
          <span className="sb-num">7d</span>
        </button>

        <button
          className={`sb-item ${view === 'gallery' ? 'active' : ''}`}
          data-nav="gallery"
          data-tip="Visual Posters"
          onClick={() => onNavigate('gallery')}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
            <span className="sb-label">Visuals</span>
          </span>
          <span className="sb-num" id="navCountPhotos">{photoCount}</span>
        </button>

        <button
          className={`sb-item ${view === 'studio' ? 'active' : ''}`}
          data-nav="studio"
          data-tip="36-Post Studio"
          onClick={() => onNavigate('studio')}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 2 8l10 5 10-5-10-5Z" />
              <path d="m2 13 10 5 10-5" />
              <path d="m2 18 10 5 10-5" />
            </svg>
            <span className="sb-label">Post Studio</span>
          </span>
          <span className="sb-num" id="navCountStudio">{studioCount}</span>
        </button>

        <button
          className={`sb-item ${view === 'manual' ? 'active' : ''}`}
          data-nav="manual"
          data-tip="Manual Post Test"
          onClick={() => onNavigate('manual')}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
            <span className="sb-label">Manual Post</span>
          </span>
        </button>

        <button
          className={`sb-item ${view === 'settings' ? 'active' : ''}`}
          data-nav="settings"
          data-tip="Bot & API Setup"
          onClick={() => onNavigate('settings')}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
            </svg>
            <span className="sb-label">Settings</span>
          </span>
        </button>
      </nav>

      <div className="sb-divider" />
      <div className="sb-section-label">Channels</div>
      <div className="sb-channels" id="sidebarAccounts">
        {(['personal', 'company'] as AccountKey[]).map((key) => {
          const acc = ACCOUNTS[key];
          const mine = posts.filter((p) => p.account === key);
          const ok = mine.filter((p) => p.status === 'confirmed' || p.status === 'posted').length;
          const src = key === 'company' ? brand.cikkaPfp : brand.sujalPfp;
          const active = accountFilter === key && view !== 'settings' && view !== 'studio';

          return (
            <button
              key={key}
              className={`sb-channel ${active ? 'active' : ''}`}
              data-sb-account={key}
              data-tip={`${acc.name} (${ok}/${mine.length})`}
              onClick={() => onToggleAccount(key)}
            >
              <div className={`sb-pfp ${key === 'company' ? 'company' : ''}`}>
                {src ? <img src={src} alt={acc.name} /> : acc.avatarInitials}
              </div>
              <div className="sb-ch-meta">
                <span
                  className="sb-ch-name"
                  style={key === 'company' ? { fontFamily: "'Poppins', var(--font)", fontWeight: 600 } : undefined}
                >
                  {acc.name}
                </span>
                <span className="sb-ch-count">{ok}/{mine.length}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sb-footer">
        <button className="sb-runtime" id="btnSidebarToggleBot" data-tip={runtimeTip} onClick={onToggleScheduler}>
          <span className="sb-runtime-left">
            <span className={dotClass} id="statusDot" />
            <span className="sb-runtime-text" id="statusText">{statusText}</span>
          </span>
          <span className="sb-runtime-mode" id="modeBadge">{modeBadge}</span>
        </button>

        <button
          className="sb-item"
          data-tip={`Sign out (${userEmail})`}
          onClick={onLogout}
          style={{ marginTop: 4 }}
        >
          <span className="sb-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="sb-label">Sign Out</span>
          </span>
        </button>

        <button
          className="sb-rail-expand-foot"
          id="btnSidebarExpand"
          data-tip="Expand Sidebar (Ctrl+B)"
          onClick={onToggleCollapse}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
            <path d="m14 9 3 3-3 3" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
