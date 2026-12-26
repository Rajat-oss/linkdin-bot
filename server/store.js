import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createNeonDb } from './db.js';
import { DEFAULT_POSTS } from './defaultPosts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
const WRITABLE_BASE = process.env.VERCEL ? '/tmp/cikka-bot' : __dirname;
export const DEFAULT_DATA_DIR = path.join(WRITABLE_BASE, 'data');
export const DEFAULT_ASSETS_DIR = path.join(WRITABLE_BASE, 'assets');
export const DEFAULT_ENV_PATH = path.join(ROOT_DIR, '.env');

export const ACCOUNTS = {
  personal: {
    id: 'personal',
    name: 'Sujal Choubisa',
    handle: 'schoubisa',
    url: 'https://www.linkedin.com/in/schoubisa/',
    cadenceLabel: '1 / 24h',
    avatarInitials: 'SC',
  },
  company: {
    id: 'company',
    name: 'Cikka Club',
    handle: 'cikkaclub',
    url: 'https://www.linkedin.com/company/cikkaclub',
    cadenceLabel: '5 / 2d',
    avatarInitials: 'CC',
  },
};

export function addDaysIso(startDateStr, dayOffset) {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dayOffset));
  return dt.toISOString().slice(0, 10);
}

export function buildDefaultPosts(startDateStr = '2026-12-26') {
  return DEFAULT_POSTS.map((p) => {
    const timePart = (p.scheduledAt || '').split('T')[1] || '09:30:00+05:30';
    const dIdx = Math.max(0, (Number(p.day) || 1) - 1);
    return {
      ...structuredClone(p),
      scheduledAt: `${addDaysIso(startDateStr, dIdx)}T${timePart}`,
    };
  });
}

export function createStore({
  dataDir = DEFAULT_DATA_DIR,
  assetsDir = DEFAULT_ASSETS_DIR,
  envPath = DEFAULT_ENV_PATH,
  databaseUrl = process.env.DATABASE_URL,
  useDatabase = true,
} = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  const queuePath = path.join(dataDir, 'queue.json');

  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
  }

  const effectiveDbUrl = useDatabase ? (databaseUrl || process.env.DATABASE_URL || '') : '';
  const db = effectiveDbUrl ? createNeonDb(effectiveDbUrl) : null;

  let envConfig = {
    dryRun: process.env.DRY_RUN !== 'false',
    clientId: process.env.LINKEDIN_CLIENT_ID || '',
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
    redirectUri: process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3847/api/oauth/callback',
    personUrn: process.env.LINKEDIN_PERSON_URN || '',
    organizationUrn: process.env.LINKEDIN_ORGANIZATION_URN || '',
    accessToken: process.env.LINKEDIN_ACCESS_TOKEN || '',
  };

  function persistEnv() {
    const lines = [
      `NODE_ENV=${process.env.NODE_ENV || 'production'}`,
      `PORT=${process.env.PORT || 3847}`,
      `DRY_RUN=${envConfig.dryRun ? 'true' : 'false'}`,
      '',
      `AUTH_EMAIL=${process.env.AUTH_EMAIL || 'sujal@cikka.club'}`,
      `AUTH_PASSWORD=${process.env.AUTH_PASSWORD || 'sujal@cikka.clubsujal@cikka.club'}`,
      `AUTH_SESSION_SECRET=${process.env.AUTH_SESSION_SECRET || ''}`,
      `CRON_SECRET=${process.env.CRON_SECRET || ''}`,
      '',
      `LINKEDIN_CLIENT_ID=${envConfig.clientId}`,
      `LINKEDIN_CLIENT_SECRET=${envConfig.clientSecret}`,
      `LINKEDIN_REDIRECT_URI=${envConfig.redirectUri}`,
      `LINKEDIN_PERSON_URN=${envConfig.personUrn}`,
      `LINKEDIN_ORGANIZATION_URN=${envConfig.organizationUrn}`,
      `LINKEDIN_ACCESS_TOKEN=${envConfig.accessToken}`,
    ];
    if (process.env.DATABASE_URL) {
      lines.push('', `DATABASE_URL=${process.env.DATABASE_URL}`);
    }
    if (process.env.DATABASE_URL_UNPOOLED) {
      lines.push(`DATABASE_URL_UNPOOLED=${process.env.DATABASE_URL_UNPOOLED}`);
    }
    if (process.env.NEON_BRANCH) {
      lines.push(`NEON_BRANCH=${process.env.NEON_BRANCH}`);
    }
    if (process.env.NEON_BRANCH_ID) {
      lines.push(`NEON_BRANCH_ID=${process.env.NEON_BRANCH_ID}`);
    }
    if (process.env.NEON_FUNCTION_HOST_SUFFIX) {
      lines.push(`NEON_FUNCTION_HOST_SUFFIX=${process.env.NEON_FUNCTION_HOST_SUFFIX}`);
    }
    try {
      fs.writeFileSync(envPath, lines.join('\n') + '\n', 'utf8');
    } catch {
      // Read-only filesystem (e.g. Vercel serverless); persisted in Neon Postgres
    }
  }

  function createInitialQueue(startDate = '2026-12-26') {
    return {
      version: 1,
      startDate,
      timezone: 'Asia/Kolkata (+05:30)',
      bot: { enabled: false, dryRun: envConfig.dryRun },
      accounts: ACCOUNTS,
      posts: buildDefaultPosts(startDate),
      logs: [
        {
          ts: new Date().toISOString(),
          level: 'info',
          message: 'Cikka LinkedIn Bot backend initialized and connected.',
        },
      ],
    };
  }

  let queue;
  if (fs.existsSync(queuePath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
      if (raw && Array.isArray(raw.posts)) {
        queue = raw;
      } else {
        queue = createInitialQueue();
      }
    } catch {
      queue = createInitialQueue();
    }
  } else {
    queue = createInitialQueue();
    fs.writeFileSync(queuePath, JSON.stringify(queue, null, 2), 'utf8');
  }

  // Database writes run in order; flush() lets a request wait for them before replying.
  let pending = Promise.resolve();
  let writeError = null;
  let dbReady = false;

  function track(task) {
    pending = pending.then(task).catch((err) => {
      writeError = err;
      console.error('Neon write error:', err.message);
    });
  }

  async function flush() {
    await pending;
    if (writeError) {
      const err = writeError;
      writeError = null;
      throw new Error(`Database save failed: ${err.message}`);
    }
  }

  function saveQueue() {
    const tmpPath = `${queuePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(queue, null, 2), 'utf8');
    fs.renameSync(tmpPath, queuePath);
    if (db && dbReady) {
      const snapshot = structuredClone(queue);
      track(() => db.saveQueueState(snapshot));
    }
  }

  function appendLog(level, message) {
    queue.logs = queue.logs || [];
    queue.logs.unshift({
      ts: new Date().toISOString(),
      level,
      message,
    });
    if (queue.logs.length > 200) {
      queue.logs = queue.logs.slice(0, 200);
    }
    if (db && dbReady) track(() => db.appendLog(level, message));
  }

  function getPublicEnv() {
    const hasToken = Boolean(envConfig.accessToken && envConfig.accessToken.trim());
    return {
      dryRun: envConfig.dryRun,
      clientId: envConfig.clientId,
      personUrn: envConfig.personUrn,
      organizationUrn: envConfig.organizationUrn,
      redirectUri: envConfig.redirectUri,
      hasAccessToken: hasToken,
      tokenExpiresAt: envConfig.tokenExpiresAt || null,
      personalReady: Boolean(hasToken && envConfig.personUrn),
      companyReady: Boolean(hasToken && envConfig.organizationUrn),
    };
  }

  // Accepts a full URN or just the ID, and rejects one pasted into the wrong field.
  function toUrn(value, type, label) {
    const text = value.trim();
    if (!text) return '';
    const urn = text.startsWith('urn:') ? text : `urn:li:${type}:${text}`;
    const id = type === 'organization' ? '\\d+' : '[A-Za-z0-9_-]+';
    if (!new RegExp(`^urn:li:${type}:${id}$`).test(urn)) {
      throw new Error(`${label} must look like urn:li:${type}:${type === 'organization' ? '12345678' : 'AbC123xyz'}`);
    }
    return urn;
  }

  function updateEnv(input) {
    // Validate both before changing anything, so a bad value saves nothing.
    const patch = { ...input };
    if (typeof patch.personUrn === 'string') {
      patch.personUrn = toUrn(patch.personUrn, 'person', 'Personal Person URN');
    }
    if (typeof patch.organizationUrn === 'string') {
      patch.organizationUrn = toUrn(patch.organizationUrn, 'organization', 'Company Org URN');
    }
    if (typeof patch.dryRun === 'boolean') envConfig.dryRun = patch.dryRun;
    if (typeof patch.clientId === 'string') envConfig.clientId = patch.clientId.trim();
    if (typeof patch.clientSecret === 'string' && patch.clientSecret.trim()) {
      envConfig.clientSecret = patch.clientSecret.trim();
    }
    if (typeof patch.personUrn === 'string') envConfig.personUrn = patch.personUrn.trim();
    if (typeof patch.organizationUrn === 'string') envConfig.organizationUrn = patch.organizationUrn.trim();
    if (typeof patch.accessToken === 'string' && patch.accessToken.trim()) {
      envConfig.accessToken = patch.accessToken.trim();
      // Unknown for a pasted token; OAuth supplies it.
      envConfig.tokenExpiresAt = patch.tokenExpiresAt || null;
    }
    if (typeof patch.redirectUri === 'string' && patch.redirectUri.trim()) {
      envConfig.redirectUri = patch.redirectUri.trim();
    }
    queue.bot = queue.bot || {};
    queue.bot.dryRun = envConfig.dryRun;
    persistEnv();
    saveQueue();
    if (db && dbReady) {
      const settings = { ...envConfig };
      track(() => db.saveSettings(settings));
    }
    return getPublicEnv();
  }

  function saveImageDataUrl(postId, dataUrl) {
    const match = /^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/.exec(dataUrl || '');
    if (!match) {
      throw new Error('Invalid image dataUrl');
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : 'png';
    const contentType = ext === 'jpg' ? 'image/jpeg' : 'image/png';
    const safeId = String(postId).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${safeId}.${ext}`;
    const filePath = path.join(assetsDir, filename);
    fs.writeFileSync(filePath, Buffer.from(match[2], 'base64'));
    if (db && dbReady) track(() => db.saveAsset(filename, contentType, match[2]));
    return filename;
  }

  // Neon is the source of truth: re-read it so every instance sees the latest edits.
  async function refresh() {
    if (!db) return;
    await pending;
    if (!dbReady) await db.initSchema();
    const remoteQueue = await db.loadQueueState();
    if (remoteQueue) {
      queue = { ...remoteQueue, accounts: remoteQueue.accounts || ACCOUNTS };
    } else {
      await db.saveQueueState(queue);
      await db.appendLog('info', 'Seeded Neon Postgres database with initial queue.');
    }
    const remoteSettings = await db.loadSettings();
    if (remoteSettings) {
      // An emptied URN stays empty. The redirect URI always comes from this deployment,
      // so saving from a local copy cannot break the live login.
      const saved = Object.entries(remoteSettings).filter(
        ([k, v]) => k !== 'redirectUri' && (v !== '' || k.endsWith('Urn'))
      );
      envConfig = { ...envConfig, ...Object.fromEntries(saved) };
    }
    dbReady = true;
  }

  async function init() {
    if (!db) return { database: 'local-json' };
    try {
      await refresh();
      return { database: 'neon-postgres' };
    } catch (err) {
      console.error('Neon Postgres connection failed (will retry on next request):', err.message);
      return { database: 'neon-unreachable', error: err.message };
    }
  }

  return {
    db,
    assetsDir,
    init,
    refresh,
    flush,
    getQueue: () => queue,
    setQueue: (nextQueue) => {
      queue = nextQueue;
      saveQueue();
      return queue;
    },
    getEnv: () => ({ ...envConfig }),
    getPublicEnv,
    updateEnv,
    saveQueue,
    appendLog,
    saveImageDataUrl,
    createInitialQueue,
  };
}
