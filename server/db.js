import pg from 'pg';

const { Pool } = pg;

export function createNeonDb(databaseUrl) {
  const pool = new Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });

  async function initSchema() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bot_state (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        sequence INT NOT NULL DEFAULT 0,
        day INT NOT NULL DEFAULT 1,
        account TEXT NOT NULL DEFAULT 'personal',
        status TEXT NOT NULL DEFAULT 'draft',
        scheduled_at TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bot_logs (
        id BIGSERIAL PRIMARY KEY,
        ts TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        level TEXT NOT NULL,
        message TEXT NOT NULL
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS media_assets (
        filename TEXT PRIMARY KEY,
        content_type TEXT NOT NULL DEFAULT 'image/png',
        data_base64 TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  async function ping() {
    const res = await pool.query('SELECT 1 AS ok');
    return res.rows?.[0]?.ok === 1;
  }

  async function loadQueueState() {
    const [metaRes, postRes, logRes] = await Promise.all([
      pool.query("SELECT value FROM bot_state WHERE key = 'queue_meta'"),
      pool.query('SELECT data FROM posts ORDER BY sequence ASC, scheduled_at ASC'),
      pool.query('SELECT ts, level, message FROM bot_logs ORDER BY id DESC LIMIT 200'),
    ]);

    if (!postRes.rows.length && !metaRes.rows.length) {
      return null;
    }

    const meta = metaRes.rows[0]?.value || {};
    return {
      version: meta.version ?? 1,
      startDate: meta.startDate || '2026-12-26',
      timezone: meta.timezone || 'Asia/Kolkata (+05:30)',
      bot: meta.bot || { enabled: false, dryRun: true },
      accounts: meta.accounts || undefined,
      posts: postRes.rows.map((r) => r.data),
      logs: logRes.rows.map((r) => ({
        ts: r.ts instanceof Date ? r.ts.toISOString() : String(r.ts),
        level: r.level,
        message: r.message,
      })),
    };
  }

  async function saveQueueState(queue) {
    const meta = {
      version: queue.version ?? 1,
      startDate: queue.startDate || '2026-12-26',
      timezone: queue.timezone || 'Asia/Kolkata (+05:30)',
      bot: queue.bot || { enabled: false, dryRun: true },
      accounts: queue.accounts || undefined,
    };

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT pg_advisory_xact_lock(hashtext('queue_state'))");
      await writeQueue(client, queue, meta);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  async function writeQueue(client, queue, meta) {
    await client.query(
      `INSERT INTO bot_state (key, value, updated_at)
       VALUES ('queue_meta', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(meta)]
    );

    const posts = queue.posts || [];
    const currentIds = posts.map((p) => p.id);

    if (currentIds.length > 0) {
      await client.query('DELETE FROM posts WHERE NOT (id = ANY($1::text[]))', [currentIds]);
    } else {
      await client.query('DELETE FROM posts');
    }

    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      await client.query(
        `INSERT INTO posts (id, sequence, day, account, status, scheduled_at, data, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET
           sequence = EXCLUDED.sequence,
           day = EXCLUDED.day,
           account = EXCLUDED.account,
           status = EXCLUDED.status,
           scheduled_at = EXCLUDED.scheduled_at,
           data = EXCLUDED.data,
           updated_at = NOW()`,
        [
          p.id,
          Number(p.sequence) || i + 1,
          Number(p.day) || 1,
          p.account || 'personal',
          p.status || 'draft',
          p.scheduledAt || '2026-12-26T09:30:00+05:30',
          JSON.stringify(p),
        ]
      );
    }
  }

  // Atomic across serverless instances: only one caller can claim a given post slot.
  async function claimPost(key) {
    const res = await pool.query(
      `INSERT INTO bot_state (key, value) VALUES ($1, 'true'::jsonb) ON CONFLICT (key) DO NOTHING`,
      [`claim:${key}`]
    );
    return res.rowCount === 1;
  }

  async function releasePost(key) {
    await pool.query('DELETE FROM bot_state WHERE key = $1', [`claim:${key}`]);
  }

  async function appendLog(level, message) {
    await pool.query('INSERT INTO bot_logs (level, message) VALUES ($1, $2)', [level, message]);
  }

  async function saveSettings(envObj) {
    await pool.query(
      `INSERT INTO bot_state (key, value, updated_at)
       VALUES ('linkedin_settings', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(envObj)]
    );
  }

  async function loadSettings() {
    const res = await pool.query("SELECT value FROM bot_state WHERE key = 'linkedin_settings'");
    return res.rows[0]?.value || null;
  }

  async function saveAsset(filename, contentType, base64Data) {
    await pool.query(
      `INSERT INTO media_assets (filename, content_type, data_base64, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (filename) DO UPDATE SET
         content_type = EXCLUDED.content_type,
         data_base64 = EXCLUDED.data_base64,
         updated_at = NOW()`,
      [filename, contentType, base64Data]
    );
  }

  async function getAsset(filename) {
    const res = await pool.query(
      'SELECT content_type, data_base64 FROM media_assets WHERE filename = $1',
      [filename]
    );
    return res.rows[0] || null;
  }

  async function close() {
    await pool.end();
  }

  return {
    initSchema,
    ping,
    loadQueueState,
    saveQueueState,
    claimPost,
    releasePost,
    appendLog,
    saveSettings,
    loadSettings,
    saveAsset,
    getAsset,
    close,
  };
}
