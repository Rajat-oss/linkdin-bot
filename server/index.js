import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { createAuthManager } from './auth.js';
import { buildOAuthAuthorizeUrl, exchangeCodeForToken, publishPostToLinkedIn, verifyAccessToken } from './linkedin.js';
import { createScheduler } from './scheduler.js';
import { addDaysIso, buildDefaultPosts, createStore, ROOT_DIR } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(options = {}) {
  const store = createStore(options);
  const auth = createAuthManager(options.auth);
  const scheduler = createScheduler(store, {
    pollIntervalMs: options.pollIntervalMs || 15000,
    publisher: options.publisher,
  });

  const app = express();
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '25mb' }));

  // Signed rather than held in memory: the callback may reach a different serverless instance.
  const signState = (ts) =>
    `${ts}.${crypto.createHmac('sha256', store.getEnv().clientSecret || 'unset').update(String(ts)).digest('hex')}`;
  const validState = (state) => {
    const ts = Number(String(state).split('.')[0]);
    return Date.now() - ts < 600000 && state === signState(ts);
  };

  // Load fresh data before each request and finish saving before replying.
  async function syncDb(_req, res, next) {
    try {
      await store.refresh();
    } catch (err) {
      return res.status(503).json({ error: `Database unreachable: ${err.message}` });
    }
    const send = res.json.bind(res);
    res.json = (body) => {
      store.flush().then(
        () => send(body),
        (err) => send.call(res.status(500), { error: err.message })
      );
      return res;
    };
    return next();
  }

  function getStatePayload() {
    return {
      connected: true,
      schedulerRunning: scheduler.isRunning(),
      env: store.getPublicEnv(),
      queue: store.getQueue(),
    };
  }

  app.get('/api/health', async (_req, res) => {
    let dbConnected = false;
    if (store.db) {
      try {
        dbConnected = await store.db.ping();
      } catch {
        dbConnected = false;
      }
    }
    res.json({
      ok: true,
      database: store.db ? 'neon-postgres' : 'local-json',
      dbConnected,
      schedulerRunning: scheduler.isRunning(),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  app.post('/api/auth/login', auth.handleLogin);
  app.post('/api/auth/logout', auth.handleLogout);
  app.get('/api/auth/me', auth.handleMe);

  // Vercel Cron / External Scheduler Webhook (protected by CRON_SECRET)
  app.all('/api/cron/tick', syncDb, async (req, res) => {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret && process.env.VERCEL) {
      return res.status(503).json({ error: 'Set CRON_SECRET in Vercel' });
    }
    if (cronSecret) {
      const authHeader = req.headers.authorization || '';
      if (authHeader !== `Bearer ${cronSecret}`) {
        return res.status(401).json({ error: 'Invalid CRON_SECRET' });
      }
    }
    if (!scheduler.isRunning()) {
      return res.json({ ok: true, skipped: true, reason: 'Scheduler is paused' });
    }
    const result = await scheduler.runTick({ trigger: 'cron' });
    return res.json({ ok: true, result });
  });

  // Protect assets and all bot/queue API routes
  // The dashboard's own JS/CSS must load before login; post images stay private.
  app.use('/assets', express.static(path.join(ROOT_DIR, 'client', 'dist', 'assets')));
  app.use('/assets', auth.requireAuth, express.static(store.assetsDir));
  app.get('/assets/:filename', auth.requireAuth, async (req, res, next) => {
    if (!store.db) return next();
    try {
      const asset = await store.db.getAsset(req.params.filename);
      if (!asset) return next();
      res.setHeader('Content-Type', asset.content_type || 'image/png');
      return res.send(Buffer.from(asset.data_base64, 'base64'));
    } catch {
      return next();
    }
  });
  app.use('/api', (req, res, next) => {
    if (req.path === '/oauth/callback') return next();
    return auth.requireAuth(req, res, next);
  });
  app.use('/api', syncDb);

  app.get('/api/state', (_req, res) => {
    res.json(getStatePayload());
  });

  app.post('/api/bot/toggle', (req, res) => {
    const enabled = Boolean(req.body?.enabled);
    scheduler.toggle(enabled);
    res.json({
      ok: true,
      schedulerRunning: scheduler.isRunning(),
      state: getStatePayload(),
    });
  });

  app.post('/api/bot/tick', async (req, res) => {
    const now = req.body?.now ? Date.parse(req.body.now) : Date.now();
    const result = await scheduler.runTick({ now, trigger: 'manual' });
    res.json({
      ok: true,
      result,
      state: getStatePayload(),
    });
  });

  app.post('/api/bot/settings', (req, res) => {
    try {
      store.updateEnv({ ...req.body, tokenExpiresAt: null });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
    store.appendLog('info', 'Updated LinkedIn API credentials & settings.');
    store.saveQueue();
    res.json({ ok: true, state: getStatePayload() });
  });

  app.post('/api/bot/verify-token', async (_req, res) => {
    try {
      const env = store.getEnv();
      const profile = await verifyAccessToken(env.accessToken);
      // The token says who it belongs to, so it overrides a mistyped URN.
      if (profile.personUrn && profile.personUrn !== env.personUrn) {
        store.updateEnv({ personUrn: profile.personUrn });
      }
      store.appendLog('success', `Verified LinkedIn token for ${profile.name}`);
      store.saveQueue();
      res.json({ ok: true, profile, state: getStatePayload() });
    } catch (err) {
      store.appendLog('error', `Token verification failed: ${err.message}`);
      store.saveQueue();
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/oauth/start', (req, res) => {
    try {
      const state = signState(Date.now());
      const url = buildOAuthAuthorizeUrl(store.getEnv(), state, String(req.query.mode || 'both'));
      res.redirect(url);
    } catch (err) {
      res.status(400).send(`<pre>${err.message}</pre>`);
    }
  });

  app.get('/api/oauth/callback', async (req, res) => {
    try {
      const { code, state, error, error_description } = req.query;
      if (error) {
        throw new Error(String(error_description || error));
      }
      if (!state || !validState(String(state))) {
        throw new Error('Invalid OAuth state');
      }
      const tokenInfo = await exchangeCodeForToken(String(code), store.getEnv());
      store.updateEnv({
        accessToken: tokenInfo.accessToken,
        tokenExpiresAt: tokenInfo.expiresIn
          ? new Date(Date.now() + tokenInfo.expiresIn * 1000).toISOString()
          : null,
        personUrn: tokenInfo.personUrn || undefined,
      });
      store.appendLog('success', 'LinkedIn OAuth 2.0 connected and token saved.');
      store.saveQueue();
      await store.flush();
      res.redirect('/?oauth=connected');
    } catch (err) {
      store.appendLog('error', `OAuth callback failed: ${err.message}`);
      store.saveQueue();
      res.status(400).send(`<pre>OAuth failed: ${err.message}</pre>`);
    }
  });

  app.post('/api/posts', (req, res) => {
    const queue = store.getQueue();
    const payload = req.body || {};
    const id = payload.id || `${payload.account === 'company' ? 'cmp' : 'per'}-${Date.now().toString(36)}`;
    const newPost = {
      id,
      sequence: queue.posts.length + 1,
      day: Number(payload.day) || 1,
      slotLabel: payload.slotLabel || `Day ${Number(payload.day) || 1} · Custom`,
      account: payload.account === 'company' ? 'company' : 'personal',
      theme: payload.theme || 'Custom Post',
      status: payload.status || 'draft',
      hasPhoto: Boolean(payload.hasPhoto),
      photoReason: payload.hasPhoto ? 'Custom visual' : 'Text only',
      scheduledAt: payload.scheduledAt || `${queue.startDate || '2026-12-26'}T09:30:00+05:30`,
      content: payload.content || '',
      visualSpec: payload.visualSpec || null,
      imageFile: payload.hasPhoto ? `${id}.png` : null,
      postedAt: null,
      linkedinPostUrn: null,
      lastError: null,
      updatedAt: new Date().toISOString(),
    };
    queue.posts.push(newPost);
    store.appendLog('info', `Created post ${newPost.id}`);
    store.saveQueue();
    res.json({ ok: true, post: newPost, state: getStatePayload() });
  });

  app.put('/api/posts/:id', (req, res) => {
    const queue = store.getQueue();
    const idx = queue.posts.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Post not found' });

    queue.posts[idx] = {
      ...queue.posts[idx],
      ...req.body,
      dryRunAt: null,
      lastError: null,
      updatedAt: new Date().toISOString(),
    };
    store.saveQueue();
    res.json({ ok: true, post: queue.posts[idx], state: getStatePayload() });
  });

  app.delete('/api/posts/:id', (req, res) => {
    const queue = store.getQueue();
    const before = queue.posts.length;
    queue.posts = queue.posts.filter((p) => p.id !== req.params.id);
    if (queue.posts.length === before) return res.status(404).json({ error: 'Post not found' });
    store.appendLog('info', `Deleted post ${req.params.id}`);
    store.saveQueue();
    res.json({ ok: true, state: getStatePayload() });
  });

  app.post('/api/posts/:id/image', (req, res) => {
    const queue = store.getQueue();
    const post = queue.posts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    try {
      const filename = store.saveImageDataUrl(post.id, req.body?.dataUrl);
      post.imageFile = filename;
      post.updatedAt = new Date().toISOString();
      store.saveQueue();
      res.json({ ok: true, filename, url: `/assets/${filename}`, state: getStatePayload() });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/posts/:id/publish-now', async (req, res) => {
    const queue = store.getQueue();
    const post = queue.posts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    try {
      const outcome = await scheduler.publishSinglePost(post, {
        bypassConfirmation: Boolean(req.body?.bypassConfirmation),
      });
      res.json({ ok: true, outcome, state: getStatePayload() });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/posts/manual-publish', async (req, res) => {
    const { account = 'personal', content = '', dataUrl = null, forceDryRun } = req.body || {};
    if (!String(content).trim()) {
      return res.status(400).json({ error: 'Post content cannot be empty.' });
    }
    const id = `manual-${Date.now().toString(36)}`;
    let filename = null;
    try {
      if (dataUrl) {
        filename = store.saveImageDataUrl(id, dataUrl);
      }
      const env = store.getEnv();
      const effectiveEnv = typeof forceDryRun === 'boolean' ? { ...env, dryRun: forceDryRun } : env;
      const tempPost = {
        id,
        account: account === 'company' ? 'company' : 'personal',
        theme: 'Manual Test Post',
        content: String(content),
        hasPhoto: Boolean(filename),
        imageFile: filename,
      };
      const result = await publishPostToLinkedIn(tempPost, effectiveEnv, store.assetsDir, store.db);
      store.appendLog(
        result.dryRun ? 'info' : 'success',
        `${result.dryRun ? '[MANUAL DRY-RUN]' : '[MANUAL LIVE]'} Published ${id} (${tempPost.account}) -> ${result.urn}`
      );
      store.saveQueue();
      res.json({ ok: true, result, state: getStatePayload() });
    } catch (err) {
      store.appendLog('error', `Manual publish failed (${id}): ${err.message}`);
      store.saveQueue();
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/schedule/shift', (req, res) => {
    const newDate = req.body?.startDate;
    if (!newDate) return res.status(400).json({ error: 'Missing startDate' });
    const queue = store.getQueue();
    queue.startDate = newDate;
    queue.posts.forEach((p) => {
      const tPart = (p.scheduledAt || '').split('T')[1] || '09:30:00+05:30';
      p.scheduledAt = `${addDaysIso(newDate, Math.max(0, (Number(p.day) || 1) - 1))}T${tPart}`;
    });
    store.appendLog('info', `Shifted 7-day schedule window to ${newDate}`);
    store.saveQueue();
    res.json({ ok: true, state: getStatePayload() });
  });

  app.post('/api/schedule/reset', (req, res) => {
    const queue = store.getQueue();
    const startDate = req.body?.startDate || queue.startDate || '2026-12-26';
    queue.startDate = startDate;
    queue.posts = buildDefaultPosts(startDate);
    store.appendLog('info', `Reset 25 posts to default templates starting ${startDate}`);
    store.saveQueue();
    res.json({ ok: true, state: getStatePayload() });
  });

  app.post('/api/queue/import', (req, res) => {
    const parsed = req.body;
    if (!parsed || !Array.isArray(parsed.posts)) {
      return res.status(400).json({ error: 'Invalid queue JSON: missing posts array' });
    }
    store.setQueue(parsed);
    store.appendLog('info', `Imported ${parsed.posts.length} posts into queue.`);
    store.saveQueue();
    res.json({ ok: true, state: getStatePayload() });
  });

  app.post('/api/studio/push-to-queue', (req, res) => {
    const { account = 'company', theme = 'Studio Post', content = '', dataUrl } = req.body || {};
    const queue = store.getQueue();
    const id = `${account === 'company' ? 'cmp' : 'per'}-st-${Date.now().toString(36)}`;
    let filename = null;
    if (dataUrl) {
      filename = store.saveImageDataUrl(id, dataUrl);
    }
    const newPost = {
      id,
      sequence: queue.posts.length + 1,
      day: 1,
      slotLabel: 'Day 1 · Studio Push',
      account: account === 'personal' ? 'personal' : 'company',
      theme,
      status: 'draft',
      hasPhoto: Boolean(filename),
      photoReason: filename ? 'Studio 2160x2700 PNG' : 'Text only',
      scheduledAt: `${queue.startDate || '2026-12-26'}T15:00:00+05:30`,
      content,
      imageFile: filename,
      studioImageAsset: filename ? `/assets/${filename}` : null,
      postedAt: null,
      linkedinPostUrn: null,
      lastError: null,
      updatedAt: new Date().toISOString(),
    };
    queue.posts.push(newPost);
    store.appendLog('info', `Pushed Studio post "${theme}" to queue as ${id}`);
    store.saveQueue();
    res.json({ ok: true, post: newPost, state: getStatePayload() });
  });

  const distDir = path.join(ROOT_DIR, 'client', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/assets/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, store, scheduler };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 3847;
  const { app, store, scheduler } = createApp();
  store.init().then((info) => {
    const server = app.listen(port, () => {
      console.log(`Cikka Club LinkedIn Bot server running on http://localhost:${port} (db: ${info.database})`);
    });

    const shutdown = () => {
      scheduler.dispose();
      server.close(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }).catch((err) => {
    console.error('Failed to initialize store:', err);
    process.exit(1);
  });
}
