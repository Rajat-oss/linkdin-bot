import { publishPostToLinkedIn } from './linkedin.js';

export function createScheduler(store, { pollIntervalMs = 15000, publisher = publishPostToLinkedIn } = {}) {
  let timer = null;
  // Read from the queue every time: the saved value arrives from the database after startup.
  const isRunning = () => Boolean(store.getQueue()?.bot?.enabled);
  // Posts later than this are held back instead of all firing at once.
  const maxLateMs = Number(process.env.MAX_LATE_HOURS || 26) * 3600000;
  let isTicking = false;
  const inFlight = new Set();

  async function publishSinglePost(post, { bypassConfirmation = false } = {}) {
    if (post.status === 'posted') {
      throw new Error(`Post ${post.id} is already posted`);
    }
    if (!bypassConfirmation && post.status !== 'confirmed') {
      throw new Error(`Post ${post.id} is not confirmed`);
    }
    if (inFlight.has(post.id)) {
      throw new Error(`Post ${post.id} is already publishing`);
    }

    inFlight.add(post.id);
    const claimKey = `${post.id}:${post.scheduledAt}`;
    let claimed = false;
    try {
      const env = store.getEnv();
      if (env.dryRun === false && store.db) {
        claimed = await store.db.claimPost(claimKey);
        if (!claimed) {
          throw new Error('Already sent or being sent. Check LinkedIn, then change the time to send again.');
        }
      }
      const result = await publisher(post, env, store.assetsDir, store.db);
      if (result.dryRun) {
        // A simulation must not use up the post: it stays unposted for the live run.
        post.dryRunAt = new Date().toISOString();
      } else {
        post.status = 'posted';
        post.postedAt = new Date().toISOString();
        post.linkedinPostUrn = result.urn;
      }
      post.lastError = null;
      post.updatedAt = new Date().toISOString();

      store.appendLog(
        result.dryRun ? 'info' : 'success',
        `${result.dryRun ? '[DRY-RUN] Simulated' : '[LIVE] Published'} ${post.id} (${post.account}) -> ${result.urn}`
      );
      store.saveQueue();
      await store.flush();
      return { post, result };
    } catch (err) {
      if (claimed && !err.uncertain && post.status !== 'posted') {
        await store.db.releasePost(claimKey);
      }
      // Stop automatic retries; the owner re-confirms after fixing the cause.
      if (post.status === 'confirmed') post.status = 'draft';
      post.lastError = err.message;
      post.updatedAt = new Date().toISOString();
      store.appendLog('error', `Failed to publish ${post.id}: ${err.message}`);
      store.saveQueue();
      throw err;
    } finally {
      inFlight.delete(post.id);
    }
  }

  async function runTick({ now = Date.now(), trigger = 'auto' } = {}) {
    if (isTicking) {
      return { dueCount: 0, published: [], errors: [], skipped: true };
    }
    isTicking = true;
    try {
      const queue = store.getQueue();
      const duePosts = (queue.posts || [])
        .filter((p) => {
          if (p.status !== 'confirmed') return false;
          if (inFlight.has(p.id)) return false;
          if (p.dryRunAt && store.getEnv().dryRun !== false) return false;
          const ts = Date.parse(p.scheduledAt);
          return Number.isFinite(ts) && ts <= now && now - ts <= maxLateMs;
        })
        .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));

      const published = [];
      const errors = [];

      for (const post of duePosts) {
        try {
          const outcome = await publishSinglePost(post, { bypassConfirmation: false });
          published.push({ id: post.id, urn: outcome.result.urn, dryRun: outcome.result.dryRun });
        } catch (err) {
          errors.push({ id: post.id, error: err.message });
        }
      }

      if (trigger === 'manual' && duePosts.length === 0) {
        store.appendLog('info', 'Manual scheduler check: 0 confirmed posts due right now.');
        store.saveQueue();
      }

      return { dueCount: duePosts.length, published, errors };
    } finally {
      isTicking = false;
    }
  }

  function setEnabled(enabled, message) {
    const queue = store.getQueue();
    queue.bot = { ...queue.bot, enabled };
    store.appendLog('info', message);
    store.saveQueue();
  }

  async function autoTick() {
    if (isTicking) return;
    await store.refresh();
    if (isRunning()) await runTick({ trigger: 'auto' });
  }

  const logError = (err) => console.error('Scheduler error:', err.message);

  // Long-running servers poll here; on Vercel an external cron calls /api/cron/tick.
  if (!process.env.VERCEL) {
    timer = setInterval(() => autoTick().catch(logError), pollIntervalMs);
    timer.unref?.();
  }

  function start() {
    setEnabled(true, 'Auto-Publishing Scheduler started.');
    if (!process.env.VERCEL) runTick({ trigger: 'auto' }).catch(logError);
    return true;
  }

  function stop() {
    setEnabled(false, 'Auto-Publishing Scheduler paused.');
    return false;
  }

  return {
    isRunning,
    start,
    stop,
    // Shutdown only clears the timer, so the bot is still enabled after a restart.
    dispose: () => clearInterval(timer),
    toggle: (enabled) => (enabled ? start() : stop()),
    runTick,
    publishSinglePost,
  };
}
