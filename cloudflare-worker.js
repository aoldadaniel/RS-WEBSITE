const ALLOWED_ORIGINS = new Set([
  "https://aoldadaniel.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
  "null",
]);

const CHANNEL_TAGS = new Set([
  "Entertainment",
  "News",
  "Music",
  "Gaming",
  "Comedy",
  "Education",
  "Sports",
  "Tech",
  "Food",
  "Travel",
]);

const DEFAULT_NAV_ORDER = {
  sections: ["dashboard", "library", "other"],
  dashboard: ["watching", "profile", "bookmarks", "settings"],
  library: [
    "new-releases",
    "collections",
    "movies",
    "series",
    "tv-shows",
    "stand-ups",
    "documentaries",
    "youtube",
    "shorts",
  ],
  other: ["history", "my-subtitles", "instructions", "knowledge-base"],
};

const API_BASE = "https://www.googleapis.com/youtube/v3";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const PASSWORD_ITERATIONS = 120_000;
const LOGIN_WINDOW_SECONDS = 15 * 60;
const LOGIN_MAX_ATTEMPTS = 5;
const encoder = new TextEncoder();

function responseHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  };
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(origin),
  });
}

function emptyResponse(status, origin) {
  return new Response(null, {
    status,
    headers: responseHeaders(origin),
  });
}

function isValidEmail(email) {
  return typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function safeEqual(left, right) {
  const leftBytes = encoder.encode(String(left));
  const rightBytes = encoder.encode(String(right));
  if (leftBytes.length !== rightBytes.length) {
    return false;
  }

  let difference = 0;
  for (let i = 0; i < leftBytes.length; i++) {
    difference |= leftBytes[i] ^ rightBytes[i];
  }
  return difference === 0;
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

async function derivePasswordHash(password, saltHex, iterations) {
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((part) => Number.parseInt(part, 16)));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 16_384) {
    return null;
  }
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function normalizeShortsChannel(input) {
  if (!input || typeof input !== "object") {
    return null;
  }

  const rawUrl = typeof input.url === "string" ? input.url.trim() : "";
  const match = rawUrl.match(
    /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(@[\w.-]{1,30}|channel\/[\w-]{10,40})\/shorts\/?$/i
  );
  if (!match) {
    return null;
  }

  const url = `https://www.youtube.com/${match[1]}/shorts`;
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 200) : "";
  const description =
    typeof input.description === "string" ? input.description.trim().slice(0, 2000) : "";
  const logo = typeof input.logo === "string" ? input.logo.trim().slice(0, 2048) : "";
  const level = ["easy", "medium", "hard"].includes(input.level) ? input.level : "easy";
  const tags = Array.isArray(input.tags)
    ? [...new Set(input.tags.filter((tag) => CHANNEL_TAGS.has(tag)))].slice(0, 10)
    : [];
  const subscribers = Number.isSafeInteger(input.subscribers) && input.subscribers >= 0
    ? input.subscribers
    : null;

  if (!name) {
    return null;
  }
  if (logo) {
    try {
      if (new URL(logo).protocol !== "https:") {
        return null;
      }
    } catch {
      return null;
    }
  }

  return { url, name, description, logo, level, tags, subscribers };
}

function isValidNavOrder(order) {
  if (!order || typeof order !== "object" || Array.isArray(order)) {
    return false;
  }
  const keys = Object.keys(DEFAULT_NAV_ORDER);
  if (keys.length !== Object.keys(order).length) {
    return false;
  }

  return keys.every((key) => {
    const expected = DEFAULT_NAV_ORDER[key];
    const values = order[key];
    return Array.isArray(values) &&
      values.length === expected.length &&
      new Set(values).size === expected.length &&
      expected.every((page) => values.includes(page));
  });
}

async function getSession(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const match = authorization.match(/^Bearer ([A-Za-z0-9_-]{40,64})$/);
  if (!match) {
    return null;
  }

  const tokenHash = await sha256Hex(match[1]);
  return env.DB.prepare(
    `SELECT users.id, users.email
     FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`
  ).bind(tokenHash, Math.floor(Date.now() / 1000)).first();
}

async function issueSession(env, user) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = bytesToBase64Url(bytes);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const tokenHash = await sha256Hex(token);
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
  ).bind(tokenHash, user.id, expiresAt).run();
  return { token, expiresAt };
}

async function recordLoginFailure(db, email, now) {
  const record = await db.prepare(
    "SELECT attempts, window_started_at FROM login_attempts WHERE email = ?"
  ).bind(email).first();

  if (!record || now - record.window_started_at >= LOGIN_WINDOW_SECONDS) {
    await db.prepare(
      `INSERT INTO login_attempts (email, attempts, window_started_at, blocked_until)
       VALUES (?, 1, ?, 0)
       ON CONFLICT(email) DO UPDATE SET attempts = 1, window_started_at = excluded.window_started_at, blocked_until = 0`
    ).bind(email, now).run();
    return;
  }

  const attempts = record.attempts + 1;
  const blockedUntil = attempts >= LOGIN_MAX_ATTEMPTS ? now + LOGIN_WINDOW_SECONDS : 0;
  await db.prepare(
    "UPDATE login_attempts SET attempts = ?, blocked_until = ? WHERE email = ?"
  ).bind(attempts, blockedUntil, email).run();
}

async function handleRegister(request, env, origin) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }
  if (!env.SETUP_CODE) {
    return jsonResponse({ error: "Account setup is not open yet." }, 503, origin);
  }

  const body = await readJson(request);
  if (!body || !isValidEmail(body.email) ||
      typeof body.password !== "string" ||
      body.password.length < 12 ||
      body.password.length > 128 ||
      typeof body.setupCode !== "string" ||
      !safeEqual(body.setupCode, env.SETUP_CODE)) {
    return jsonResponse({ error: "Invalid registration details or setup code." }, 400, origin);
  }

  const email = body.email.trim().toLowerCase();
  const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
    .bind(email).first();
  if (existing) {
    return jsonResponse({ error: "This account already exists." }, 409, origin);
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(salt);
  const passwordHash = await derivePasswordHash(
    body.password,
    saltHex,
    PASSWORD_ITERATIONS
  );
  const user = { id: crypto.randomUUID(), email };
  const result = await env.DB.prepare(
    `INSERT INTO users (id, email, password_salt, password_hash, password_iterations, created_at)
     SELECT ?, ?, ?, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM users) < 2`
  ).bind(
    user.id,
    user.email,
    saltHex,
    passwordHash,
    PASSWORD_ITERATIONS,
    new Date().toISOString()
  ).run();

  if (!result.meta.changes) {
    return jsonResponse({ error: "The two account slots are already in use." }, 409, origin);
  }

  const session = await issueSession(env, user);
  return jsonResponse({ ...session, user }, 201, origin);
}

async function handleLogin(request, env, origin) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }
  const body = await readJson(request);
  if (!body || !isValidEmail(body.email) ||
      typeof body.password !== "string" ||
      body.password.length > 128) {
    return jsonResponse({ error: "Email or password is incorrect." }, 401, origin);
  }

  const email = body.email.trim().toLowerCase();
  const now = Math.floor(Date.now() / 1000);
  const rateLimit = await env.DB.prepare(
    "SELECT attempts, window_started_at, blocked_until FROM login_attempts WHERE email = ?"
  ).bind(email).first();
  if (rateLimit?.blocked_until > now) {
    return jsonResponse({ error: "Too many attempts. Try again in 15 minutes." }, 429, origin);
  }

  const user = await env.DB.prepare(
    "SELECT id, email, password_salt, password_hash, password_iterations FROM users WHERE email = ?"
  ).bind(email).first();
  if (!user) {
    return jsonResponse({ error: "Email or password is incorrect." }, 401, origin);
  }

  const candidateHash = await derivePasswordHash(
    body.password,
    user.password_salt,
    user.password_iterations
  );
  if (!safeEqual(candidateHash, user.password_hash)) {
    await recordLoginFailure(env.DB, email, now);
    return jsonResponse({ error: "Email or password is incorrect." }, 401, origin);
  }

  await env.DB.prepare("DELETE FROM login_attempts WHERE email = ?").bind(email).run();
  const session = await issueSession(env, user);
  return jsonResponse({
    ...session,
    user: { id: user.id, email: user.email },
  }, 200, origin);
}

async function handleShorts(request, env, origin, user) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }

  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id, url, name, description, logo, subscribers, level, tags_json
       FROM shorts_channels ORDER BY created_at DESC`
    ).all();
    return jsonResponse(results.map((row) => ({
      id: row.id,
      url: row.url,
      name: row.name,
      description: row.description,
      logo: row.logo,
      subscribers: row.subscribers,
      level: row.level,
      tags: JSON.parse(row.tags_json),
    })), 200, origin);
  }

  if (!user) {
    return jsonResponse({ error: "Sign in to edit the shared collection." }, 401, origin);
  }
  const body = await readJson(request);
  const channel = normalizeShortsChannel(body);
  if (!channel) {
    return jsonResponse({ error: "Invalid Shorts channel details." }, 400, origin);
  }

  const id = crypto.randomUUID();
  const result = await env.DB.prepare(
    `INSERT INTO shorts_channels
       (id, url, name, description, logo, subscribers, level, tags_json, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(url) DO NOTHING`
  ).bind(
    id,
    channel.url,
    channel.name,
    channel.description,
    channel.logo,
    channel.subscribers,
    channel.level,
    JSON.stringify(channel.tags),
    user.id,
    new Date().toISOString()
  ).run();

  if (!result.meta.changes) {
    return jsonResponse({ error: "This channel is already in the shared collection." }, 409, origin);
  }

  return jsonResponse({ ...channel, id }, 201, origin);
}

async function handleImport(request, env, origin, user) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }
  if (!user) {
    return jsonResponse({ error: "Sign in to import this browser's channels." }, 401, origin);
  }

  const body = await readJson(request);
  if (!body || !Array.isArray(body.channels) || body.channels.length > 100) {
    return jsonResponse({ error: "Invalid channel import." }, 400, origin);
  }

  const channels = body.channels.map(normalizeShortsChannel);
  if (channels.some((channel) => !channel)) {
    return jsonResponse({ error: "One or more saved channels are invalid." }, 400, origin);
  }
  if (!channels.length) {
    return jsonResponse({ imported: 0 }, 200, origin);
  }

  const statements = channels.map((channel) =>
    env.DB.prepare(
      `INSERT INTO shorts_channels
         (id, url, name, description, logo, subscribers, level, tags_json, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(url) DO NOTHING`
    ).bind(
      crypto.randomUUID(),
      channel.url,
      channel.name,
      channel.description,
      channel.logo,
      channel.subscribers,
      channel.level,
      JSON.stringify(channel.tags),
      user.id,
      new Date().toISOString()
    )
  );
  const results = await env.DB.batch(statements);
  const imported = results.reduce((total, result) => total + result.meta.changes, 0);
  return jsonResponse({ imported }, 200, origin);
}

async function handleDeleteShort(request, env, origin, user, id) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }
  if (!user) {
    return jsonResponse({ error: "Sign in to edit the shared collection." }, 401, origin);
  }

  const result = await env.DB.prepare("DELETE FROM shorts_channels WHERE id = ?")
    .bind(id).run();
  if (!result.meta.changes) {
    return jsonResponse({ error: "Channel not found." }, 404, origin);
  }
  return emptyResponse(204, origin);
}

async function handleNavigation(request, env, origin, user) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }

  if (request.method === "GET") {
    const setting = await env.DB.prepare(
      "SELECT value_json FROM app_settings WHERE key = 'nav_order'"
    ).first();
    return jsonResponse(setting ? JSON.parse(setting.value_json) : DEFAULT_NAV_ORDER, 200, origin);
  }

  if (!user) {
    return jsonResponse({ error: "Sign in to edit the shared menu." }, 401, origin);
  }
  const body = await readJson(request);
  if (!body || !isValidNavOrder(body.order)) {
    return jsonResponse({ error: "Invalid menu order." }, 400, origin);
  }

  await env.DB.prepare(
    `INSERT INTO app_settings (key, value_json, updated_at)
     VALUES ('nav_order', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).bind(JSON.stringify(body.order), new Date().toISOString()).run();
  return jsonResponse(body.order, 200, origin);
}

async function handleYouTubeLookup(url, env, origin) {
  const handle = url.searchParams.get("handle");
  const channelId = url.searchParams.get("id");
  const validHandle = handle && /^@[\w.-]{1,30}$/.test(handle);
  const validChannelId = channelId && /^[\w-]{10,40}$/.test(channelId);
  if (Boolean(validHandle) === Boolean(validChannelId)) {
    return jsonResponse({ error: "Provide one valid channel handle or ID." }, 400, origin);
  }
  if (!env.YOUTUBE_API_KEY) {
    return jsonResponse({ error: "YouTube lookup is not configured." }, 503, origin);
  }

  const params = new URLSearchParams({
    key: env.YOUTUBE_API_KEY,
    part: "snippet,statistics",
  });
  if (validHandle) {
    params.set("forHandle", handle);
  } else {
    params.set("id", channelId);
  }

  let data;
  try {
    const response = await fetch(`${API_BASE}/channels?${params}`);
    if (!response.ok) {
      console.error("YouTube Data API returned status", response.status);
      return jsonResponse({ error: "YouTube lookup failed." }, 502, origin);
    }
    data = await response.json();
  } catch (error) {
    console.error("YouTube Data API request failed.", error);
    return jsonResponse({ error: "YouTube lookup failed." }, 502, origin);
  }

  const item = data.items?.[0];
  if (!item) {
    return jsonResponse({ error: "Channel not found." }, 404, origin);
  }

  const thumbnails = item.snippet?.thumbnails || {};
  return jsonResponse({
    name: item.snippet?.title || "",
    description: item.snippet?.description || "",
    logo: thumbnails.medium?.url || thumbnails.default?.url || "",
    subscribers: item.statistics?.hiddenSubscriberCount
      ? null
      : Number(item.statistics?.subscriberCount) || 0,
  }, 200, origin);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return emptyResponse(204, origin);
    }

    const url = new URL(request.url);
    const { pathname } = url;
    const hasDatabase = Boolean(env.DB);
    if (pathname.startsWith("/api/") && !hasDatabase) {
      return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
    }

    if (pathname === "/channels" && request.method === "GET") {
      return handleYouTubeLookup(url, env, origin);
    }

    if (pathname === "/api/auth/register" && request.method === "POST") {
      return handleRegister(request, env, origin);
    }
    if (pathname === "/api/auth/login" && request.method === "POST") {
      return handleLogin(request, env, origin);
    }
    if (pathname === "/api/auth/me" && request.method === "GET") {
      const user = await getSession(request, env);
      return user
        ? jsonResponse({ user: { id: user.id, email: user.email } }, 200, origin)
        : jsonResponse({ error: "Session expired. Sign in again." }, 401, origin);
    }
    if (pathname === "/api/auth/logout" && request.method === "POST") {
      const authorization = request.headers.get("Authorization") || "";
      const match = authorization.match(/^Bearer ([A-Za-z0-9_-]{40,64})$/);
      if (match) {
        const tokenHash = await sha256Hex(match[1]);
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
          .bind(tokenHash).run();
      }
      return emptyResponse(204, origin);
    }

    if (pathname === "/api/shorts" && ["GET", "POST"].includes(request.method)) {
      const user = request.method === "POST" ? await getSession(request, env) : null;
      return handleShorts(request, env, origin, user);
    }
    if (pathname === "/api/shorts/import" && request.method === "POST") {
      return handleImport(request, env, origin, await getSession(request, env));
    }
    const deleteMatch = pathname.match(/^\/api\/shorts\/([0-9a-f-]{36})$/i);
    if (deleteMatch && request.method === "DELETE") {
      return handleDeleteShort(
        request,
        env,
        origin,
        await getSession(request, env),
        deleteMatch[1]
      );
    }
    if (pathname === "/api/navigation" && ["GET", "PUT"].includes(request.method)) {
      const user = request.method === "PUT" ? await getSession(request, env) : null;
      return handleNavigation(request, env, origin, user);
    }

    return jsonResponse({ error: "Not found." }, 404, origin);
  },
};
