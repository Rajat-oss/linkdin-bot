import Avatar from '../components/Avatar';
import PosterCanvas from '../components/PosterCanvas';
import {
  ACCOUNTS,
  addDaysIso,
  formatDayTabShort,
  formatIstPretty,
} from '../constants';
import type { FilterState, PublicEnv, QueueData, QueuePost, WorkspaceView } from '../types';

interface QueuePageProps {
  view: WorkspaceView;
  queue: QueueData;
  filteredPosts: QueuePost[];
  filters: FilterState;
  env: PublicEnv;
  onSetFilter: <K extends keyof FilterState>(key: K, val: FilterState[K]) => void;
  onShiftStartDate: (newDate: string) => void;
  onToggleConfirm: (post: QueuePost) => void;
  onEditPost: (post: QueuePost) => void;
  onCopyPost: (post: QueuePost) => void;
  onDownloadPng: (post: QueuePost) => void;
  onPublishNow: (post: QueuePost) => void;
}

export default function QueuePage({
  view,
  queue,
  filteredPosts,
  filters,
  env,
  onSetFilter,
  onShiftStartDate,
  onToggleConfirm,
  onEditPost,
  onCopyPost,
  onDownloadPng,
  onPublishNow,
}: QueuePageProps) {
  const posts = queue?.posts || [];
  const confirmed = posts.filter((p) => p.status === 'confirmed' || p.status === 'posted');
  const pct = posts.length ? Math.round((confirmed.length / posts.length) * 100) : 0;
  const personal = posts.filter((p) => p.account === 'personal');
  const company = posts.filter((p) => p.account === 'company');
  const nextPost = posts
    .filter((p) => p.status === 'confirmed' || p.status === 'draft')
    .slice()
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];

  const startDate = queue?.startDate || '2026-12-26';

  return (
    <div id="mainViewsWrap">
      <section className="metric-strip" id="kpiGrid">
        <div className="metric-cell">
          <div className="metric-top">
            <span>Confirmed</span>
            <span style={{ fontFamily: 'var(--mono)' }}>{pct}%</span>
          </div>
          <div className="metric-val">
            {confirmed.length} <small>/ {posts.length}</small>
          </div>
          <div className="metric-progress">
            <div className="metric-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="metric-cell">
          <div className="metric-top">
            <span>Personal</span>
            <a className="metric-link" href={ACCOUNTS.personal.url} target="_blank" rel="noreferrer">
              /in/schoubisa ↗
            </a>
          </div>
          <div className="metric-val">
            {personal.length} <small>posts</small>
          </div>
          <div className="metric-sub">2 / 30h · 1 Spicy Fact + 1 Cikka Hype</div>
        </div>

        <div className="metric-cell">
          <div className="metric-top">
            <span>Company</span>
            <a className="metric-link" href={ACCOUNTS.company.url} target="_blank" rel="noreferrer">
              /cikkaclub ↗
            </a>
          </div>
          <div className="metric-val">
            {company.length} <small>posts</small>
          </div>
          <div className="metric-sub">5 / 2 days · {company.filter((p) => p.hasPhoto).length} visuals (every 3rd)</div>
        </div>

        <div className="metric-cell">
          <div className="metric-top">
            <span>Next Slot</span>
            <span className={`pill ${nextPost?.status === 'confirmed' ? 'confirmed' : ''}`}>
              {nextPost ? nextPost.status : 'empty'}
            </span>
          </div>
          <div className="metric-val" style={{ fontSize: 15, lineHeight: 1.35 }}>
            {nextPost ? formatIstPretty(nextPost.scheduledAt) : 'None'}
          </div>
          <div className="metric-sub">{nextPost ? nextPost.theme : 'Add posts'}</div>
        </div>
      </section>

      <section className="day-bar">
        <div className="day-tabs" id="dayStrip">
          <button
            className={`day-tab ${filters.day === 'all' ? 'active' : ''}`}
            onClick={() => onSetFilter('day', 'all')}
          >
            <span>All 7 Days</span>
            <span className="day-tab-n">{posts.length}</span>
          </button>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => {
            const dp = posts.filter((p) => Number(p.day) === d);
            return (
              <button
                key={d}
                className={`day-tab ${Number(filters.day) === d ? 'active' : ''}`}
                onClick={() => onSetFilter('day', String(d))}
              >
                <span>{formatDayTabShort(addDaysIso(startDate, d - 1))}</span>
                <span className="day-tab-n">{dp.length}</span>
              </button>
            );
          })}
        </div>
        <label className="date-inline" title="Change Day 1 start date (auto-shifts all 7 days)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <input
            type="date"
            id="startDateInput"
            value={startDate}
            onChange={(e) => {
              if (e.target.value) onShiftStartDate(e.target.value);
            }}
          />
        </label>
      </section>

      <section className="filter-row">
        <div className="chip-group" id="statusFilter">
          {([
            ['all', 'All'],
            ['draft', 'Draft'],
            ['confirmed', 'Confirmed'],
            ['photo', 'With Visual'],
            ['text', 'Text Only'],
          ] as [FilterState['status'], string][]).map(([val, label]) => (
            <button
              key={val}
              className={`chip ${filters.status === val ? 'active' : ''}`}
              onClick={() => onSetFilter('status', val)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="chip-group" id="accountFilter">
          {([
            ['all', 'All Accounts'],
            ['personal', 'Sujal'],
            ['company', 'Cikka Club'],
          ] as [FilterState['account'], string][]).map(([val, label]) => (
            <button
              key={val}
              className={`chip ${filters.account === val ? 'active' : ''}`}
              onClick={() => onSetFilter('account', val)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section id="workspace">
        {view === 'gallery' && (() => {
          const photoPosts = filteredPosts.filter((p) => p.hasPhoto);
          if (!photoPosts.length) return <div className="empty-state">No visual posts match this filter.</div>;
          return (
            <div className="visuals-grid">
              {photoPosts.map((p) => {
                const acc = ACCOUNTS[p.account] || ACCOUNTS.personal;
                return (
                  <div className="visual-card" key={p.id}>
                    <div className="visual-meta">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <Avatar accountKey={p.account} style={{ width: 26, height: 26 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {acc.name}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--ink-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.theme}
                          </div>
                        </div>
                      </div>
                      <span className={`pill ${p.status}`}>{p.status}</span>
                    </div>
                    {p.studioImageAsset ? (
                      <img
                        src={p.studioImageAsset}
                        alt={p.theme}
                        style={{ width: '100%', borderRadius: 7, border: '1px solid var(--border)', display: 'block' }}
                      />
                    ) : (
                      <PosterCanvas post={p} />
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <div style={{ display: 'flex', gap: 3 }}>
                        <button className="btn btn-sm btn-ghost" onClick={() => onEditPost(p)}>Edit</button>
                        {!p.studioImageAsset && (
                          <button className="btn btn-sm btn-ghost" onClick={() => onDownloadPng(p)}>PNG</button>
                        )}
                      </div>
                      <button
                        className={`btn btn-sm ${p.status === 'confirmed' ? 'btn-subtle' : 'btn-black'}`}
                        disabled={p.status === 'posted'}
                        onClick={() => onToggleConfirm(p)}
                      >
                        {p.status === 'posted' ? 'Posted ✓' : p.status === 'confirmed' ? 'Confirmed ✓' : 'Confirm'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {view === 'table' && (
          !filteredPosts.length ? (
            <div className="empty-state">No posts match this filter.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Schedule (IST)</th>
                    <th>Account</th>
                    <th>Topic</th>
                    <th>Visual</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.map((p) => {
                    const acc = ACCOUNTS[p.account] || ACCOUNTS.personal;
                    return (
                      <tr key={p.id}>
                        <td style={{ fontFamily: 'var(--mono)', fontWeight: 600, color: 'var(--ink-3)' }}>D{p.day}</td>
                        <td style={{ fontFamily: 'var(--mono)', fontSize: 11.5 }}>{formatIstPretty(p.scheduledAt)}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Avatar accountKey={p.account} style={{ width: 24, height: 24 }} />
                            <span style={{ fontWeight: 500 }}>{acc.name}</span>
                          </div>
                        </td>
                        <td>{p.theme}</td>
                        <td>
                          {p.hasPhoto ? (
                            <span className="pill">3D PNG</span>
                          ) : (
                            <span style={{ color: 'var(--ink-4)', fontSize: 11.5 }}>Text</span>
                          )}
                        </td>
                        <td><span className={`pill ${p.status}`}>{p.status}</span></td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button className="btn btn-sm btn-ghost" onClick={() => onEditPost(p)}>Edit</button>
                          <button
                            className={`btn btn-sm ${p.status === 'confirmed' ? 'btn-subtle' : 'btn-black'}`}
                            disabled={p.status === 'posted'}
                            onClick={() => onToggleConfirm(p)}
                          >
                            {p.status === 'posted' ? 'Posted' : p.status === 'confirmed' ? 'Confirmed' : 'Confirm'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {view === 'feed' && (
          !filteredPosts.length ? (
            <div className="empty-state">No posts match this filter.</div>
          ) : (
            <div className="posts-grid">
              {filteredPosts.map((p) => {
                const acc = ACCOUNTS[p.account] || ACCOUNTS.personal;
                const chars = (p.content || '').length;
                const isConfirmed = p.status === 'confirmed';
                return (
                  <article className={`post-card ${isConfirmed ? 'confirmed' : ''}`} key={p.id}>
                    <div className="post-head">
                      <div className="post-author">
                        <Avatar accountKey={p.account} />
                        <div>
                          <div className="author-name">
                            {acc.name} <span className="author-handle">@{acc.handle}</span>
                          </div>
                          <div className="post-time">{formatIstPretty(p.scheduledAt)} IST</div>
                        </div>
                      </div>
                      <div className="badge-row">
                        {p.hasPhoto && <span className="pill">3D PNG</span>}
                        <span className={`pill ${p.status}`}>{p.status}</span>
                      </div>
                    </div>

                    <div className="post-meta-strip">
                      <span className="post-theme">{p.theme}</span>
                      <span>{p.slotLabel}</span>
                    </div>

                    <div className="post-body">
                      <div className="post-copy">{p.content}</div>
                      <div className="post-stats">
                        <span>{chars} chars</span>
                        <span>{p.id}</span>
                      </div>
                      {p.hasPhoto && (
                        p.studioImageAsset ? (
                          <div className="visual-stage">
                            <img src={p.studioImageAsset} alt={p.theme} />
                          </div>
                        ) : (
                          <div className="visual-stage">
                            <PosterCanvas post={p} />
                          </div>
                        )
                      )}
                      {p.lastError && <div className="error-banner">{p.lastError}</div>}
                      {p.linkedinPostUrn && (
                        <div style={{ marginTop: 8, fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-3)' }}>
                          URN: {p.linkedinPostUrn}
                        </div>
                      )}
                    </div>

                    <div className="post-foot">
                      <div className="foot-group">
                        <button
                          className={`btn btn-sm ${isConfirmed ? 'btn-subtle' : 'btn-black'}`}
                          disabled={p.status === 'posted'}
                          onClick={() => onToggleConfirm(p)}
                        >
                          {p.status === 'posted' ? 'Posted ✓' : isConfirmed ? 'Confirmed ✓' : 'Confirm'}
                        </button>
                        <button className="btn btn-sm btn-ghost" onClick={() => onEditPost(p)}>Edit</button>
                        <button className="btn btn-sm btn-ghost" onClick={() => onCopyPost(p)}>Copy</button>
                      </div>
                      <div className="foot-group">
                        {p.hasPhoto && !p.studioImageAsset && (
                          <button className="btn btn-sm btn-ghost" onClick={() => onDownloadPng(p)}>PNG</button>
                        )}
                        <button
                          className="btn btn-sm btn-ghost"
                          disabled={p.status === 'posted'}
                          onClick={() => onPublishNow(p)}
                        >
                          {env.dryRun ? 'Test' : 'Post Now'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        )}
      </section>
    </div>
  );
}
