import fs from 'node:fs';
import path from 'node:path';

const LINKEDIN_VERSION = '202401';

export function buildOAuthAuthorizeUrl(env, state, mode = 'both') {
  if (!env.clientId) {
    throw new Error('Missing LINKEDIN_CLIENT_ID in settings/.env');
  }
  const scopes = ['openid', 'profile', 'email', 'w_member_social'];
  if (mode === 'company' || mode === 'both') {
    scopes.push('w_organization_social', 'r_organization_social');
  }
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.clientId,
    redirect_uri: env.redirectUri || 'http://localhost:3847/api/oauth/callback',
    state,
    scope: scopes.join(' '),
  });
  return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
}

export async function exchangeCodeForToken(code, env) {
  if (!env.clientId || !env.clientSecret) {
    throw new Error('Missing LINKEDIN_CLIENT_ID or LINKEDIN_CLIENT_SECRET');
  }
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: env.redirectUri || 'http://localhost:3847/api/oauth/callback',
    client_id: env.clientId,
    client_secret: env.clientSecret,
  });

  const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || `Token exchange failed (${tokenRes.status})`);
  }

  let personUrn = env.personUrn || '';
  try {
    const profile = await verifyAccessToken(tokenData.access_token);
    if (profile.personUrn) personUrn = profile.personUrn;
  } catch {
    // Non-fatal if userinfo scope wasn't granted
  }

  return {
    accessToken: tokenData.access_token,
    expiresIn: tokenData.expires_in,
    personUrn,
  };
}

export async function verifyAccessToken(accessToken) {
  if (!accessToken) {
    throw new Error('No LinkedIn access token configured');
  }
  const res = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.ok) {
    const data = await res.json();
    return {
      name: data.name || `${data.given_name || ''} ${data.family_name || ''}`.trim() || 'LinkedIn User',
      email: data.email || null,
      personUrn: data.sub ? `urn:li:person:${data.sub}` : null,
    };
  }

  const meRes = await fetch('https://api.linkedin.com/v2/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!meRes.ok) {
    const errText = await meRes.text().catch(() => '');
    throw new Error(`LinkedIn token verification failed (${meRes.status}): ${errText.slice(0, 180)}`);
  }
  const me = await meRes.json();
  const fullName = [me.localizedFirstName, me.localizedLastName].filter(Boolean).join(' ');
  return {
    name: fullName || 'LinkedIn User',
    email: null,
    personUrn: me.id ? `urn:li:person:${me.id}` : null,
  };
}

async function uploadImageToLinkedIn(imageBuffer, authorUrn, accessToken) {
  const initRes = await fetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': LINKEDIN_VERSION,
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify({
      initializeUploadRequest: {
        owner: authorUrn,
      },
    }),
  });

  const initData = await initRes.json().catch(() => ({}));
  if (!initRes.ok || !initData.value?.uploadUrl || !initData.value?.image) {
    throw new Error(`LinkedIn image init failed (${initRes.status}): ${JSON.stringify(initData).slice(0, 200)}`);
  }

  const putRes = await fetch(initData.value.uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'image/png',
    },
    body: imageBuffer,
  });

  if (!putRes.ok) {
    const txt = await putRes.text().catch(() => '');
    throw new Error(`LinkedIn image binary upload failed (${putRes.status}): ${txt.slice(0, 200)}`);
  }

  return initData.value.image;
}

export async function publishPostToLinkedIn(post, env, assetsDir, db = null) {
  const accountKey = post.account === 'company' ? 'company' : 'personal';
  const authorUrn = accountKey === 'company' ? env.organizationUrn : env.personUrn;

  if (env.dryRun !== false) {
    return {
      dryRun: true,
      urn: `urn:li:share:dryrun-${post.id}-${Date.now()}`,
      authorUrn: authorUrn || `dryrun:${accountKey}`,
    };
  }

  if (!env.accessToken) {
    throw new Error('Missing LinkedIn OAuth access token. Connect OAuth or paste token in Settings.');
  }
  if (!authorUrn) {
    throw new Error(
      accountKey === 'company'
        ? 'Missing Company Organization URN (urn:li:organization:...)'
        : 'Missing Personal Person URN (urn:li:person:...)'
    );
  }

  let imageUrn = null;
  if (post.hasPhoto) {
    const candidates = [
      post.imageFile,
      `${post.id}.png`,
      post.studioImageAsset ? path.basename(post.studioImageAsset) : null,
    ].filter(Boolean);

    let imageBuffer = null;
    const foundPath = candidates
      .map((name) => path.join(assetsDir, name))
      .find((full) => fs.existsSync(full));

    if (foundPath) {
      imageBuffer = fs.readFileSync(foundPath);
    } else if (db) {
      for (const name of candidates) {
        const asset = await db.getAsset(name);
        if (asset?.data_base64) {
          imageBuffer = Buffer.from(asset.data_base64, 'base64');
          break;
        }
      }
    }

    if (imageBuffer) {
      imageUrn = await uploadImageToLinkedIn(imageBuffer, authorUrn, env.accessToken);
    }
  }

  const payload = {
    author: authorUrn,
    commentary: post.content,
    visibility: 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
  };

  if (imageUrn) {
    payload.content = {
      media: {
        title: post.theme || 'Cikka Club',
        id: imageUrn,
      },
    };
  }

  const postRes = await fetch('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.accessToken}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': LINKEDIN_VERSION,
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(payload),
  });

  if (!postRes.ok) {
    const errText = await postRes.text().catch(() => '');
    throw new Error(`LinkedIn publish failed (${postRes.status}): ${errText.slice(0, 260)}`);
  }

  const urn = postRes.headers.get('x-restli-id') || `urn:li:share:live-${Date.now()}`;
  return {
    dryRun: false,
    urn,
    authorUrn,
  };
}
