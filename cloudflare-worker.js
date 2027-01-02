const ALLOWED_ORIGINS = new Set([
  "https://aoldadaniel.github.io",
  "https://dani0wl.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
  "null",
]);

const DEFAULT_NAV_ORDER = {
  sections: ["dashboard", "library", "other"],
  dashboard: ["watching", "bookmarks"],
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
const HIDDEN_NAV_PAGE_IDS = new Set(["profile", "settings"]);

const DEFAULT_NAVIGATION = [
  {
    id: "dashboard",
    label: "Dashboard",
    items: [
      { name: "Watching", icon: "eye", page: "watching" },
      { name: "Bookmarks", icon: "bookmark", page: "bookmarks" },
    ],
  },
  {
    id: "library",
    label: "Library",
    items: [
      { name: "New Releases", icon: "sparkles", page: "new-releases" },
      { name: "Collections", icon: "layers", page: "collections" },
      { name: "Movies", icon: "film", page: "movies" },
      { name: "Series", icon: "monitor", page: "series" },
      { name: "TV Shows", icon: "tv", page: "tv-shows" },
      { name: "Stand-ups", icon: "mic", page: "stand-ups" },
      { name: "Documentaries", icon: "clapperboard", page: "documentaries" },
      { name: "YouTube", icon: "youtube", page: "youtube" },
      { name: "Shorts", icon: "shorts", page: "shorts" },
    ],
  },
  {
    id: "other",
    label: "Other",
    items: [
      { name: "History", icon: "clock", page: "history" },
      { name: "My Subtitles", icon: "captions", page: "my-subtitles" },
      { name: "Instructions", icon: "book", page: "instructions" },
      { name: "Knowledge Base", icon: "cap", page: "knowledge-base" },
    ],
  },
];

const VALID_NAV_ICONS = new Set([
  "eye",
  "user",
  "bookmark",
  "settings",
  "layers",
  "sparkles",
  "film",
  "monitor",
  "tv",
  "mic",
  "clapperboard",
  "clock",
  "captions",
  "book",
  "cap",
  "youtube",
  "shorts",
  "folder",
  "home",
  "pencil",
  "trash",
  "chevron-up",
  "chevron-down",
]);
const API_BASE = "https://www.googleapis.com/youtube/v3";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const PASSWORD_ITERATIONS = 100_000;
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

async function readJson(request, maxBytes = 16_384) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > maxBytes) {
    return null;
  }
  try {
    const text = await request.text();
    if (encoder.encode(text).byteLength > maxBytes) {
      return null;
    }
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function normalizeTag(value) {
  if (typeof value !== "string") {
    return null;
  }
  const name = value.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (!name || name.length > 40 || /[\u0000-\u001f\u007f]/.test(name)) {
    return null;
  }
  return name;
}

function normalizeTagList(values, max = 12) {
  if (!Array.isArray(values)) return [];
  const tags = [];
  const seen = new Set();
  for (const value of values) {
    const tag = normalizeTag(value);
    if (!tag) continue;
    const key = tag.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length === max) break;
  }
  return tags;
}

function isValidHexColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

async function ensureGlobalTags(db, tags, userId) {
  const uniqueTags = normalizeTagList(tags);
  if (!uniqueTags.length) return;
  const now = new Date().toISOString();
  await db.batch(uniqueTags.map((name) =>
    db.prepare(
      `INSERT INTO global_tags (id, name, normalized_name, created_by, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(normalized_name) DO NOTHING`
    ).bind(crypto.randomUUID(), name, name.toLocaleLowerCase(), userId, now)
  ));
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
  const tags = normalizeTagList(input.tags);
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
    const allowed = key === "dashboard"
      ? [...expected, ...HIDDEN_NAV_PAGE_IDS]
      : expected;
    return Array.isArray(values) &&
      new Set(values).size === values.length &&
      expected.every((page) => values.includes(page)) &&
      values.every((page) => allowed.includes(page));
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
      `SELECT cards.id, cards.target_url AS url, cards.title AS name,
              cards.description, cards.image_url AS logo, cards.metadata_json,
              tags.name AS tag
       FROM catalog_cards AS cards
       JOIN catalog_card_placements AS placements
         ON placements.card_id = cards.id AND placements.shelf_id = 'shorts-main'
       LEFT JOIN catalog_card_tags AS card_tags ON card_tags.card_id = cards.id
       LEFT JOIN global_tags AS tags ON tags.id = card_tags.tag_id
       WHERE cards.media_type = 'channel'
       ORDER BY cards.created_at DESC, tags.normalized_name`
    ).all();
    const channelById = new Map();
    for (const row of results) {
      let channel = channelById.get(row.id);
      if (!channel) {
        const metadata = JSON.parse(row.metadata_json);
        channel = {
          id: row.id,
          url: row.url,
          name: row.name,
          description: row.description,
          logo: row.logo,
          subscribers: metadata.subscribers ?? null,
          level: metadata.level || "easy",
          tags: [],
        };
        channelById.set(row.id, channel);
      }
      if (row.tag) channel.tags.push(row.tag);
    }
    return jsonResponse([...channelById.values()], 200, origin);
  }

  if (!user) {
    return jsonResponse({ error: "Sign in to edit the shared collection." }, 401, origin);
  }
  const body = await readJson(request);
  const channel = normalizeShortsChannel(body);
  if (!channel) {
    return jsonResponse({ error: "Invalid Shorts channel details." }, 400, origin);
  }

  const result = await saveShortsChannel(env.DB, user, channel);
  if (!result.placed) {
    return jsonResponse({ error: "This channel is already on the Shorts shelf." }, 409, origin);
  }
  return jsonResponse({ ...channel, id: result.id }, result.created ? 201 : 200, origin);
}

async function saveShortsChannel(db, user, channel) {
  await ensureGlobalTags(db, channel.tags, user.id);
  const existing = await db.prepare(
    "SELECT id FROM catalog_cards WHERE media_type = 'channel' AND target_url = ?"
  ).bind(channel.url).first();
  const position = await db.prepare(
    "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM catalog_card_placements WHERE shelf_id = 'shorts-main'"
  ).first();
  const id = existing?.id || crypto.randomUUID();
  const tagIds = await findGlobalTagIds(db, channel.tags);
  if (!tagIds) throw new Error("Could not save the selected tags.");

  const statements = [];
  if (!existing) {
    const createdAt = new Date().toISOString();
    statements.push(db.prepare(
      `INSERT INTO catalog_cards
         (id, shelf_id, title, description, image_url, target_url, position,
          created_by, created_at, media_type, metadata_json)
       VALUES (?, 'shorts-main', ?, ?, ?, ?, ?, ?, ?, 'channel', ?)`
    ).bind(
      id,
      channel.name,
      channel.description,
      channel.logo,
      channel.url,
      position.position,
      user.id,
      createdAt,
      JSON.stringify({ subscribers: channel.subscribers, level: channel.level })
    ));
    statements.push(...tagIds.map((tagId) => db.prepare(
      "INSERT INTO catalog_card_tags (card_id, tag_id) VALUES (?, ?)"
    ).bind(id, tagId)));
  }
  statements.push(db.prepare(
    `INSERT OR IGNORE INTO catalog_card_placements
       (card_id, shelf_id, position, created_by, created_at)
     VALUES (?, 'shorts-main', ?, ?, ?)`
  ).bind(id, position.position, user.id, new Date().toISOString()));
  const results = await db.batch(statements);
  const placementCreated = results[results.length - 1].meta.changes > 0;
  return { id, created: !existing, placed: placementCreated };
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

  await ensureGlobalTags(env.DB, channels.flatMap((channel) => channel.tags), user.id);
  let imported = 0;
  for (const channel of channels) {
    const result = await saveShortsChannel(env.DB, user, channel);
    if (result.placed) imported += 1;
  }
  return jsonResponse({ imported }, 200, origin);
}

async function handleDeleteShort(request, env, origin, user, id) {
  if (!env.DB) {
    return jsonResponse({ error: "Shared storage is not configured." }, 503, origin);
  }
  if (!user) {
    return jsonResponse({ error: "Sign in to edit the shared collection." }, 401, origin);
  }

  const result = await env.DB.prepare(
    "DELETE FROM catalog_card_placements WHERE card_id = ? AND shelf_id = 'shorts-main'"
  ).bind(id).run();
  if (!result.meta.changes) {
    return jsonResponse({ error: "Channel not found." }, 404, origin);
  }
  const remaining = await env.DB.prepare(
    "SELECT 1 FROM catalog_card_placements WHERE card_id = ? LIMIT 1"
  ).bind(id).first();
  if (!remaining) await env.DB.prepare("DELETE FROM catalog_cards WHERE id = ?").bind(id).run();
  return emptyResponse(204, origin);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isValidPageId(id) {
  return typeof id === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(id);
}

function isValidNavigation(navigation, pageIds, shelfMap) {
  if (!Array.isArray(navigation) || navigation.length < 1 || navigation.length > 10) {
    return false;
  }

  const sectionIds = new Set();
  const pageItems = new Set();
  const folderIds = new Set();
  const shelfLinks = new Set();
  let nodeCount = 0;
  const validateNode = (node, depth = 0) => {
    if (!node || typeof node !== "object" || depth > 12 || ++nodeCount > 300 ||
        typeof node.name !== "string" ||
        !node.name.trim() ||
        node.name.length > 60 ||
        (node.customName != null &&
          (typeof node.customName !== "string" || !node.customName.trim() || node.customName.length > 60)) ||
        !VALID_NAV_ICONS.has(node.icon) ||
        (node.children != null && (!Array.isArray(node.children) || node.children.length > 60))) {
      return false;
    }

    const children = node.children || [];
    if (node.type === "folder") {
      if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(node.id) || folderIds.has(node.id) ||
          node.page != null || node.shelfId != null) {
        return false;
      }
      folderIds.add(node.id);
    } else if (node.type === "shelf") {
      const shelf = shelfMap.get(node.shelfId);
      if (typeof node.shelfId !== "string" || !shelf || shelf.pageId !== node.page ||
          HIDDEN_NAV_PAGE_IDS.has(node.page) ||
          shelfLinks.has(node.shelfId) || children.length > 0) {
        return false;
      }
      shelfLinks.add(node.shelfId);
    } else if ((node.type == null || node.type === "page") &&
        isValidPageId(node.page) && pageIds.has(node.page) &&
        !HIDDEN_NAV_PAGE_IDS.has(node.page) && !pageItems.has(node.page) &&
        node.shelfId == null) {
      pageItems.add(node.page);
    } else {
      return false;
    }
    return children.every((child) => validateNode(child, depth + 1));
  };

  for (const section of navigation) {
    if (!section || typeof section !== "object" ||
        !/^[a-z0-9][a-z0-9-]{0,39}$/.test(section.id) ||
        typeof section.label !== "string" ||
        !section.label.trim() ||
        section.label.length > 50 ||
        !Array.isArray(section.items) ||
        section.items.length > 60 ||
        sectionIds.has(section.id)) {
      return false;
    }

    sectionIds.add(section.id);
    if (!section.items.every((item) => validateNode(item))) return false;
  }

  const requiredPages = Object.entries(DEFAULT_NAV_ORDER)
    .filter(([key]) => key !== "sections")
    .flatMap(([, items]) => items);
  return requiredPages.every((page) => pageItems.has(page));
}

async function getPageIds(db) {
  const { results } = await db.prepare("SELECT id FROM site_pages").all();
  return new Set(results.map((row) => row.id));
}

async function getShelfMap(db) {
  const { results } = await db.prepare("SELECT id, page_id, title FROM site_shelves").all();
  return new Map(results.map((row) => [row.id, { pageId: row.page_id, title: row.title }]));
}

function cleanNavigationItems(items, pageIds, shelfMap) {
  const cleaned = [];
  for (const item of items) {
    if (item.type === "shelf") {
      const shelf = shelfMap.get(item.shelfId);
      if (!shelf || !pageIds.has(shelf.pageId) || HIDDEN_NAV_PAGE_IDS.has(shelf.pageId)) continue;
      item.page = shelf.pageId;
      item.name = shelf.title;
      cleaned.push(item);
      continue;
    }
    if (item.type === "folder") {
      item.children = cleanNavigationItems(item.children || [], pageIds, shelfMap);
      cleaned.push(item);
      continue;
    }
    if (HIDDEN_NAV_PAGE_IDS.has(item.page)) {
      cleaned.push(...cleanNavigationItems(item.children || [], pageIds, shelfMap));
      continue;
    }
    if (!pageIds.has(item.page)) {
      cleaned.push(...cleanNavigationItems(item.children || [], pageIds, shelfMap));
      continue;
    }
    item.children = cleanNavigationItems(item.children || [], pageIds, shelfMap);
    cleaned.push(item);
  }
  return cleaned;
}

function findNavigationNode(navigation, type, id) {
  const findInItems = (items) => {
    for (const item of items) {
      if ((type === "page" && item.page === id) || (type === "folder" && item.id === id)) {
        return item;
      }
      const child = findInItems(item.children || []);
      if (child) return child;
    }
    return null;
  };
  for (const section of navigation) {
    const node = findInItems(section.items);
    if (node) return node;
  }
  return null;
}

function removePageFromNavigation(items, pageId) {
  return items.flatMap((item) => {
    if (item.page === pageId && item.type !== "shelf") {
      return removePageFromNavigation(item.children || [], pageId);
    }
    if (item.type === "shelf" && item.page === pageId) return [];
    item.children = removePageFromNavigation(item.children || [], pageId);
    return [item];
  });
}

function legacyOrderToNavigation(order) {
  const navigation = clone(DEFAULT_NAVIGATION);
  const sectionOrder = order.sections || DEFAULT_NAV_ORDER.sections;
  navigation.sort((a, b) => sectionOrder.indexOf(a.id) - sectionOrder.indexOf(b.id));
  for (const section of navigation) {
    const itemOrder = order[section.id] || [];
    section.items.sort(
      (a, b) => itemOrder.indexOf(a.page) - itemOrder.indexOf(b.page)
    );
  }
  return navigation;
}

async function loadNavigation(db, user = null) {
  const pageIds = await getPageIds(db);
  const shelfMap = await getShelfMap(db);
  if (user) {
    const userSetting = await db.prepare(
      "SELECT navigation_json FROM user_navigation WHERE user_id = ?"
    ).bind(user.id).first();
    if (userSetting) {
      const navigation = JSON.parse(userSetting.navigation_json);
      for (const section of navigation) {
        section.items = cleanNavigationItems(section.items, pageIds, shelfMap);
      }
      if (!isValidNavigation(navigation, pageIds, shelfMap)) {
        throw new Error("Stored navigation configuration is invalid.");
      }
      return navigation;
    }
  }

  const setting = await db.prepare(
    "SELECT value_json FROM app_settings WHERE key = 'navigation'"
  ).first();
  if (setting) {
    const navigation = JSON.parse(setting.value_json);
    for (const section of navigation) {
      section.items = cleanNavigationItems(section.items, pageIds, shelfMap);
    }
    if (!isValidNavigation(navigation, pageIds, shelfMap)) {
      throw new Error("Stored navigation configuration is invalid.");
    }
    return navigation;
  }

  const legacySetting = await db.prepare(
    "SELECT value_json FROM app_settings WHERE key = 'nav_order'"
  ).first();
  if (legacySetting) {
    const legacyOrder = JSON.parse(legacySetting.value_json);
    if (isValidNavOrder(legacyOrder)) {
      return legacyOrderToNavigation(legacyOrder);
    }
  }
  return clone(DEFAULT_NAVIGATION);
}

function userNavigationSettingStatement(db, userId, navigation) {
  return db.prepare(
    `INSERT INTO user_navigation (user_id, navigation_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       navigation_json = excluded.navigation_json,
       updated_at = excluded.updated_at`
  ).bind(userId, JSON.stringify(navigation), new Date().toISOString());
}

async function handleNavigation(request, env, origin, user) {
  if (request.method === "GET") {
    return jsonResponse(await loadNavigation(env.DB, user), 200, origin);
  }
  if (!user) {
    return jsonResponse({ error: "Sign in to save your menu order." }, 401, origin);
  }

  const body = await readJson(request);
  let navigation = body?.navigation;
  if (!navigation && isValidNavOrder(body?.order)) {
    navigation = legacyOrderToNavigation(body.order);
  }
  const [pageIds, shelfMap] = await Promise.all([
    getPageIds(env.DB),
    getShelfMap(env.DB),
  ]);
  if (!isValidNavigation(navigation, pageIds, shelfMap)) {
    return jsonResponse({ error: "Invalid menu configuration." }, 400, origin);
  }

  await userNavigationSettingStatement(env.DB, user.id, navigation).run();
  return jsonResponse(navigation, 200, origin);
}

async function handleSite(request, env, origin, user = null) {
  const [pageRows, shelfRows, cardRows, tagRows] = await Promise.all([
    env.DB.prepare(
      "SELECT id, title, description, is_system, position FROM site_pages ORDER BY position, title"
    ).all(),
    env.DB.prepare(
      "SELECT id, page_id, title, position FROM site_shelves ORDER BY page_id, position, title"
    ).all(),
    env.DB.prepare(
      `SELECT placements.shelf_id, placements.position,
              cards.id, cards.title, cards.description, cards.image_url,
              cards.target_url, cards.media_type, cards.metadata_json,
              tags.id AS tag_id, tags.name AS tag_name, tags.color AS tag_color
       FROM catalog_card_placements AS placements
       JOIN catalog_cards AS cards ON cards.id = placements.card_id
       LEFT JOIN catalog_card_tags AS card_tags ON card_tags.card_id = cards.id
       LEFT JOIN global_tags AS tags ON tags.id = card_tags.tag_id
       ORDER BY placements.shelf_id, placements.position, cards.title, tags.normalized_name`
    ).all(),
    env.DB.prepare(
      "SELECT id, name, color FROM global_tags ORDER BY normalized_name"
    ).all(),
  ]);

  const pages = pageRows.results.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    isSystem: Boolean(row.is_system),
    position: row.position,
    shelves: [],
  }));
  const pageById = new Map(pages.map((page) => [page.id, page]));
  const shelfById = new Map();
  for (const row of shelfRows.results) {
    const page = pageById.get(row.page_id);
    if (!page) continue;
    const shelf = { id: row.id, title: row.title, position: row.position, cards: [] };
    page.shelves.push(shelf);
    shelfById.set(shelf.id, shelf);
  }

  const placementById = new Map();
  for (const row of cardRows.results) {
    const shelf = shelfById.get(row.shelf_id);
    if (!shelf) continue;
    const placementKey = `${row.shelf_id}:${row.id}`;
    let card = placementById.get(placementKey);
    if (!card) {
      card = {
        id: row.id,
        title: row.title,
        description: row.description,
        imageUrl: row.image_url,
        targetUrl: row.target_url,
        position: row.position,
        mediaType: row.media_type,
        metadata: JSON.parse(row.metadata_json),
        tags: [],
      };
      placementById.set(placementKey, card);
      shelf.cards.push(card);
    }
    if (row.tag_id) {
      card.tags.push({ id: row.tag_id, name: row.tag_name, color: row.tag_color });
    }
  }

  const navigation = await loadNavigation(env.DB, user);
  return jsonResponse({
    pages,
    tags: tagRows.results.map((row) => ({ id: row.id, name: row.name, color: row.color })),
    navigation,
  }, 200, origin);
}

async function getOrCreateProfile(env, user) {
  const existing = await env.DB.prepare(
    `SELECT user_profiles.display_name, user_profiles.avatar_data_url,
            user_profiles.theme, user_profiles.settings_json, users.email, users.created_at
     FROM users
     LEFT JOIN user_profiles ON user_profiles.user_id = users.id
     WHERE users.id = ?`
  ).bind(user.id).first();
  if (!existing) {
    return null;
  }

  if (existing.theme == null) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO user_profiles (user_id, theme, updated_at)
       VALUES (?, 'system', ?)`
    ).bind(user.id, new Date().toISOString()).run();
    return getOrCreateProfile(env, user);
  }

  return {
    email: existing.email,
    createdAt: existing.created_at,
    displayName: existing.display_name,
    avatarDataUrl: existing.avatar_data_url,
    theme: existing.theme,
    settings: JSON.parse(existing.settings_json),
  };
}

async function handleProfile(request, env, origin, user) {
  if (!user) {
    return jsonResponse({ error: "Sign in to view your profile." }, 401, origin);
  }
  if (request.method === "GET") {
    return jsonResponse(await getOrCreateProfile(env, user), 200, origin);
  }

  const body = await readJson(request, 180_000);
  if (!body || (body.displayName != null &&
      (typeof body.displayName !== "string" || body.displayName.trim().length > 80))) {
    return jsonResponse({ error: "Invalid profile settings." }, 400, origin);
  }
  if (body.avatarDataUrl != null &&
      (typeof body.avatarDataUrl !== "string" ||
       body.avatarDataUrl.length > 150_000 ||
       (body.avatarDataUrl && !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.avatarDataUrl)))) {
    return jsonResponse({ error: "Profile image must be a small PNG, JPEG, or WebP." }, 400, origin);
  }
  if (body.theme != null && !["system", "night-owl", "tokyo-night"].includes(body.theme)) {
    return jsonResponse({ error: "Choose System, Night Owl, or Tokyo Night." }, 400, origin);
  }

  const current = await getOrCreateProfile(env, user);
  const settings = { ...current.settings };
  if (body.settings != null) {
    if (typeof body.settings !== "object" || Array.isArray(body.settings)) {
      return jsonResponse({ error: "Invalid profile settings." }, 400, origin);
    }
    for (const [key, value] of Object.entries(body.settings)) {
      if (key === "language") {
        if (!["en", "ru", "it", "es"].includes(value)) {
          return jsonResponse({ error: "Choose English, Russian, Italian, or Spanish." }, 400, origin);
        }
      } else if (!["autoplay", "subtitles", "notifications", "compactCards", "reducedMotion"].includes(key) ||
          typeof value !== "boolean") {
        return jsonResponse({ error: "Invalid profile settings." }, 400, origin);
      }
      settings[key] = value;
    }
  }

  const profile = {
    displayName: body.displayName == null
      ? current.displayName
      : body.displayName.trim(),
    avatarDataUrl: body.avatarDataUrl == null
      ? current.avatarDataUrl
      : body.avatarDataUrl,
    theme: body.theme || current.theme,
    settings,
  };
  await env.DB.prepare(
    `INSERT INTO user_profiles
       (user_id, display_name, avatar_data_url, theme, settings_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       display_name = excluded.display_name,
       avatar_data_url = excluded.avatar_data_url,
       theme = excluded.theme,
       settings_json = excluded.settings_json,
       updated_at = excluded.updated_at`
  ).bind(
    user.id,
    profile.displayName,
    profile.avatarDataUrl,
    profile.theme,
    JSON.stringify(profile.settings),
    new Date().toISOString()
  ).run();
  return jsonResponse({ ...profile, email: current.email, createdAt: current.createdAt }, 200, origin);
}

async function handleUsage(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to view your usage statistics." }, 401, origin);

  if (request.method === "GET") {
    const end = new Date();
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 29);
    const endDate = end.toISOString().slice(0, 10);
    const startDate = start.toISOString().slice(0, 10);
    const [dailyRows, toolRows, pageRows] = await Promise.all([
      env.DB.prepare(
        `SELECT usage_date, SUM(active_seconds) AS active_seconds
         FROM user_usage_daily
         WHERE user_id = ? AND usage_date BETWEEN ? AND ?
         GROUP BY usage_date`
      ).bind(user.id, startDate, endDate).all(),
      env.DB.prepare(
        `SELECT tool_id, SUM(opens) AS opens, SUM(active_seconds) AS active_seconds
         FROM user_usage_daily WHERE user_id = ?
         GROUP BY tool_id`
      ).bind(user.id).all(),
      env.DB.prepare("SELECT id, title FROM site_pages").all(),
    ]);

    const dailyByDate = new Map(dailyRows.results.map((row) =>
      [row.usage_date, row.active_seconds]
    ));
    const daily = [];
    for (let offset = 0; offset < 30; offset += 1) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + offset);
      const dateString = date.toISOString().slice(0, 10);
      daily.push({ date: dateString, seconds: dailyByDate.get(dateString) || 0 });
    }

    const pageNames = new Map(pageRows.results.map((row) => [row.id, row.title]));
    const tools = toolRows.results.map((row) => ({
      toolId: row.tool_id,
      toolName: row.tool_id === "search" ? "Search"
        : row.tool_id === "home" ? "Home"
          : pageNames.get(row.tool_id) || "Removed page",
      opens: row.opens,
      seconds: row.active_seconds,
    }));
    return jsonResponse({ daily, tools }, 200, origin);
  }

  const body = await readJson(request);
  const toolId = body?.toolId;
  const opens = body?.opens ?? 0;
  const activeSeconds = body?.activeSeconds ?? 0;
  if ((!isValidPageId(toolId) && toolId !== "search") ||
      !Number.isInteger(opens) || opens < 0 || opens > 1 ||
      !Number.isInteger(activeSeconds) || activeSeconds < 0 || activeSeconds > 60 ||
      (!opens && !activeSeconds)) {
    return jsonResponse({ error: "Invalid usage entry." }, 400, origin);
  }
  if (!["home", "search"].includes(toolId) &&
      !await env.DB.prepare("SELECT id FROM site_pages WHERE id = ?").bind(toolId).first()) {
    return jsonResponse({ error: "Tool not found." }, 404, origin);
  }

  await env.DB.prepare(
    `INSERT INTO user_usage_daily (user_id, usage_date, tool_id, opens, active_seconds)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, usage_date, tool_id) DO UPDATE SET
       opens = user_usage_daily.opens + excluded.opens,
       active_seconds = user_usage_daily.active_seconds + excluded.active_seconds`
  ).bind(user.id, new Date().toISOString().slice(0, 10), toolId, opens, activeSeconds).run();
  return jsonResponse({ saved: true }, 202, origin);
}

async function handleHomeTools(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to manage favorite tools." }, 401, origin);

  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT page_id FROM user_home_tools WHERE user_id = ? ORDER BY position"
    ).bind(user.id).all();
    return jsonResponse(results.map((row) => row.page_id), 200, origin);
  }

  const body = await readJson(request);
  const pageIds = body?.pageIds;
  if (!Array.isArray(pageIds) || pageIds.length > 30 ||
      pageIds.some((id) => !isValidPageId(id)) || new Set(pageIds).size !== pageIds.length) {
    return jsonResponse({ error: "Choose up to 30 unique favorite tools." }, 400, origin);
  }
  const existingPageIds = await getPageIds(env.DB);
  if (pageIds.some((id) => !existingPageIds.has(id))) {
    return jsonResponse({ error: "One or more favorite pages no longer exist." }, 400, origin);
  }

  await env.DB.batch([
    env.DB.prepare("DELETE FROM user_home_tools WHERE user_id = ?").bind(user.id),
    ...pageIds.map((pageId, position) => env.DB.prepare(
      "INSERT INTO user_home_tools (user_id, page_id, position) VALUES (?, ?, ?)"
    ).bind(user.id, pageId, position)),
  ]);
  return jsonResponse(pageIds, 200, origin);
}

async function handleCreatePage(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to add a page." }, 401, origin);
  const body = await readJson(request);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 60) {
    return jsonResponse({ error: "Page title must be 1–60 characters." }, 400, origin);
  }

  const navigation = await loadNavigation(env.DB, user);
  const section = navigation.find((item) => item.id === body?.sectionId);
  if (!section) return jsonResponse({ error: "Choose a valid sidebar section." }, 400, origin);

  let destination = section.items;
  if (body.parentType != null || body.parentId != null) {
    if (!["page", "folder"].includes(body.parentType) ||
        typeof body.parentId !== "string") {
      return jsonResponse({ error: "Choose a valid parent page or folder." }, 400, origin);
    }
    const parent = findNavigationNode([section], body.parentType, body.parentId);
    if (!parent) {
      return jsonResponse({ error: "The parent page or folder was not found in this section." }, 404, origin);
    }
    parent.children ||= [];
    destination = parent.children;
  }

  const id = `page-${crypto.randomUUID()}`;
  const shelfId = crypto.randomUUID();
  const now = new Date().toISOString();
  destination.push({ type: "page", name: title, icon: "folder", page: id, children: [] });
  const position = await env.DB.prepare(
    "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM site_pages"
  ).first();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO site_pages (id, title, description, is_system, position, created_by, created_at)
       VALUES (?, ?, '', 0, ?, ?, ?)`
    ).bind(id, title, position.position, user.id, now),
    env.DB.prepare(
      `INSERT INTO site_shelves (id, page_id, title, position, created_by, created_at)
       VALUES (?, ?, 'First shelf', 0, ?, ?)`
    ).bind(shelfId, id, user.id, now),
    userNavigationSettingStatement(env.DB, user.id, navigation),
  ]);
  return jsonResponse({ id }, 201, origin);
}

async function handleDeletePage(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to remove a page." }, 401, origin);
  const page = await env.DB.prepare(
    "SELECT is_system FROM site_pages WHERE id = ?"
  ).bind(id).first();
  if (!page) return jsonResponse({ error: "Page not found." }, 404, origin);
  if (page.is_system) {
    return jsonResponse({ error: "Built-in pages cannot be removed." }, 400, origin);
  }

  const fallbackShelf = await env.DB.prepare(
    "SELECT id FROM site_shelves WHERE page_id != ? ORDER BY page_id, position LIMIT 1"
  ).bind(id).first();
  if (!fallbackShelf) {
    return jsonResponse({ error: "Keep at least one shelf outside this page before removing it." }, 400, origin);
  }
  const { results: affectedRows } = await env.DB.prepare(
    `SELECT DISTINCT cards.id
     FROM catalog_cards AS cards
     LEFT JOIN catalog_card_placements AS placements ON placements.card_id = cards.id
     LEFT JOIN site_shelves AS shelves ON shelves.id = placements.shelf_id
     WHERE cards.shelf_id IN (SELECT id FROM site_shelves WHERE page_id = ?)
        OR shelves.page_id = ?`
  ).bind(id, id).all();
  const affectedCardIds = affectedRows.map((row) => row.id);
  const navigation = await loadNavigation(env.DB, user);
  for (const section of navigation) {
    section.items = removePageFromNavigation(section.items, id);
  }
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE catalog_cards SET shelf_id = ? WHERE shelf_id IN (SELECT id FROM site_shelves WHERE page_id = ?)"
    ).bind(fallbackShelf.id, id),
    env.DB.prepare("DELETE FROM site_pages WHERE id = ? AND is_system = 0").bind(id),
    userNavigationSettingStatement(env.DB, user.id, navigation),
  ]);
  if (affectedCardIds.length) {
    const placeholders = affectedCardIds.map(() => "?").join(", ");
    await env.DB.prepare(
      `DELETE FROM catalog_cards
       WHERE id IN (${placeholders})
         AND NOT EXISTS (
           SELECT 1 FROM catalog_card_placements
           WHERE catalog_card_placements.card_id = catalog_cards.id
         )`
    ).bind(...affectedCardIds).run();
  }
  return emptyResponse(204, origin);
}

async function handleCreateShelf(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to add a shelf." }, 401, origin);
  const body = await readJson(request);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 80 || !isValidPageId(body?.pageId)) {
    return jsonResponse({ error: "Provide a page and a shelf title (1–80 characters)." }, 400, origin);
  }
  const page = await env.DB.prepare("SELECT id FROM site_pages WHERE id = ?")
    .bind(body.pageId).first();
  if (!page) return jsonResponse({ error: "Page not found." }, 404, origin);

  const nextPosition = await env.DB.prepare(
    "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM site_shelves WHERE page_id = ?"
  ).bind(body.pageId).first();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO site_shelves (id, page_id, title, position, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(id, body.pageId, title, nextPosition.position, user.id, new Date().toISOString()).run();
  return jsonResponse({ id }, 201, origin);
}

async function handleUpdateShelf(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to edit shelves." }, 401, origin);
  const body = await readJson(request);
  const shelf = await env.DB.prepare(
    "SELECT page_id, position FROM site_shelves WHERE id = ?"
  ).bind(id).first();
  if (!shelf) return jsonResponse({ error: "Shelf not found." }, 404, origin);

  if (body?.direction === "up" || body?.direction === "down") {
    const { results } = await env.DB.prepare(
      "SELECT id FROM site_shelves WHERE page_id = ? ORDER BY position, title"
    ).bind(shelf.page_id).all();
    const ids = results.map((row) => row.id);
    const currentIndex = ids.indexOf(id);
    const nextIndex = currentIndex + (body.direction === "up" ? -1 : 1);
    if (nextIndex < 0 || nextIndex >= ids.length) {
      return jsonResponse({ error: "This shelf is already at the edge." }, 400, origin);
    }
    [ids[currentIndex], ids[nextIndex]] = [ids[nextIndex], ids[currentIndex]];
    await env.DB.batch(ids.map((shelfId, position) =>
      env.DB.prepare("UPDATE site_shelves SET position = ? WHERE id = ?")
        .bind(position, shelfId)
    ));
    return jsonResponse({ moved: true }, 200, origin);
  }

  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 80) {
    return jsonResponse({ error: "Shelf title must be 1–80 characters." }, 400, origin);
  }
  await env.DB.prepare("UPDATE site_shelves SET title = ? WHERE id = ?")
    .bind(title, id).run();
  return jsonResponse({ id, title }, 200, origin);
}

async function handleDeleteShelf(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to remove shelves." }, 401, origin);
  const shelf = await env.DB.prepare("SELECT page_id FROM site_shelves WHERE id = ?").bind(id).first();
  if (!shelf) return jsonResponse({ error: "Shelf not found." }, 404, origin);
  const fallbackShelf = await env.DB.prepare(
    "SELECT id FROM site_shelves WHERE id != ? ORDER BY page_id, position LIMIT 1"
  ).bind(id).first();
  if (!fallbackShelf) {
    return jsonResponse({ error: "Keep at least one shelf before removing this one." }, 400, origin);
  }
  const { results: affectedRows } = await env.DB.prepare(
    `SELECT DISTINCT cards.id
     FROM catalog_cards AS cards
     LEFT JOIN catalog_card_placements AS placements ON placements.card_id = cards.id
     WHERE cards.shelf_id = ? OR placements.shelf_id = ?`
  ).bind(id, id).all();
  const affectedCardIds = affectedRows.map((row) => row.id);
  await env.DB.prepare("UPDATE catalog_cards SET shelf_id = ? WHERE shelf_id = ?")
    .bind(fallbackShelf.id, id).run();
  const result = await env.DB.prepare("DELETE FROM site_shelves WHERE id = ?")
    .bind(id).run();
  if (!result.meta.changes) return jsonResponse({ error: "Shelf not found." }, 404, origin);
  if (affectedCardIds.length) {
    const placeholders = affectedCardIds.map(() => "?").join(", ");
    await env.DB.prepare(
      `DELETE FROM catalog_cards
       WHERE id IN (${placeholders})
         AND NOT EXISTS (
           SELECT 1 FROM catalog_card_placements
           WHERE catalog_card_placements.card_id = catalog_cards.id
         )`
    ).bind(...affectedCardIds).run();
  }
  return emptyResponse(204, origin);
}

function normalizeCatalogCard(input) {
  if (!input || typeof input !== "object") return null;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim().slice(0, 1000) : "";
  const imageUrl = typeof input.imageUrl === "string" ? input.imageUrl.trim() : "";
  const targetUrl = typeof input.targetUrl === "string" ? input.targetUrl.trim() : "";
  const tags = normalizeTagList(input.tags);
  const mediaTypes = ["general", "channel", "video", "movie", "series"];
  if (input.mediaType != null && !mediaTypes.includes(input.mediaType)) return null;
  const mediaType = input.mediaType || "general";
  const sourceMetadata = input.metadata && typeof input.metadata === "object" &&
      !Array.isArray(input.metadata)
    ? input.metadata
    : {};
  const subscribers = Number.isSafeInteger(sourceMetadata.subscribers) && sourceMetadata.subscribers >= 0
    ? sourceMetadata.subscribers
    : null;
  const level = ["easy", "medium", "hard"].includes(sourceMetadata.level)
    ? sourceMetadata.level
    : "easy";
  const metadata = mediaType === "channel" ? { subscribers, level } : {};
  if (!title || title.length > 120 || tags.length > 12) return null;
  for (const url of [imageUrl, targetUrl]) {
    if (!url) continue;
    try {
      if (new URL(url).protocol !== "https:") return null;
    } catch {
      return null;
    }
  }
  return { title, description, imageUrl, targetUrl, tags, mediaType, metadata };
}

async function findGlobalTagIds(db, names) {
  if (!names.length) return [];
  const normalized = names.map((name) => name.toLocaleLowerCase());
  const placeholders = normalized.map(() => "?").join(", ");
  const { results } = await db.prepare(
    `SELECT id, normalized_name FROM global_tags WHERE normalized_name IN (${placeholders})`
  ).bind(...normalized).all();
  if (results.length !== normalized.length) return null;
  const idsByName = new Map(results.map((row) => [row.normalized_name, row.id]));
  return normalized.map((name) => idsByName.get(name));
}

async function handleCreateCard(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to add cards." }, 401, origin);
  const body = await readJson(request);
  const card = normalizeCatalogCard(body);
  if (!card || !isValidPageId(body?.shelfId)) {
    return jsonResponse({ error: "Invalid card details." }, 400, origin);
  }
  const shelf = await env.DB.prepare("SELECT id FROM site_shelves WHERE id = ?")
    .bind(body.shelfId).first();
  if (!shelf) return jsonResponse({ error: "Shelf not found." }, 404, origin);
  await ensureGlobalTags(env.DB, card.tags, user.id);
  const tagIds = await findGlobalTagIds(env.DB, card.tags);
  if (!tagIds) {
    return jsonResponse({ error: "Could not save the selected tags." }, 400, origin);
  }
  const position = await env.DB.prepare(
    "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM catalog_card_placements WHERE shelf_id = ?"
  ).bind(body.shelfId).first();
  const id = crypto.randomUUID();
  const statements = [
    env.DB.prepare(
      `INSERT INTO catalog_cards
         (id, shelf_id, title, description, image_url, target_url, position,
          created_by, created_at, media_type, metadata_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      body.shelfId,
      card.title,
      card.description,
      card.imageUrl,
      card.targetUrl,
      position.position,
      user.id,
      new Date().toISOString(),
      card.mediaType,
      JSON.stringify(card.metadata)
    ),
    env.DB.prepare(
      `INSERT INTO catalog_card_placements
         (card_id, shelf_id, position, created_by, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(id, body.shelfId, position.position, user.id, new Date().toISOString()),
    ...tagIds.map((tagId) => env.DB.prepare(
      "INSERT INTO catalog_card_tags (card_id, tag_id) VALUES (?, ?)"
    ).bind(id, tagId)),
  ];
  await env.DB.batch(statements);
  return jsonResponse({ ...card, id }, 201, origin);
}

async function handleUpdateCard(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to edit cards." }, 401, origin);
  const body = await readJson(request);
  const card = normalizeCatalogCard(body);
  if (!card) return jsonResponse({ error: "Invalid card details." }, 400, origin);
  const existing = await env.DB.prepare("SELECT id FROM catalog_cards WHERE id = ?")
    .bind(id).first();
  if (!existing) return jsonResponse({ error: "Card not found." }, 404, origin);
  await ensureGlobalTags(env.DB, card.tags, user.id);
  const tagIds = await findGlobalTagIds(env.DB, card.tags);
  if (!tagIds) {
    return jsonResponse({ error: "Could not save the selected tags." }, 400, origin);
  }
  const statements = [
    env.DB.prepare(
      `UPDATE catalog_cards
       SET title = ?, description = ?, image_url = ?, target_url = ?,
           media_type = ?, metadata_json = ?
       WHERE id = ?`
    ).bind(
      card.title,
      card.description,
      card.imageUrl,
      card.targetUrl,
      card.mediaType,
      JSON.stringify(card.metadata),
      id
    ),
    env.DB.prepare("DELETE FROM catalog_card_tags WHERE card_id = ?").bind(id),
    ...tagIds.map((tagId) => env.DB.prepare(
      "INSERT INTO catalog_card_tags (card_id, tag_id) VALUES (?, ?)"
    ).bind(id, tagId)),
  ];
  await env.DB.batch(statements);
  return jsonResponse({ ...card, id }, 200, origin);
}

async function handleDeleteCard(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to remove cards." }, 401, origin);
  const result = await env.DB.prepare("DELETE FROM catalog_cards WHERE id = ?")
    .bind(id).run();
  if (!result.meta.changes) return jsonResponse({ error: "Card not found." }, 404, origin);
  return emptyResponse(204, origin);
}

async function handleCreatePlacement(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to place cards." }, 401, origin);
  const body = await readJson(request);
  if (!body || typeof body.cardId !== "string" || !isValidPageId(body.shelfId)) {
    return jsonResponse({ error: "Choose a card and a destination shelf." }, 400, origin);
  }
  const [card, shelf, existing] = await Promise.all([
    env.DB.prepare("SELECT id FROM catalog_cards WHERE id = ?").bind(body.cardId).first(),
    env.DB.prepare("SELECT id FROM site_shelves WHERE id = ?").bind(body.shelfId).first(),
    env.DB.prepare(
      "SELECT card_id FROM catalog_card_placements WHERE card_id = ? AND shelf_id = ?"
    ).bind(body.cardId, body.shelfId).first(),
  ]);
  if (!card) return jsonResponse({ error: "Card not found." }, 404, origin);
  if (!shelf) return jsonResponse({ error: "Shelf not found." }, 404, origin);
  if (existing) return jsonResponse({ linked: false }, 200, origin);

  const position = await env.DB.prepare(
    "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM catalog_card_placements WHERE shelf_id = ?"
  ).bind(body.shelfId).first();
  await env.DB.prepare(
    `INSERT INTO catalog_card_placements
       (card_id, shelf_id, position, created_by, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).bind(
    body.cardId,
    body.shelfId,
    position.position,
    user.id,
    new Date().toISOString()
  ).run();
  return jsonResponse({ linked: true }, 201, origin);
}

async function handleDeletePlacement(request, env, origin, user) {
  if (!user) return jsonResponse({ error: "Sign in to remove cards from shelves." }, 401, origin);
  const body = await readJson(request);
  if (!body || typeof body.cardId !== "string" || !isValidPageId(body.shelfId)) {
    return jsonResponse({ error: "Choose a card and its shelf." }, 400, origin);
  }
  const result = await env.DB.prepare(
    "DELETE FROM catalog_card_placements WHERE card_id = ? AND shelf_id = ?"
  ).bind(body.cardId, body.shelfId).run();
  if (!result.meta.changes) {
    return jsonResponse({ error: "Card placement not found." }, 404, origin);
  }
  const remaining = await env.DB.prepare(
    "SELECT 1 FROM catalog_card_placements WHERE card_id = ? LIMIT 1"
  ).bind(body.cardId).first();
  if (!remaining) {
    await env.DB.prepare("DELETE FROM catalog_cards WHERE id = ?").bind(body.cardId).run();
  }
  return emptyResponse(204, origin);
}

async function handleReorderPlacements(request, env, origin, user, shelfId) {
  if (!user) return jsonResponse({ error: "Sign in to reorder cards." }, 401, origin);
  const body = await readJson(request);
  const cardIds = body?.cardIds;
  if (!Array.isArray(cardIds) || cardIds.length > 500 ||
      cardIds.some((id) => typeof id !== "string") ||
      new Set(cardIds).size !== cardIds.length) {
    return jsonResponse({ error: "Invalid shelf order." }, 400, origin);
  }
  const { results } = await env.DB.prepare(
    "SELECT card_id FROM catalog_card_placements WHERE shelf_id = ? ORDER BY position, card_id"
  ).bind(shelfId).all();
  const currentIds = results.map((row) => row.card_id);
  if (currentIds.length !== cardIds.length ||
      currentIds.some((id) => !cardIds.includes(id))) {
    return jsonResponse({ error: "Shelf contents changed; reload and try again." }, 409, origin);
  }
  if (cardIds.length) {
    await env.DB.batch(cardIds.map((id, position) =>
      env.DB.prepare(
        "UPDATE catalog_card_placements SET position = ? WHERE card_id = ? AND shelf_id = ?"
      ).bind(position, id, shelfId)
    ));
  }
  return jsonResponse({ reordered: true }, 200, origin);
}

async function handleTags(request, env, origin, user) {
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, name, color FROM global_tags ORDER BY normalized_name"
    ).all();
    return jsonResponse(results, 200, origin);
  }
  if (!user) return jsonResponse({ error: "Sign in to add shared tags." }, 401, origin);

  const body = await readJson(request);
  const name = normalizeTag(body?.name);
  if (!name) return jsonResponse({ error: "Tag must be 1–40 characters." }, 400, origin);
  const normalized = name.toLocaleLowerCase();
  await env.DB.prepare(
    `INSERT INTO global_tags (id, name, normalized_name, color, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(normalized_name) DO NOTHING`
  ).bind(
    crypto.randomUUID(),
    name,
    normalized,
    isValidHexColor(body.color) ? body.color : "#7aa2f7",
    user.id,
    new Date().toISOString()
  ).run();
  const tag = await env.DB.prepare(
    "SELECT id, name, color FROM global_tags WHERE normalized_name = ?"
  ).bind(normalized).first();
  return jsonResponse(tag, 200, origin);
}

async function handleUpdateTag(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to edit shared tags." }, 401, origin);
  const body = await readJson(request);
  const name = normalizeTag(body?.name);
  if (!name || !isValidHexColor(body?.color)) {
    return jsonResponse({ error: "Provide a tag name and a valid color." }, 400, origin);
  }
  const normalized = name.toLocaleLowerCase();
  const conflict = await env.DB.prepare(
    "SELECT id FROM global_tags WHERE normalized_name = ? AND id != ?"
  ).bind(normalized, id).first();
  if (conflict) return jsonResponse({ error: "A tag with this name already exists." }, 409, origin);
  const result = await env.DB.prepare(
    "UPDATE global_tags SET name = ?, normalized_name = ?, color = ? WHERE id = ?"
  ).bind(name, normalized, body.color, id).run();
  if (!result.meta.changes) return jsonResponse({ error: "Tag not found." }, 404, origin);
  return jsonResponse({ id, name, color: body.color }, 200, origin);
}

async function handleDeleteTag(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to remove shared tags." }, 401, origin);
  const result = await env.DB.prepare("DELETE FROM global_tags WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return jsonResponse({ error: "Tag not found." }, 404, origin);
  return emptyResponse(204, origin);
}

function normalizeCollectionBar(input) {
  if (!input || typeof input !== "object") return null;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const subtitle = typeof input.subtitle === "string" ? input.subtitle.trim() : "";
  const tag = typeof input.tag === "string" ? input.tag.trim() : "";
  const startLevel = Number(input.startLevel);
  const endLevel = Number(input.endLevel);
  const rowIndex = Number(input.rowIndex);
  const targetPageId = typeof input.targetPageId === "string" ? input.targetPageId : "";
  if (!title || title.length > 80 || subtitle.length > 80 || tag.length > 40 ||
      !Number.isInteger(startLevel) || startLevel < 0 || startLevel > 5 ||
      !Number.isInteger(endLevel) || endLevel < startLevel || endLevel > 5 ||
      !Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex > 11 ||
      !isValidHexColor(input.color) ||
      (targetPageId && !isValidPageId(targetPageId))) {
    return null;
  }
  return { title, subtitle, tag, startLevel, endLevel, rowIndex, color: input.color, targetPageId };
}

async function handleCollectionBars(request, env, origin, user) {
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT bars.id, bars.title, bars.subtitle, bars.tag, bars.start_level, bars.end_level,
              bars.row_index, bars.color, bars.target_page_id, bars.position
       FROM collection_bars AS bars
       ORDER BY bars.position, bars.row_index, bars.start_level, bars.title`
    ).all();
    return jsonResponse(results.map((row) => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      tag: row.tag,
      startLevel: row.start_level,
      endLevel: row.end_level,
      rowIndex: row.row_index,
      color: row.color,
      targetPageId: row.target_page_id,
      position: row.position,
    })), 200, origin);
  }
  if (!user) return jsonResponse({ error: "Sign in to edit the shared graph." }, 401, origin);

  const body = await readJson(request);
  const bar = normalizeCollectionBar(body);
  if (!bar) return jsonResponse({ error: "Invalid graph strip details." }, 400, origin);
  if (bar.targetPageId) {
    const page = await env.DB.prepare("SELECT id FROM site_pages WHERE id = ?")
      .bind(bar.targetPageId).first();
    if (!page) return jsonResponse({ error: "Target page not found." }, 404, origin);
  }
  const position = await env.DB.prepare(
    "SELECT COALESCE(MAX(position), -1) + 1 AS position FROM collection_bars"
  ).first();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO collection_bars
       (id, title, subtitle, tag, start_level, end_level, row_index, color,
        target_page_id, position, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    id,
    bar.title,
    bar.subtitle,
    bar.tag,
    bar.startLevel,
    bar.endLevel,
    bar.rowIndex,
    bar.color,
    bar.targetPageId || null,
    position.position,
    user.id,
    new Date().toISOString()
  ).run();
  return jsonResponse({ ...bar, id, position: position.position }, 201, origin);
}

async function handleUpdateCollectionBar(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to edit the shared graph." }, 401, origin);
  const bar = normalizeCollectionBar(await readJson(request));
  if (!bar) return jsonResponse({ error: "Invalid graph strip details." }, 400, origin);
  if (bar.targetPageId) {
    const page = await env.DB.prepare("SELECT id FROM site_pages WHERE id = ?")
      .bind(bar.targetPageId).first();
    if (!page) return jsonResponse({ error: "Target page not found." }, 404, origin);
  }
  const result = await env.DB.prepare(
    `UPDATE collection_bars
     SET title = ?, subtitle = ?, tag = ?, start_level = ?, end_level = ?, row_index = ?,
         color = ?, target_page_id = ?
     WHERE id = ?`
  ).bind(
    bar.title,
    bar.subtitle,
    bar.tag,
    bar.startLevel,
    bar.endLevel,
    bar.rowIndex,
    bar.color,
    bar.targetPageId || null,
    id
  ).run();
  if (!result.meta.changes) return jsonResponse({ error: "Graph strip not found." }, 404, origin);
  return jsonResponse({ ...bar, id }, 200, origin);
}

async function handleDeleteCollectionBar(request, env, origin, user, id) {
  if (!user) return jsonResponse({ error: "Sign in to remove graph strips." }, 401, origin);
  const result = await env.DB.prepare("DELETE FROM collection_bars WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return jsonResponse({ error: "Graph strip not found." }, 404, origin);
  return emptyResponse(204, origin);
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
      const user = await getSession(request, env);
      return handleNavigation(request, env, origin, user);
    }
    if (pathname === "/api/site" && request.method === "GET") {
      return handleSite(request, env, origin, await getSession(request, env));
    }
    if (pathname === "/api/profile" && ["GET", "PUT"].includes(request.method)) {
      return handleProfile(request, env, origin, await getSession(request, env));
    }
    if (pathname === "/api/usage" && ["GET", "POST"].includes(request.method)) {
      return handleUsage(request, env, origin, await getSession(request, env));
    }
    if (pathname === "/api/home-tools" && ["GET", "PUT"].includes(request.method)) {
      return handleHomeTools(request, env, origin, await getSession(request, env));
    }
    if (pathname === "/api/tags" && ["GET", "POST"].includes(request.method)) {
      const user = request.method === "POST" ? await getSession(request, env) : null;
      return handleTags(request, env, origin, user);
    }
    const tagMatch = pathname.match(/^\/api\/tags\/([0-9a-f-]{36})$/i);
    if (tagMatch && request.method === "PUT") {
      return handleUpdateTag(request, env, origin, await getSession(request, env), tagMatch[1]);
    }
    if (tagMatch && request.method === "DELETE") {
      return handleDeleteTag(request, env, origin, await getSession(request, env), tagMatch[1]);
    }
    if (pathname === "/api/collection-bars" && ["GET", "POST"].includes(request.method)) {
      return handleCollectionBars(request, env, origin, await getSession(request, env));
    }
    const collectionBarMatch = pathname.match(/^\/api\/collection-bars\/([0-9a-f-]{36})$/i);
    if (collectionBarMatch && request.method === "PUT") {
      return handleUpdateCollectionBar(
        request,
        env,
        origin,
        await getSession(request, env),
        collectionBarMatch[1]
      );
    }
    if (collectionBarMatch && request.method === "DELETE") {
      return handleDeleteCollectionBar(
        request,
        env,
        origin,
        await getSession(request, env),
        collectionBarMatch[1]
      );
    }
    if (pathname === "/api/placements" && request.method === "POST") {
      return handleCreatePlacement(request, env, origin, await getSession(request, env));
    }
    if (pathname === "/api/placements" && request.method === "DELETE") {
      return handleDeletePlacement(request, env, origin, await getSession(request, env));
    }
    const shelfOrderMatch = pathname.match(/^\/api\/shelves\/([a-z0-9-]{1,80})\/cards\/order$/i);
    if (shelfOrderMatch && request.method === "PUT") {
      return handleReorderPlacements(
        request,
        env,
        origin,
        await getSession(request, env),
        shelfOrderMatch[1]
      );
    }
    if (pathname === "/api/pages" && request.method === "POST") {
      return handleCreatePage(request, env, origin, await getSession(request, env));
    }
    const pageMatch = pathname.match(/^\/api\/pages\/([a-z0-9-]{1,80})$/);
    if (pageMatch && request.method === "DELETE") {
      return handleDeletePage(
        request,
        env,
        origin,
        await getSession(request, env),
        pageMatch[1]
      );
    }
    if (pathname === "/api/shelves" && request.method === "POST") {
      return handleCreateShelf(request, env, origin, await getSession(request, env));
    }
    const shelfMatch = pathname.match(/^\/api\/shelves\/([a-z0-9-]{1,80})$/i);
    if (shelfMatch && request.method === "PUT") {
      return handleUpdateShelf(
        request,
        env,
        origin,
        await getSession(request, env),
        shelfMatch[1]
      );
    }
    if (shelfMatch && request.method === "DELETE") {
      return handleDeleteShelf(
        request,
        env,
        origin,
        await getSession(request, env),
        shelfMatch[1]
      );
    }
    if (pathname === "/api/cards" && request.method === "POST") {
      return handleCreateCard(request, env, origin, await getSession(request, env));
    }
    const cardMatch = pathname.match(/^\/api\/cards\/([0-9a-f-]{36})$/i);
    if (cardMatch && request.method === "PUT") {
      return handleUpdateCard(
        request,
        env,
        origin,
        await getSession(request, env),
        cardMatch[1]
      );
    }
    if (cardMatch && request.method === "DELETE") {
      return handleDeleteCard(
        request,
        env,
        origin,
        await getSession(request, env),
        cardMatch[1]
      );
    }

    return jsonResponse({ error: "Not found." }, 404, origin);
  },
};
