import { useEffect, useRef } from 'react';
import {
  VARIANTS_BY_THEME,
  getSlotCountForLayout,
  renderStudioCanvas,
} from '../constants';
import type { AccountKey, StudioPost, StudioState, StudioThemeInfo } from '../types';

interface StudioThumbProps {
  post: StudioPost;
  screenMode: string;
  screenBg: string;
  screens: (HTMLImageElement | null)[];
  panZoom: { zoom: number; panY: number };
}

function StudioThumb({ post, screenMode, screenBg, screens, panZoom }: StudioThumbProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      renderStudioCanvas(ref.current, post, { scale: 0.5, screenMode, screenBg, screens, panZoom });
    }
  }, [post, screenMode, screenBg, screens, panZoom]);

  return <canvas ref={ref} width={540} height={675} />;
}

interface StudioPageProps {
  studio: StudioState;
  onUpdateStudio: (patch: Partial<StudioState>) => void;
  onUpdatePostField: (postId: string, patch: Partial<StudioPost>) => void;
  onUploadScreen: (postId: string, slotIdx: number, file: File) => void;
  onClearScreen: (postId: string, slotIdx: number) => void;
  onDuplicatePost: (post: StudioPost | undefined) => void;
  onResetOne: (post: StudioPost) => void;
  onResetAll: () => void;
  onExportBackup: () => void;
  onExportPng: (post: StudioPost, scale: number) => void;
  onCopyCaption: (post: StudioPost) => void;
  onPushToQueue: (post: StudioPost) => void;
}

export default function StudioPage({
  studio,
  onUpdateStudio,
  onUpdatePostField,
  onUploadScreen,
  onClearScreen,
  onDuplicatePost,
  onResetOne,
  onResetAll,
  onExportBackup,
  onExportPng,
  onCopyCaption,
  onPushToQueue,
}: StudioPageProps) {
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const themes: StudioThemeInfo[] = window.CIKKASTUDIO_THEMES || [];
  const brand = window.CIKKABRAND || {};

  const selectedPost = studio.posts.find((p) => p.id === studio.selectedId) || studio.posts[0];

  useEffect(() => {
    if (studio.subview === 'editor' && stageCanvasRef.current && selectedPost) {
      renderStudioCanvas(stageCanvasRef.current, selectedPost, {
        scale: 1,
        screenMode: studio.screenMode,
        screenBg: studio.screenBg,
        screens: studio.uploadedImages[selectedPost.id] || [],
        panZoom: studio.panZoom[selectedPost.id] || { zoom: 1, panY: 0 },
      });
    }
  }, [studio, selectedPost]);

  const getThemeInfo = (id: string): Partial<StudioThemeInfo> =>
    themes.find((t) => t.id === id) || themes[0] || {};

  const filteredGallery = studio.posts.filter((p) => {
    if (studio.themeFilter !== 'all' && p.theme !== studio.themeFilter) return false;
    const slots = getSlotCountForLayout(p.theme, p.variant, p.id);
    if (studio.slotFilter === 'screens' && slots === 0) return false;
    if (studio.slotFilter === 'graphic' && slots > 0) return false;
    if (studio.slotFilter === 'company' && p.account !== 'company') return false;
    if (studio.slotFilter === 'personal' && p.account !== 'personal') return false;
    const q = studio.search.trim().toLowerCase();
    if (q && !`${p.title} ${p.headline} ${p.subline || ''} ${p.theme} ${p.caption || ''}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const filteredLeft = studio.posts.filter((p) => {
    if (studio.leftTheme !== 'all' && p.theme !== studio.leftTheme) return false;
    const q = studio.leftSearch.trim().toLowerCase();
    if (q && !`${p.title} ${p.headline} ${p.theme}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const selSlots = selectedPost
    ? getSlotCountForLayout(selectedPost.theme, selectedPost.variant, selectedPost.id)
    : 0;
  const selPz = (selectedPost && studio.panZoom[selectedPost.id]) || { zoom: 1, panY: 0 };
  const variants = (selectedPost && VARIANTS_BY_THEME[selectedPost.theme]) || [];

  return (
    <section id="studioView">
      {studio.subview === 'gallery' ? (
        <div className="studio-gallery-wrap" id="stGalleryPane">
          <div className="studio-ribbon">
            <div className="chip-group" id="stThemePills">
              <button
                className={`chip ${studio.themeFilter === 'all' ? 'active' : ''}`}
                onClick={() => onUpdateStudio({ themeFilter: 'all' })}
              >
                All ({studio.posts.length})
              </button>
              {themes.map((t) => (
                <button
                  key={t.id}
                  className={`chip ${studio.themeFilter === t.id ? 'active' : ''}`}
                  onClick={() => onUpdateStudio({ themeFilter: t.id })}
                >
                  <span className="theme-dot" style={{ background: t.dot }} />
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
            <select
              className="studio-select"
              id="stSlotFilter"
              value={studio.slotFilter}
              onChange={(e) => onUpdateStudio({ slotFilter: e.target.value })}
            >
              <option value="all">All Layouts ({studio.posts.length})</option>
              <option value="screens">Empty Screen Slots</option>
              <option value="graphic">3D Studio Art Only</option>
              <option value="company">Cikka Club Page</option>
              <option value="personal">Sujal Personal</option>
            </select>
          </div>

          <div className="studio-grid" id="stGalleryGrid">
            {!filteredGallery.length ? (
              <div className="empty-state">No studio templates match your filter.</div>
            ) : (
              filteredGallery.map((p) => {
                const t = getThemeInfo(p.theme);
                const slots = getSlotCountForLayout(p.theme, p.variant, p.id);
                const uploaded = (studio.uploadedImages[p.id] || []).filter(Boolean).length;
                const pfpSrc = p.account === 'personal' ? brand.sujalPfp : brand.cikkaPfp;
                return (
                  <article className="st-card" key={p.id}>
                    <div
                      className="st-preview"
                      onClick={() => onUpdateStudio({ selectedId: p.id, subview: 'editor' })}
                    >
                      <StudioThumb
                        post={p}
                        screenMode={studio.screenMode}
                        screenBg={studio.screenBg}
                        screens={studio.uploadedImages[p.id] || []}
                        panZoom={studio.panZoom[p.id] || { zoom: 1, panY: 0 }}
                      />
                      <div className="st-overlay">
                        <button
                          className="btn btn-sm btn-black"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateStudio({ selectedId: p.id, subview: 'editor' });
                          }}
                        >
                          Open Editor
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onExportPng(p, 2);
                          }}
                        >
                          2× PNG
                        </button>
                      </div>
                    </div>
                    <div className="st-body">
                      <div className="st-top">
                        <div className="st-title" title={p.title}>{p.title}</div>
                        {slots ? (
                          uploaded ? (
                            <span className="st-tag filled">{uploaded}/{slots} Filled</span>
                          ) : (
                            <span className="st-tag screen">{slots} Empty Screen{slots > 1 ? 's' : ''}</span>
                          )
                        ) : (
                          <span className="st-tag">3D Studio Art</span>
                        )}
                      </div>
                      <div className="st-meta">
                        <span>{t.name || p.theme}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                          {pfpSrc && (
                            <img
                              className={`mini-pfp ${p.account === 'company' ? 'company' : ''}`}
                              src={pfpSrc}
                              alt=""
                            />
                          )}
                          {p.account === 'personal' ? 'Sujal' : 'Cikka Club'}
                        </span>
                      </div>
                      <div className="st-actions">
                        <button
                          className="btn btn-sm btn-ghost"
                          onClick={() => onUpdateStudio({ selectedId: p.id, subview: 'editor' })}
                        >
                          Edit
                        </button>
                        <button className="btn btn-sm btn-ghost" onClick={() => onCopyCaption(p)}>
                          Caption
                        </button>
                        <button className="btn btn-sm btn-ghost" onClick={() => onExportPng(p, 2)}>
                          PNG
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="studio-editor-shell" id="stEditorPane">
          <aside className="st-rail-left">
            <div className="st-panel-head">
              <h3>Library (<span id="stLeftCount">{filteredLeft.length}</span>)</h3>
              <button className="btn btn-sm btn-ghost" id="stBtnDuplicate" onClick={() => onDuplicatePost(selectedPost)}>
                Duplicate
              </button>
            </div>
            <div className="st-left-filter">
              <select
                id="stLeftTheme"
                value={studio.leftTheme}
                onChange={(e) => onUpdateStudio({ leftTheme: e.target.value })}
              >
                <option value="all">All 6 Themes ({studio.posts.length})</option>
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <input
                type="text"
                id="stLeftSearch"
                placeholder="Filter 36 posts..."
                value={studio.leftSearch}
                onChange={(e) => onUpdateStudio({ leftSearch: e.target.value })}
              />
            </div>
            <div className="st-post-list" id="stLeftList">
              {filteredLeft.map((p, i) => {
                const t = getThemeInfo(p.theme);
                const slots = getSlotCountForLayout(p.theme, p.variant, p.id);
                return (
                  <div
                    key={p.id}
                    className={`st-list-item ${p.id === selectedPost?.id ? 'active' : ''}`}
                    onClick={() => onUpdateStudio({ selectedId: p.id })}
                  >
                    <div className="st-swatch" style={{ background: t.dot || '#18181b' }}>
                      {String(i + 1).padStart(2, '0')}
                    </div>
                    <div className="st-li-meta">
                      <div className="st-li-title">{p.title}</div>
                      <div className="st-li-sub">
                        {t.name || p.theme} · {slots ? `${slots} Screen${slots > 1 ? 's' : ''}` : '3D Art'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          <section className="st-stage-wrap">
            <div className="st-stage-bar" style={{ flexWrap: 'nowrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                <button
                  className="btn btn-sm btn-ghost"
                  id="stBtnBackGallery"
                  style={{ padding: '0 6px' }}
                  onClick={() => onUpdateStudio({ subview: 'gallery' })}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  Gallery
                </button>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: 170,
                  }}
                  id="stStageName"
                >
                  {selectedPost?.title || 'Post'}
                </span>
                <span className="st-tag" id="stStageDim">4:5</span>
                {selSlots > 0 && (
                  <span className="st-tag screen" id="stStageScreenBadge">
                    {selSlots} Empty Screen{selSlots > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <button className="btn btn-sm btn-ghost" onClick={() => selectedPost && onCopyCaption(selectedPost)}>
                  Caption
                </button>
                <button className="btn btn-sm" onClick={() => selectedPost && onExportPng(selectedPost, 1)}>
                  1×
                </button>
                <button className="btn btn-sm" onClick={() => selectedPost && onExportPng(selectedPost, 2)}>
                  2× HD
                </button>
                <button className="btn btn-sm btn-black" onClick={() => selectedPost && onPushToQueue(selectedPost)}>
                  Add to Queue
                </button>
              </div>
            </div>

            <div className="st-canvas-area">
              <div className="st-canvas-frame">
                <canvas ref={stageCanvasRef} id="stCanvas" width={1080} height={1350} />
              </div>
            </div>
          </section>

          {selectedPost && (
            <aside className="st-rail-right">
              <div className="st-panel-head">
                <h3>Design Inspector</h3>
                <button className="btn btn-sm btn-ghost" onClick={() => onResetOne(selectedPost)}>
                  Reset
                </button>
              </div>
              <div className="st-inspector-scroll">
                <div className="insp-section">
                  <div className="insp-label">Theme &amp; Layout</div>
                  <div className="field-row">
                    <div className="field">
                      <label>Visual Theme</label>
                      <select
                        value={selectedPost.theme}
                        onChange={(e) => {
                          const nextTheme = e.target.value;
                          const nextVariants = VARIANTS_BY_THEME[nextTheme] || [];
                          onUpdatePostField(selectedPost.id, {
                            theme: nextTheme,
                            variant: nextVariants[0]?.id || selectedPost.variant,
                          });
                        }}
                      >
                        {themes.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Variant</label>
                      <select
                        value={selectedPost.variant || ''}
                        onChange={(e) => onUpdatePostField(selectedPost.id, { variant: e.target.value })}
                      >
                        {variants.map((v) => (
                          <option key={v.id} value={v.id}>{v.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field-row" style={{ gridTemplateColumns: '1.45fr 1fr' }}>
                    <div className="field">
                      <label>Title</label>
                      <input
                        type="text"
                        value={selectedPost.title || ''}
                        onChange={(e) => onUpdatePostField(selectedPost.id, { title: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Account</label>
                      <select
                        value={selectedPost.account || 'company'}
                        onChange={(e) => onUpdatePostField(selectedPost.id, { account: e.target.value as AccountKey })}
                      >
                        <option value="company">Cikka Club</option>
                        <option value="personal">Sujal Personal</option>
                      </select>
                    </div>
                  </div>
                </div>

                {selSlots > 0 && (
                  <div className="insp-section" id="stScreenSlotsSection">
                    <div className="insp-label">
                      <span>App Screen Drop-Zones</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10 }}>
                        {selSlots} SLOT{selSlots > 1 ? 'S' : ''}
                      </span>
                    </div>
                    <div id="stScreenDropzones">
                      {Array.from({ length: selSlots }).map((_, idx) => {
                        const dataUrl = (studio.uploadedDataUrls[selectedPost.id] || [])[idx];
                        return (
                          <div className="dropzone" key={idx}>
                            {dataUrl ? (
                              <img src={dataUrl} alt={`Slot ${idx + 1}`} />
                            ) : (
                              <div className="dz-meta">
                                <strong>Screen {idx + 1}</strong>
                                <span>PNG / JPG app mockup</span>
                              </div>
                            )}
                            <div style={{ display: 'flex', gap: 4 }}>
                              <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                                Upload
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) onUploadScreen(selectedPost.id, idx, f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {dataUrl && (
                                <button
                                  className="btn btn-sm btn-ghost"
                                  onClick={() => onClearScreen(selectedPost.id, idx)}
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="field-row" style={{ marginTop: 8 }}>
                      <div className="field">
                        <label>Empty Tone</label>
                        <select
                          value={studio.screenBg}
                          onChange={(e) => onUpdateStudio({ screenBg: e.target.value })}
                        >
                          <option value="#F8FAFC">Pearl White</option>
                          <option value="#111218">Obsidian Dark</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Empty Style</label>
                        <select
                          value={studio.screenMode}
                          onChange={(e) => onUpdateStudio({ screenMode: e.target.value as 'guide' | 'blank' })}
                        >
                          <option value="guide">Slot Guide</option>
                          <option value="blank">Pure Blank</option>
                        </select>
                      </div>
                    </div>
                    <div className="range-row">
                      <span>Zoom</span>
                      <input
                        type="range"
                        min="0.8"
                        max="1.6"
                        step="0.02"
                        value={selPz.zoom}
                        onChange={(e) =>
                          onUpdateStudio({
                            panZoom: {
                              ...studio.panZoom,
                              [selectedPost.id]: { ...selPz, zoom: Number(e.target.value) },
                            },
                          })
                        }
                      />
                      <span>Pan</span>
                      <input
                        type="range"
                        min="-1"
                        max="1"
                        step="0.05"
                        value={selPz.panY}
                        onChange={(e) =>
                          onUpdateStudio({
                            panZoom: {
                              ...studio.panZoom,
                              [selectedPost.id]: { ...selPz, panY: Number(e.target.value) },
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                )}

                <div className="insp-section">
                  <div className="insp-label">Copy Layers</div>
                  <div className="field">
                    <label>Top Brand / Kicker</label>
                    <input
                      type="text"
                      value={selectedPost.kicker || ''}
                      onChange={(e) => onUpdatePostField(selectedPost.id, { kicker: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Headline</label>
                    <textarea
                      style={{ minHeight: 60 }}
                      value={selectedPost.headline || ''}
                      onChange={(e) => onUpdatePostField(selectedPost.id, { headline: e.target.value })}
                    />
                    <div className="hint">
                      Use <code>*word*</code> accent, <code>~word~</code> strike, or <code>[Tag]</code> badge.
                    </div>
                  </div>

                  {selectedPost.theme !== 'budgeta' && selectedPost.theme !== 'payno' && (
                    <>
                      <div className="field">
                        <label>Subheadline</label>
                        <textarea
                          style={{ minHeight: 54 }}
                          value={selectedPost.subline || ''}
                          onChange={(e) => onUpdatePostField(selectedPost.id, { subline: e.target.value })}
                        />
                      </div>
                      <div className="field-row">
                        <div className="field">
                          <label>Pill / Swipe</label>
                          <input
                            type="text"
                            value={selectedPost.cta || ''}
                            onChange={(e) => onUpdatePostField(selectedPost.id, { cta: e.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label>Footer</label>
                          <input
                            type="text"
                            value={selectedPost.footerLeft || ''}
                            onChange={(e) => onUpdatePostField(selectedPost.id, { footerLeft: e.target.value })}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {selectedPost.theme === 'budgeta' && (
                    <div>
                      <div className="field">
                        <label>Violet Card Title</label>
                        <input
                          type="text"
                          value={selectedPost.card1Title || ''}
                          onChange={(e) => onUpdatePostField(selectedPost.id, { card1Title: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Violet Card Copy</label>
                        <textarea
                          style={{ minHeight: 58 }}
                          value={selectedPost.card1Body || ''}
                          onChange={(e) => onUpdatePostField(selectedPost.id, { card1Body: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Alabaster Card Title</label>
                        <input
                          type="text"
                          value={selectedPost.card2Title || ''}
                          onChange={(e) => onUpdatePostField(selectedPost.id, { card2Title: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>Alabaster Card Copy</label>
                        <textarea
                          style={{ minHeight: 58 }}
                          value={selectedPost.card2Body || ''}
                          onChange={(e) => onUpdatePostField(selectedPost.id, { card2Body: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {selectedPost.theme === 'payno' && (
                    <div>
                      <div className="field-row">
                        <div className="field">
                          <label>Left Top</label>
                          <input
                            type="text"
                            value={selectedPost.sideLeftTop || ''}
                            onChange={(e) => onUpdatePostField(selectedPost.id, { sideLeftTop: e.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label>Left (*Italic*)</label>
                          <input
                            type="text"
                            value={selectedPost.sideLeftBot || ''}
                            onChange={(e) => onUpdatePostField(selectedPost.id, { sideLeftBot: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="field-row">
                        <div className="field">
                          <label>Right Top</label>
                          <input
                            type="text"
                            value={selectedPost.sideRightTop || ''}
                            onChange={(e) => onUpdatePostField(selectedPost.id, { sideRightTop: e.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label>Right (*Italic*)</label>
                          <input
                            type="text"
                            value={selectedPost.sideRightBot || ''}
                            onChange={(e) => onUpdatePostField(selectedPost.id, { sideRightBot: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="insp-section">
                  <div className="insp-label">
                    <span>LinkedIn Caption</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 10 }}>
                      {(selectedPost.caption || '').length} chars
                    </span>
                  </div>
                  <div className="field">
                    <textarea
                      style={{ minHeight: 130 }}
                      value={selectedPost.caption || ''}
                      onChange={(e) => onUpdatePostField(selectedPost.id, { caption: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-sm" style={{ flex: 1 }} onClick={onExportBackup}>
                      Backup JSON
                    </button>
                    <button className="btn btn-sm" style={{ flex: 1 }} onClick={onResetAll}>
                      Reset All 36
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </section>
  );
}
