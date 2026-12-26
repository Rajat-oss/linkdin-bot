import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, apiFetch } from './api';
import PostEditorModal from './components/PostEditorModal';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import {
  RAIL_KEY,
  STUDIO_STORAGE_KEY,
  addDaysIso,
  drawPosterToCanvas,
  renderStudioCanvas,
} from './constants';
import AuthPage from './pages/AuthPage';
import ManualPostPage from './pages/ManualPostPage';
import QueuePage from './pages/QueuePage';
import SettingsPage from './pages/SettingsPage';
import StudioPage from './pages/StudioPage';
import type {
  FilterState,
  PublicEnv,
  QueueData,
  QueuePost,
  StudioPost,
  StudioState,
} from './types';

function loadInitialStudioPosts(): StudioPost[] {
  try {
    const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed as StudioPost[];
    }
  } catch {
    // ignore
  }
  return structuredClone(window.CIKKASTUDIO_POSTS || []);
}

export default function App() {
  const [assetsReady, setAssetsReady] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<{ email: string } | null>(null);

  const [connected, setConnected] = useState(false);
  const [schedulerRunning, setSchedulerRunning] = useState(false);
  const [env, setEnv] = useState<PublicEnv>({ dryRun: true, personalReady: false, companyReady: false });
  const [queue, setQueue] = useState<QueueData>({ startDate: '2026-12-26', posts: [], logs: [] });

  const startsInStudio =
    typeof window !== 'undefined' &&
    (window.location.pathname.toLowerCase().includes('studio') || window.location.hash === '#studio');

  const [filters, setFilters] = useState<FilterState>({
    day: 'all',
    account: 'all',
    status: 'all',
    view: startsInStudio ? 'studio' : 'feed',
    search: '',
  });

  const [studio, setStudio] = useState<StudioState>(() => {
    const initialPosts = loadInitialStudioPosts();
    return {
      subview: 'gallery',
      themeFilter: 'all',
      slotFilter: 'all',
      search: '',
      leftTheme: 'all',
      leftSearch: '',
      screenMode: 'guide',
      screenBg: '#F8FAFC',
      posts: initialPosts,
      selectedId: initialPosts[0]?.id || null,
      uploadedImages: {},
      uploadedDataUrls: {},
      panZoom: {},
    };
  });

  const [editorState, setEditorState] = useState<{
    open: boolean;
    post: QueuePost | null;
    isNew: boolean;
  }>({ open: false, post: null, isNew: false });

  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | undefined>(undefined);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 2600);
  }, []);

  const syncFromBackend = useCallback(async () => {
    try {
      const state = await apiFetch<{
        connected: boolean;
        schedulerRunning: boolean;
        env: PublicEnv;
        queue: QueueData;
      }>('/api/state');
      setConnected(true);
      setSchedulerRunning(Boolean(state.schedulerRunning));
      setEnv(state.env || { dryRun: true });
      setQueue(state.queue || { startDate: '2026-12-26', posts: [], logs: [] });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
      }
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem(RAIL_KEY) === '1') {
        document.body.classList.add('rail-collapsed');
      }
    } catch {
      // ignore
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        const next = !document.body.classList.contains('rail-collapsed');
        document.body.classList.toggle('rail-collapsed', next);
        try {
          localStorage.setItem(RAIL_KEY, next ? '1' : '0');
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (window.CIKKABRAND_READY) await window.CIKKABRAND_READY;
      if (window.CIKKASTUDIO_3D_READY) await window.CIKKASTUDIO_3D_READY;
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      if (cancelled) return;
      setAssetsReady(true);

      try {
        const me = await apiFetch<{ authenticated: boolean; user: { email: string } }>('/api/auth/me');
        if (!cancelled && me.authenticated) {
          setUser(me.user);
          await syncFromBackend();
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [syncFromBackend]);

  useEffect(() => {
    if (!user) return;
    const id = window.setInterval(() => {
      syncFromBackend();
    }, 15000);
    return () => window.clearInterval(id);
  }, [user, syncFromBackend]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(studio.posts));
    } catch {
      // ignore
    }
  }, [studio.posts]);

  const toggleCollapse = () => {
    const next = !document.body.classList.contains('rail-collapsed');
    document.body.classList.toggle('rail-collapsed', next);
    try {
      localStorage.setItem(RAIL_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const filteredPosts = useMemo(() => {
    const q = (filters.search || '').trim().toLowerCase();
    return (queue.posts || [])
      .filter((p) => {
        if (filters.day !== 'all' && Number(p.day) !== Number(filters.day)) return false;
        if (filters.account !== 'all' && p.account !== filters.account) return false;
        if (filters.status === 'draft' && p.status !== 'draft') return false;
        if (filters.status === 'confirmed' && p.status !== 'confirmed') return false;
        if (filters.status === 'photo' && !p.hasPhoto) return false;
        if (filters.status === 'text' && p.hasPhoto) return false;
        if (q && !`${p.theme} ${p.content} ${p.id} ${p.account}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  }, [queue.posts, filters]);

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST', body: '{}' });
    } catch {
      // ignore
    }
    setUser(null);
    setConnected(false);
  };

  const handleToggleScheduler = async () => {
    if (!connected) {
      setFilters((f) => ({ ...f, view: 'settings' }));
      return;
    }
    try {
      const res = await apiFetch<{ schedulerRunning: boolean; state: { queue: QueueData } }>('/api/bot/toggle', {
        method: 'POST',
        body: JSON.stringify({ enabled: !schedulerRunning }),
      });
      setSchedulerRunning(res.schedulerRunning);
      setQueue(res.state.queue);
      showToast(res.schedulerRunning ? 'Scheduler started' : 'Scheduler paused');
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleRunTick = async () => {
    try {
      const res = await apiFetch<{ result: { dueCount: number }; state: { queue: QueueData } }>('/api/bot/tick', {
        method: 'POST',
        body: '{}',
      });
      setQueue(res.state.queue);
      showToast(`Checked queue (${res.result.dueCount} due)`);
    } catch (err) {
      showToast(`Check failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleSaveSettings = async (payload: Record<string, unknown>) => {
    try {
      const res = await apiFetch<{ state: { env: PublicEnv; queue: QueueData } }>('/api/bot/settings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setEnv(res.state.env);
      setQueue(res.state.queue);
      showToast('Saved LinkedIn settings to .env');
    } catch (err) {
      showToast(`Save failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleVerifyToken = async () => {
    try {
      const res = await apiFetch<{
        profile: { name?: string; personUrn?: string };
        state: { env: PublicEnv; queue: QueueData };
      }>('/api/bot/verify-token', { method: 'POST', body: '{}' });
      setEnv(res.state.env);
      setQueue(res.state.queue);
      showToast(`Verified: ${res.profile.name || res.profile.personUrn}`);
    } catch (err) {
      showToast(`Verification failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  // Images are drawn in the browser, so save them before the server needs them.
  // JPEG keeps uploads under Vercel's request size limit.
  const uploadPoster = async (post: QueuePost) => {
    if (!post.hasPhoto || post.studioImageAsset) return;
    const c = document.createElement('canvas');
    drawPosterToCanvas(c, post);
    await apiFetch(`/api/posts/${encodeURIComponent(post.id)}/image`, {
      method: 'POST',
      body: JSON.stringify({ dataUrl: c.toDataURL('image/jpeg', 0.92) }),
    });
  };

  const handleToggleConfirm = async (post: QueuePost) => {
    if (post.status === 'posted') return;
    const next = post.status === 'confirmed' ? 'draft' : 'confirmed';
    try {
      if (next === 'confirmed') await uploadPoster(post);
      const res = await apiFetch<{ state: { queue: QueueData } }>(`/api/posts/${encodeURIComponent(post.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ status: next }),
      });
      setQueue(res.state.queue);
      showToast(next === 'confirmed' ? `Confirmed ${post.id}` : `Moved ${post.id} to Draft`);
    } catch (err) {
      showToast(`Update failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleConfirmVisible = async () => {
    const visible = filteredPosts.filter((p) => p.status !== 'posted' && p.status !== 'confirmed');
    if (!visible.length) {
      showToast('All visible posts are already confirmed');
      return;
    }
    try {
      let latestQueue = queue;
      for (const p of visible) {
        await uploadPoster(p);
        const res = await apiFetch<{ state: { queue: QueueData } }>(`/api/posts/${encodeURIComponent(p.id)}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'confirmed' }),
        });
        latestQueue = res.state.queue;
      }
      setQueue(latestQueue);
      showToast(`Confirmed ${visible.length} posts`);
    } catch (err) {
      showToast(`Confirm failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handlePublishNow = async (post: QueuePost) => {
    if (!env.dryRun && !window.confirm(`Publish ${post.id} to LinkedIn now?`)) return;
    try {
      await uploadPoster(post);
      const res = await apiFetch<{
        outcome: { result: { dryRun: boolean } };
        state: { queue: QueueData };
      }>(`/api/posts/${encodeURIComponent(post.id)}/publish-now`, {
        method: 'POST',
        body: JSON.stringify({ bypassConfirmation: true }),
      });
      setQueue(res.state.queue);
      showToast(
        res.outcome.result.dryRun
          ? `Dry-run simulated ${post.id}`
          : `Published ${post.id} live to LinkedIn`
      );
    } catch (err) {
      showToast(`Publish failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      await syncFromBackend();
    }
  };

  const handleSyncPngs = async () => {
    const photoPosts = (queue.posts || []).filter((p) => p.hasPhoto && !p.studioImageAsset);
    try {
      for (const p of photoPosts) {
        await uploadPoster(p);
      }
      await syncFromBackend();
      showToast(`Synced ${photoPosts.length} minimal PNGs to server/assets/`);
    } catch (err) {
      showToast(`Sync failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDownloadPostPng = (post: QueuePost, existingCanvas?: HTMLCanvasElement | null) => {
    const c = existingCanvas || document.createElement('canvas');
    if (!existingCanvas) drawPosterToCanvas(c, post);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${post.id || 'cikka-post'}.png`;
    a.click();
    showToast(`Downloaded ${a.download}`);
  };

  const handleSaveEditor = async (payload: Partial<QueuePost>, canvasEl: HTMLCanvasElement | null) => {
    try {
      if (editorState.isNew) {
        const res = await apiFetch<{ post: QueuePost }>('/api/posts', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const created = res.post;
        if (created.hasPhoto && canvasEl) {
          drawPosterToCanvas(canvasEl, created);
          await apiFetch(`/api/posts/${encodeURIComponent(created.id)}/image`, {
            method: 'POST',
            body: JSON.stringify({ dataUrl: canvasEl.toDataURL('image/jpeg', 0.92) }),
          });
        }
        await syncFromBackend();
        showToast(`Created ${created.id}`);
      } else if (editorState.post) {
        const postId = editorState.post.id;
        await apiFetch(`/api/posts/${encodeURIComponent(postId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        if (payload.hasPhoto && !editorState.post.studioImageAsset && canvasEl) {
          drawPosterToCanvas(canvasEl, { ...editorState.post, ...payload });
          await apiFetch(`/api/posts/${encodeURIComponent(postId)}/image`, {
            method: 'POST',
            body: JSON.stringify({ dataUrl: canvasEl.toDataURL('image/jpeg', 0.92) }),
          });
        }
        await syncFromBackend();
        showToast(`Saved ${postId}`);
      }
      setEditorState({ open: false, post: null, isNew: false });
    } catch (err) {
      showToast(`Save failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm(`Delete ${postId}?`)) return;
    try {
      const res = await apiFetch<{ state: { queue: QueueData } }>(`/api/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
      });
      setQueue(res.state.queue);
      setEditorState({ open: false, post: null, isNew: false });
      showToast(`Deleted ${postId}`);
    } catch (err) {
      showToast(`Delete failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleShiftStartDate = async (newDate: string) => {
    try {
      const res = await apiFetch<{ state: { queue: QueueData } }>('/api/schedule/shift', {
        method: 'POST',
        body: JSON.stringify({ startDate: newDate }),
      });
      setQueue(res.state.queue);
      showToast(`Shifted 7-day window to ${newDate}`);
    } catch (err) {
      showToast(`Shift failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleResetTemplates = async () => {
    if (!window.confirm('Reset all posts back to defaults?')) return;
    try {
      const res = await apiFetch<{ state: { queue: QueueData } }>('/api/schedule/reset', {
        method: 'POST',
        body: JSON.stringify({ startDate: queue.startDate || '2026-12-26' }),
      });
      setQueue(res.state.queue);
      showToast('Reset 7-day templates');
    } catch (err) {
      showToast(`Reset failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const res = await apiFetch<{ state: { queue: QueueData } }>('/api/queue/import', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      setQueue(res.state.queue);
      showToast(`Imported ${parsed.posts.length} posts`);
    } catch (err) {
      showToast(`Import failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(queue, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cikka-linkedin-queue.json';
    a.click();
    showToast('Exported queue JSON');
  };

  const updateStudio = (patch: Partial<StudioState>) => setStudio((s) => ({ ...s, ...patch }));

  const updateStudioPostField = (postId: string, patch: Partial<StudioPost>) => {
    setStudio((s) => ({
      ...s,
      posts: s.posts.map((p) => (p.id === postId ? { ...p, ...patch } : p)),
    }));
  };

  const handleUploadScreen = (postId: string, slotIdx: number, file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = String(ev.target?.result || '');
      const img = new Image();
      img.onload = () => {
        setStudio((s) => {
          const prevImgs = [...(s.uploadedImages[postId] || [])];
          const prevUrls = [...(s.uploadedDataUrls[postId] || [])];
          prevImgs[slotIdx] = img;
          prevUrls[slotIdx] = dataUrl;
          return {
            ...s,
            uploadedImages: { ...s.uploadedImages, [postId]: prevImgs },
            uploadedDataUrls: { ...s.uploadedDataUrls, [postId]: prevUrls },
          };
        });
        showToast(`Loaded screen ${slotIdx + 1}`);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleClearScreen = (postId: string, slotIdx: number) => {
    setStudio((s) => {
      const prevImgs = [...(s.uploadedImages[postId] || [])];
      const prevUrls = [...(s.uploadedDataUrls[postId] || [])];
      prevImgs[slotIdx] = null;
      prevUrls[slotIdx] = null;
      return {
        ...s,
        uploadedImages: { ...s.uploadedImages, [postId]: prevImgs },
        uploadedDataUrls: { ...s.uploadedDataUrls, [postId]: prevUrls },
      };
    });
  };

  const handleExportStudioPng = (post: StudioPost, scale = 2) => {
    const c = document.createElement('canvas');
    renderStudioCanvas(c, post, {
      scale,
      screenMode: studio.screenMode,
      screenBg: studio.screenBg,
      screens: studio.uploadedImages[post.id] || [],
      panZoom: studio.panZoom[post.id] || { zoom: 1, panY: 0 },
    });
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${post.id}-${scale}x.png`;
    a.click();
    showToast(`Exported ${a.download}`);
  };

  const handlePushStudioToQueue = async (post: StudioPost) => {
    try {
      const c = document.createElement('canvas');
      renderStudioCanvas(c, post, {
        scale: 2,
        screenMode: studio.screenMode,
        screenBg: studio.screenBg,
        screens: studio.uploadedImages[post.id] || [],
        panZoom: studio.panZoom[post.id] || { zoom: 1, panY: 0 },
      });
      const dataUrl = c.toDataURL('image/jpeg', 0.92);
      const res = await apiFetch<{ state: { queue: QueueData } }>('/api/studio/push-to-queue', {
        method: 'POST',
        body: JSON.stringify({
          account: post.account || 'company',
          theme: post.title,
          content: post.caption || post.headline,
          dataUrl,
        }),
      });
      setQueue(res.state.queue);
      showToast(`Pushed "${post.title}" to Queue`);
    } catch (err) {
      showToast(`Push failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  if (!assetsReady || !authChecked) {
    return (
      <div style={{ padding: 40, fontFamily: 'Inter, sans-serif', color: '#71717a', fontSize: 13 }}>
        Loading Cikka Club Workspace &amp; 3D Studio Engine...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        onSuccess={async (loggedInUser) => {
          setUser(loggedInUser);
          await syncFromBackend();
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        view={filters.view}
        onNavigate={(v) => setFilters((f) => ({ ...f, view: v }))}
        posts={queue.posts || []}
        studioCount={studio.posts.length}
        accountFilter={filters.account}
        onToggleAccount={(k) => {
          setFilters((f) => ({
            ...f,
            account: f.account === k ? 'all' : k,
            view: f.view === 'settings' || f.view === 'studio' ? 'feed' : f.view,
          }));
        }}
        connected={connected}
        schedulerRunning={schedulerRunning}
        env={env}
        userEmail={user.email}
        onToggleScheduler={handleToggleScheduler}
        onToggleCollapse={toggleCollapse}
        onBrandHome={() => setFilters((f) => ({ ...f, view: 'feed' }))}
        onLogout={handleLogout}
      />

      <div className="main-area">
        <Topbar
          view={filters.view}
          studioSubview={studio.subview}
          studioScreenMode={studio.screenMode}
          search={filters.search}
          onSearchChange={(v) => setFilters((f) => ({ ...f, search: v }))}
          studioSearch={studio.search}
          onStudioSearchChange={(v) => updateStudio({ search: v })}
          onToggleCollapse={toggleCollapse}
          onSyncPngs={handleSyncPngs}
          onNewPost={() => {
            const d = filters.day === 'all' ? 1 : Number(filters.day);
            const acc = filters.account === 'company' ? 'company' : 'personal';
            const dateStr = addDaysIso(queue.startDate || '2026-12-26', d - 1);
            setEditorState({
              open: true,
              isNew: true,
              post: {
                id: 'new',
                status: 'draft',
                account: acc,
                day: d,
                theme: '',
                scheduledAt: `${dateStr}T09:30:00+05:30`,
                content: '',
                hasPhoto: false,
                visual: {},
              },
            });
          }}
          onConfirmVisible={handleConfirmVisible}
          onSetStudioSubview={(subview) => updateStudio({ subview })}
          onSetStudioScreenMode={(screenMode) => updateStudio({ screenMode })}
          onNewStudioPost={() => {
            const base = structuredClone(
              (window.CIKKASTUDIO_POSTS && window.CIKKASTUDIO_POSTS[12]) || studio.posts[0]
            );
            base.id = `custom-${Date.now().toString(36)}`;
            base.title = 'Custom Cikka Post';
            setStudio((s) => ({
              ...s,
              posts: [base, ...s.posts],
              selectedId: base.id,
              subview: 'editor',
            }));
            showToast('Created custom post in Studio');
          }}
          onExportJson={handleExportJson}
        />

        <main className={`content ${filters.view === 'studio' ? 'studio-edge' : ''}`} id="mainContent">
          {filters.view !== 'studio' && filters.view !== 'settings' && filters.view !== 'manual' && (
            <QueuePage
              view={filters.view}
              queue={queue}
              filteredPosts={filteredPosts}
              filters={filters}
              env={env}
              onSetFilter={(key, val) => setFilters((f) => ({ ...f, [key]: val }))}
              onShiftStartDate={handleShiftStartDate}
              onToggleConfirm={handleToggleConfirm}
              onEditPost={(p) => setEditorState({ open: true, isNew: false, post: p })}
              onCopyPost={async (p) => {
                await navigator.clipboard.writeText(p.content || '');
                showToast(`Copied "${p.theme}"`);
              }}
              onDownloadPng={(p) => handleDownloadPostPng(p)}
              onPublishNow={handlePublishNow}
            />
          )}

          {filters.view === 'studio' && (
            <StudioPage
              studio={studio}
              onUpdateStudio={updateStudio}
              onUpdatePostField={updateStudioPostField}
              onUploadScreen={handleUploadScreen}
              onClearScreen={handleClearScreen}
              onDuplicatePost={(post) => {
                if (!post) return;
                const copy = structuredClone(post);
                copy.id = `dup-${Date.now().toString(36)}`;
                copy.title = `${post.title} (Copy)`;
                setStudio((s) => ({ ...s, posts: [copy, ...s.posts], selectedId: copy.id }));
                showToast(`Duplicated "${copy.title}"`);
              }}
              onResetOne={(post) => {
                const orig = (window.CIKKASTUDIO_POSTS || []).find((x) => x.id === post.id);
                if (!orig) return showToast('Custom post has no default template.');
                setStudio((s) => ({
                  ...s,
                  posts: s.posts.map((p) => (p.id === post.id ? structuredClone(orig) : p)),
                }));
                showToast(`Reset "${orig.title}"`);
              }}
              onResetAll={() => {
                if (!window.confirm('Reset all 36 studio templates to defaults?')) return;
                const fresh = structuredClone(window.CIKKASTUDIO_POSTS || []);
                updateStudio({ posts: fresh, selectedId: fresh[0]?.id || null });
                showToast('Reset all 36 studio posts');
              }}
              onExportBackup={() => {
                const blob = new Blob([JSON.stringify(studio.posts, null, 2)], { type: 'application/json' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'cikka-post-studio-36-posts.json';
                a.click();
                showToast('Exported 36-post Studio JSON');
              }}
              onExportPng={handleExportStudioPng}
              onCopyCaption={async (post) => {
                await navigator.clipboard.writeText(post.caption || '');
                showToast(`Copied caption for "${post.title}"`);
              }}
              onPushToQueue={handlePushStudioToQueue}
            />
          )}

          {filters.view === 'manual' && (
            <ManualPostPage
              connected={connected}
              env={env}
              onSyncState={(nextQueue) => setQueue(nextQueue)}
              onShowToast={showToast}
              onGoSettings={() => setFilters((f) => ({ ...f, view: 'settings' }))}
            />
          )}

          {filters.view === 'settings' && (
            <SettingsPage
              connected={connected}
              schedulerRunning={schedulerRunning}
              env={env}
              logs={queue.logs || []}
              onToggleScheduler={handleToggleScheduler}
              onRunTick={handleRunTick}
              onSaveSettings={handleSaveSettings}
              onConnectOAuth={() => window.open('/api/oauth/start?mode=both', '_blank')}
              onVerifyToken={handleVerifyToken}
              onImportJson={handleImportJson}
              onResetTemplates={handleResetTemplates}
            />
          )}
        </main>
      </div>

      <PostEditorModal
        open={editorState.open}
        post={editorState.post}
        isNew={editorState.isNew}
        onClose={() => setEditorState({ open: false, post: null, isNew: false })}
        onSave={handleSaveEditor}
        onDelete={handleDeletePost}
        onDownloadPng={handleDownloadPostPng}
      />

      <div className={`toast ${toastVisible ? 'show' : ''}`} id="toast">
        {toastMsg}
      </div>
    </div>
  );
}
