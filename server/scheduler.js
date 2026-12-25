import { publishPostToLinkedIn } from './linkedin.js';

export function createScheduler(store, { pollIntervalMs = 15000, publisher = publishPostToLinkedIn } = {}) {
  let timer = null;
  let running = Boolean(store.getQueue()?.bot?.enabled);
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
    try {
      const env = store.getEnv();
      const result = await publisher(post, env, store.assetsDir, store.db);
      post.status = 'posted';
      post.postedAt = new Date().toISOString();
      post.linkedinPostUrn = result.urn;
      post.lastError = null;
      post.updatedAt = new Date().toISOString();

      store.appendLog(
        result.dryRun ? 'info' : 'success',
        `${result.dryRun ? '[DRY-RUN]' : '[LIVE]'} Published ${post.id} (${post.account}) -> ${result.urn}`
      );
      store.saveQueue();
      return { post, result };
    } catch (err) {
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
          const ts = Date.parse(p.scheduledAt);
          return Number.isFinite(ts) && ts <= now;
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

  function start() {
    running = true;
    const queue = store.getQueue();
    queue.bot = queue.bot || {};
    queue.bot.enabled = true;
    store.appendLog('info', 'Auto-Publishing Scheduler started.');
    store.saveQueue();

    if (!timer) {
      timer = setInterval(() => {
        if (running) {
          runTick({ trigger: 'auto' }).catch(() => {});
        }
      }, pollIntervalMs);
      if (typeof timer.unref === 'function') timer.unref();
    }
    // Run an immediate check when started
    runTick({ trigger: 'auto' }).catch(() => {});
    return running;
  }

  function stop() {
    running = false;
    const queue = store.getQueue();
    queue.bot = queue.bot || {};
    queue.bot.enabled = false;
    store.appendLog('info', 'Auto-Publishing Scheduler paused.');
    store.saveQueue();
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    return running;
  }

  if (running) {
    start();
  }

  return {
    isRunning: () => running,
    start,
    stop,
    toggle: (enabled) => (enabled ? start() : stop()),
    runTick,
    publishSinglePost,
  };
}
