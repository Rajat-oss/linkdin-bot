import crypto from 'node:crypto';

const COOKIE_NAME = 'cikka_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function createAuthManager({
  email = process.env.AUTH_EMAIL || 'sujal@cikka.club',
  password = process.env.AUTH_PASSWORD || 'sujal@cikka.clubsujal@cikka.club',
  sessionSecret = process.env.AUTH_SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
} = {}) {
  const attempts = new Map();
  const MAX_ATTEMPTS = 10;
  const WINDOW_MS = 15 * 60 * 1000;

  function signPayload(payloadObj) {
    const data = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', sessionSecret).update(data).digest('base64url');
    return `${data}.${sig}`;
  }

  function verifyToken(token) {
    if (!token || typeof token !== 'string') return null;
    const dot = token.indexOf('.');
    if (dot === -1) return null;
    const data = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    const expectedSig = crypto.createHmac('sha256', sessionSecret).update(data).digest('base64url');
    if (!timingSafeEqualStr(sig, expectedSig)) return null;
    try {
      const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
      if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  function getSession(req) {
    const cookies = parseCookies(req.headers.cookie);
    return verifyToken(cookies[COOKIE_NAME]);
  }

  function setSessionCookie(res, req, userEmail) {
    const token = signPayload({
      email: userEmail,
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
    });
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    const parts = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    ];
    if (isHttps) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function clearSessionCookie(res) {
    res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  }

  function checkRateLimit(ip) {
    const now = Date.now();
    const rec = attempts.get(ip);
    if (!rec || now - rec.firstAt > WINDOW_MS) {
      attempts.set(ip, { count: 1, firstAt: now });
      return true;
    }
    if (rec.count >= MAX_ATTEMPTS) return false;
    rec.count += 1;
    return true;
  }

  function handleLogin(req, res) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    if (!checkRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
    }
    if (process.env.VERCEL && !(process.env.AUTH_PASSWORD && process.env.AUTH_SESSION_SECRET)) {
      return res.status(503).json({ error: 'Set AUTH_PASSWORD and AUTH_SESSION_SECRET in Vercel.' });
    }
    const inputEmail = String(req.body?.email || '').trim().toLowerCase();
    const inputPassword = String(req.body?.password || '');

    if (!timingSafeEqualStr(inputEmail, email.trim().toLowerCase()) || !timingSafeEqualStr(inputPassword, password)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    attempts.delete(ip);
    setSessionCookie(res, req, email);
    return res.json({ ok: true, user: { email } });
  }

  function handleMe(req, res) {
    const session = getSession(req);
    if (!session) {
      return res.status(401).json({ authenticated: false });
    }
    return res.json({ authenticated: true, user: { email: session.email } });
  }

  function handleLogout(_req, res) {
    clearSessionCookie(res);
    return res.json({ ok: true });
  }

  function requireAuth(req, res, next) {
    const session = getSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    req.user = { email: session.email };
    return next();
  }

  return {
    handleLogin,
    handleMe,
    handleLogout,
    requireAuth,
  };
}
