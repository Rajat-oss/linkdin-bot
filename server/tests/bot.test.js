import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DEFAULT_POSTS } from '../defaultPosts.js';
import { createApp } from '../index.js';
import { escapeCommentary } from '../linkedin.js';

function makeTempContext() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cikka-bot-test-'));
  return {
    tmpRoot,
    dataDir: path.join(tmpRoot, 'data'),
    assetsDir: path.join(tmpRoot, 'assets'),
    envPath: path.join(tmpRoot, '.env'),
  };
}

test('commentary is escaped for LinkedIn and hashtags stay tags', () => {
  assert.equal(escapeCommentary('A (b) [c] x_y'), 'A \\(b\\) \\[c\\] x\\_y');
  assert.equal(escapeCommentary('Go #UPI'), 'Go {hashtag|\\#|UPI}');
});

test('Full-stack LinkedIn Bot Auth, API & Scheduler lifecycle', async (t) => {
  const ctx = makeTempContext();
  const { app, scheduler } = createApp({
    dataDir: ctx.dataDir,
    assetsDir: ctx.assetsDir,
    envPath: ctx.envPath,
    pollIntervalMs: 60000,
    useDatabase: false,
    auth: {
      email: 'sujal@cikka.club',
      password: 'sujal@cikka.clubsujal@cikka.club',
      sessionSecret: 'test-session-secret-0123456789abcdef',
    },
  });

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    scheduler.stop();
    server.close();
    fs.rmSync(ctx.tmpRoot, { recursive: true, force: true });
  });

  // 0. Health check is public; /api/state requires auth
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);

  const unauthState = await fetch(`${baseUrl}/api/state`);
  assert.equal(unauthState.status, 401);

  // Wrong password rejected
  const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sujal@cikka.club', password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  // Valid login returns HttpOnly session cookie
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'sujal@cikka.club',
      password: 'sujal@cikka.clubsujal@cikka.club',
    }),
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('cikka_session='));
  const cookieHeader = setCookie.split(';')[0];

  const authHeaders = {
    'Content-Type': 'application/json',
    Cookie: cookieHeader,
  };

  // 1. Initial state has all default posts
  const stateRes = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
  assert.equal(stateRes.status, 200);
  const stateData = await stateRes.json();
  assert.equal(stateData.connected, true);
  assert.equal(stateData.queue.posts.length, DEFAULT_POSTS.length);
  assert.equal(stateData.env.dryRun, true);

  // 2. Create a due draft post & a due confirmed post
  const pastIso = new Date(Date.now() - 60000).toISOString();
  const draftRes = await fetch(`${baseUrl}/api/posts`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      id: 'test-draft-due',
      account: 'personal',
      day: 1,
      theme: 'Draft Due',
      content: 'Should not auto-publish while draft',
      status: 'draft',
      scheduledAt: pastIso,
      hasPhoto: false,
    }),
  });
  assert.equal(draftRes.status, 200);

  const confRes = await fetch(`${baseUrl}/api/posts`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      id: 'test-confirmed-due',
      account: 'company',
      day: 1,
      theme: 'Confirmed Due',
      content: 'Should auto-publish when scheduler ticks',
      status: 'confirmed',
      scheduledAt: pastIso,
      hasPhoto: true,
    }),
  });
  assert.equal(confRes.status, 200);

  // 3. Upload PNG image for confirmed post
  const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const imgRes = await fetch(`${baseUrl}/api/posts/test-confirmed-due/image`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ dataUrl: tinyPng }),
  });
  assert.equal(imgRes.status, 200);
  const imgData = await imgRes.json();
  assert.equal(fs.existsSync(path.join(ctx.assetsDir, imgData.filename)), true);

  // 4. Trigger scheduler tick -> only confirmed due post should publish
  const tick1 = await fetch(`${baseUrl}/api/bot/tick`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({}),
  });
  assert.equal(tick1.status, 200);
  const tick1Data = await tick1.json();
  assert.equal(tick1Data.result.dueCount, 1);
  assert.equal(tick1Data.result.published.length, 1);
  assert.equal(tick1Data.result.published[0].id, 'test-confirmed-due');

  const draftAfter = tick1Data.state.queue.posts.find((p) => p.id === 'test-draft-due');
  const confAfter = tick1Data.state.queue.posts.find((p) => p.id === 'test-confirmed-due');
  assert.equal(draftAfter.status, 'draft');
  // Dry-run is simulated only: the post must remain available for the live run.
  assert.equal(confAfter.status, 'confirmed');
  assert.ok(confAfter.dryRunAt);

  // 5. Second tick should NOT double-publish
  const tick2 = await fetch(`${baseUrl}/api/bot/tick`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({}),
  });
  const tick2Data = await tick2.json();
  assert.equal(tick2Data.result.dueCount, 0);

  // 6. Toggle scheduler on and off
  const toggleOn = await fetch(`${baseUrl}/api/bot/toggle`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ enabled: true }),
  });
  assert.equal((await toggleOn.json()).schedulerRunning, true);

  const toggleOff = await fetch(`${baseUrl}/api/bot/toggle`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ enabled: false }),
  });
  assert.equal((await toggleOff.json()).schedulerRunning, false);

  // 7. Studio push-to-queue saves PNG and adds post
  const studioRes = await fetch(`${baseUrl}/api/studio/push-to-queue`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      account: 'company',
      theme: 'Studio Push Test',
      content: 'Caption from studio',
      dataUrl: tinyPng,
    }),
  });
  const studioData = await studioRes.json();
  assert.equal(studioRes.status, 200);
  assert.equal(studioData.post.hasPhoto, true);
  assert.ok(studioData.post.studioImageAsset.startsWith('/assets/'));

  // 8. Cron tick endpoint respects CRON_SECRET and schedulerRunning state
  process.env.CRON_SECRET = 'test-cron-secret';
  const badCron = await fetch(`${baseUrl}/api/cron/tick`);
  assert.equal(badCron.status, 401);

  const pausedCron = await fetch(`${baseUrl}/api/cron/tick`, {
    headers: { Authorization: 'Bearer test-cron-secret' },
  });
  assert.equal(pausedCron.status, 200);
  assert.equal((await pausedCron.json()).skipped, true);
  delete process.env.CRON_SECRET;

  // Settings: bare IDs are completed, wrong-field URNs are refused, fields can be cleared.
  const save = (body) =>
    fetch(`${baseUrl}/api/bot/settings`, { method: 'POST', headers: authHeaders, body: JSON.stringify(body) });
  const good = await (await save({ personUrn: 'AbC123', organizationUrn: '12345678' })).json();
  assert.equal(good.state.env.personUrn, 'urn:li:person:AbC123');
  assert.equal(good.state.env.organizationUrn, 'urn:li:organization:12345678');
  assert.equal((await save({ personUrn: 'urn:li:organization:12345678' })).status, 400);
  const cleared = await (await save({ organizationUrn: '' })).json();
  assert.equal(cleared.state.env.organizationUrn, '');

  // 9. Logout clears session
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: authHeaders,
    body: '{}',
  });
  assert.equal(logoutRes.status, 200);
});
