import type { WorkspaceView } from '../types';

interface TopbarProps {
  view: WorkspaceView;
  studioSubview: 'gallery' | 'editor';
  studioScreenMode: 'guide' | 'blank';
  search: string;
  onSearchChange: (val: string) => void;
  studioSearch: string;
  onStudioSearchChange: (val: string) => void;
  onToggleCollapse: () => void;
  onSyncPngs: () => void;
  onNewPost: () => void;
  onConfirmVisible: () => void;
  onSetStudioSubview: (subview: 'gallery' | 'editor') => void;
  onSetStudioScreenMode: (mode: 'guide' | 'blank') => void;
  onNewStudioPost: () => void;
  onExportJson: () => void;
}

export default function Topbar({
  view,
  studioSubview,
  studioScreenMode,
  search,
  onSearchChange,
  studioSearch,
  onStudioSearchChange,
  onToggleCollapse,
  onSyncPngs,
  onNewPost,
  onConfirmVisible,
  onSetStudioSubview,
  onSetStudioScreenMode,
  onNewStudioPost,
  onExportJson,
}: TopbarProps) {
  const titles: Record<WorkspaceView, string> = {
    feed: 'Queue & Feed',
    table: 'Schedule Matrix',
    gallery: 'Visual Posters',
    studio: studioSubview === 'editor' ? 'Post Studio · Editor' : 'Post Studio · 36 Templates',
    manual: 'Manual Post Tester',
    settings: 'Bot & API Setup',
  };

  const isStudio = view === 'studio';
  const isSettings = view === 'settings';
  const isManual = view === 'manual';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="rail-toggle-top"
          id="btnTopbarRail"
          title="Toggle SVG-only icon rail (Ctrl+B)"
          onClick={onToggleCollapse}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
          </svg>
        </button>
        <span className="topbar-sep" />
        <span className="page-title" id="pageTitle">{titles[view] || 'Queue & Feed'}</span>
      </div>

      {!isStudio && !isSettings && !isManual && (
        <div className="topbar-right" id="topbarQueueActions">
          <div className="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="search-input"
              id="searchInput"
              placeholder="Search posts..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          <button className="btn btn-ghost" id="btnSyncPngs" title="Render & sync 2160x2700 PNGs to server/assets/" onClick={onSyncPngs}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Sync PNGs
          </button>
          <button className="btn" id="btnNewPost" onClick={onNewPost}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New
          </button>
          <button className="btn btn-black" id="btnConfirmVisible" onClick={onConfirmVisible}>
            Confirm Visible
          </button>
        </div>
      )}

      {isStudio && (
        <div className="topbar-right" id="topbarStudioActions">
          {studioSubview !== 'editor' && (
            <div className="search-wrap" id="studioTopSearchWrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                className="search-input"
                id="studioGallerySearch"
                placeholder="Search 36 posts..."
                value={studioSearch}
                onChange={(e) => onStudioSearchChange(e.target.value)}
              />
            </div>
          )}
          <div className="seg">
            <button
              className={`seg-btn ${studioSubview === 'gallery' ? 'active' : ''}`}
              id="stTabGallery"
              onClick={() => onSetStudioSubview('gallery')}
            >
              Gallery
            </button>
            <button
              className={`seg-btn ${studioSubview === 'editor' ? 'active' : ''}`}
              id="stTabEditor"
              onClick={() => onSetStudioSubview('editor')}
            >
              Editor
            </button>
          </div>
          <div className="seg" title="How empty phone screens render before screenshot upload">
            <button
              className={`seg-btn ${studioScreenMode === 'guide' ? 'active' : ''}`}
              id="stModeGuide"
              onClick={() => onSetStudioScreenMode('guide')}
            >
              Guide
            </button>
            <button
              className={`seg-btn ${studioScreenMode === 'blank' ? 'active' : ''}`}
              id="stModeBlank"
              onClick={() => onSetStudioScreenMode('blank')}
            >
              Blank
            </button>
          </div>
          <button className="btn btn-black" id="btnNewStudioPost" onClick={onNewStudioPost}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Post
          </button>
        </div>
      )}

      {isSettings && (
        <div className="topbar-right" id="topbarSettingsActions">
          <button className="btn" id="btnExportJson" onClick={onExportJson}>
            Export JSON
          </button>
        </div>
      )}
    </header>
  );
}
