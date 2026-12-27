/* ---------- Icons (inline SVG paths, 24x24 grid) ---------- */
const icons = {
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2l1.6 2.6 3-.7.6 3 2.7 1.5-1.2 2.8 1.2 2.8-2.7 1.5-.6 3-3-.7L12 22l-1.6-2.6-3 .7-.6-3-2.7-1.5 1.2-2.8-1.2-2.8 2.7-1.5.6-3 3 .7z"/>',
  layers: '<path d="M12 3 2 8l10 5 10-5z"/><path d="M2 13l10 5 10-5"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  tv: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 3l4 4 4-4"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  clapperboard: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 9l2-5h14l2 5M7 4l3 5M12 4l3 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  captions: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 11h3M14 11h3M7 15h6M15 15h2"/>',
  book: '<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>',
  shorts: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>',
};

/* ---------- Navigation structure ---------- */
const sections = [
  {
    id: "dashboard",
    label: "Dashboard",
    items: [
      { name: "Watching", icon: "eye", page: "watching" },
      { name: "Profile", icon: "user", page: "profile" },
      { name: "Bookmarks", icon: "bookmark", page: "bookmarks" },
      { name: "Settings", icon: "settings", page: "settings" },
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

const API_BASE_URL = "https://rs-youtube-proxy.aoldadaniel.workers.dev/api";
const AUTH_TOKEN_KEY = "rs-auth-token";
const DEFAULT_NAV_ORDER = Object.fromEntries(
  sections.map((section) => [section.id, section.items.map((item) => item.page)])
);
DEFAULT_NAV_ORDER.sections = sections.map((section) => section.id);

let navOrder = JSON.parse(JSON.stringify(DEFAULT_NAV_ORDER));
let navEditMode = false;
let currentUser = null;
let sharedChannels = [];
let sharedLoadError = "";
let deferredAuthAction = null;

function getAuthToken() {
  try {
    return sessionStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token) {
  try {
    if (token) sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    else sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    throw new Error("This browser cannot store a sign-in session.");
  }
}

async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    throw new Error("Could not connect to the shared site storage.", { cause: error });
  }

  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch (error) {
      throw new Error("The shared storage returned an invalid response.", { cause: error });
    }
  }
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status}).`);
  return data;
}

function setSidebarStatus(message) {
  document.getElementById("sidebarStatus").textContent = message;
}

function visibleChannels() {
  const localChannels = loadLocalChannels();
  const sharedUrls = new Set(sharedChannels.map((channel) => channel.url));
  return [...sharedChannels, ...localChannels.filter((channel) => !sharedUrls.has(channel.url))];
}

/* ---------- Placeholder content helpers ---------- */
function makeItems(prefix, count, meta) {
  return Array.from({ length: count }, (_, i) => ({
    title: `${prefix} ${i + 1}`,
    meta: meta(i),
    hue: (i * 47) % 360,
  }));
}

function posterStyle(hue) {
  return `--poster-a: hsl(${hue} 45% 32%); --poster-b: hsl(${(hue + 40) % 360} 40% 12%);`;
}

function cardGrid(items, withProgress = false) {
  return `<div class="grid">${items
    .map(
      (item, i) => `
      <div class="card">
        <div class="poster" style="${posterStyle(item.hue)}"></div>
        <div class="card-body">
          <div class="card-title">${item.title}</div>
          <div class="card-meta">${item.meta}</div>
          ${withProgress ? `<div class="progress"><span style="width:${(i * 23) % 90 + 5}%"></span></div>` : ""}
        </div>
      </div>`
    )
    .join("")}</div>`;
}

function pageHeader(title, description) {
  return `
    <div class="page-header">
      <h1>${title}</h1>
      <p>${description}</p>
    </div>`;
}

function listBlock(items) {
  return `<ul class="list">${items.map((text) => `<li>${text}</li>`).join("")}</ul>`;
}

/* ---------- Page renderers ---------- */
const pages = {
  watching: () => `
    ${pageHeader("Watching", "Pick up where you left off.")}
    <h2 class="section-title">Continue watching</h2>
    ${cardGrid(makeItems("Title", 6, (i) => `Episode ${i + 2} · ${(i * 9) % 40 + 10} min left`), true)}`,

  profile: () => `
    ${pageHeader("Profile", "Your account details.")}
    <div class="panel">
      <div class="profile">
        <div class="avatar"></div>
        <div>
          <div class="profile-name">User Name</div>
          <div class="profile-sub">user@example.com</div>
        </div>
      </div>
      <div class="setting-row"><span>Display name</span><span class="card-meta">User Name</span></div>
      <div class="setting-row"><span>Email</span><span class="card-meta">user@example.com</span></div>
      <div class="setting-row"><span>Member since</span><span class="card-meta">2026</span></div>
    </div>`,

  bookmarks: () => `
    ${pageHeader("Bookmarks", "Titles you saved for later.")}
    ${cardGrid(makeItems("Saved title", 8, (i) => (i % 2 ? "Movie" : "Series")))}`,

  settings: () => `
    ${pageHeader("Settings", "Adjust how the app works for you.")}
    <div class="panel">
      <div class="setting-row"><span>Autoplay next episode</span><div class="toggle on" data-toggle></div></div>
      <div class="setting-row"><span>Show subtitles by default</span><div class="toggle" data-toggle></div></div>
      <div class="setting-row"><span>New episode notifications</span><div class="toggle on" data-toggle></div></div>
      <div class="setting-row"><span>Language</span><span class="card-meta">English</span></div>
    </div>`,

  "new-releases": () => `
    ${pageHeader("New Releases", "The latest titles added to the library.")}
    ${cardGrid(makeItems("New title", 10, (i) => `2026 · ${i % 2 ? "Movie" : "Series"}`))}`,

  collections: () => `
    ${pageHeader("Collections", "Curated groups of titles.")}
    ${cardGrid(makeItems("Collection", 6, (i) => `${(i + 1) * 4} titles`))}`,

  movies: () => `
    ${pageHeader("Movies", "All films in the library.")}
    ${cardGrid(makeItems("Movie", 10, (i) => `${2015 + i} · ${90 + i * 3} min`))}`,

  series: () => `
    ${pageHeader("Series", "Scripted series in the library.")}
    ${cardGrid(makeItems("Series", 10, (i) => `${(i % 5) + 1} seasons`))}`,

  "tv-shows": () => `
    ${pageHeader("TV Shows", "Talk shows, reality and variety programs.")}
    ${cardGrid(makeItems("TV show", 8, (i) => `${(i % 4) + 1} seasons`))}`,

  "stand-ups": () => `
    ${pageHeader("Stand-ups", "Stand-up comedy specials.")}
    ${cardGrid(makeItems("Special", 8, (i) => `${60 + i * 5} min`))}`,

  documentaries: () => `
    ${pageHeader("Documentaries", "Feature-length documentary films.")}
    ${cardGrid(makeItems("Documentary", 8, (i) => `${2018 + i} · ${80 + i * 4} min`))}`,

  youtube: () => `
    ${pageHeader("YouTube", "Videos from your YouTube library.")}
    ${cardGrid(makeItems("Video", 8, (i) => `${(i + 1) * 3} min`))}`,

  shorts: () => {
    const channels = visibleChannels();
    const body = channels.length
      ? `<div class="channel-grid">${channels.map(channelCard).join("")}</div>`
      : `<p class="placeholder-text">No channels yet. Click + to add your first Shorts channel.</p>`;
    const localNotice = !currentUser && loadLocalChannels().length
      ? `<p class="sync-notice">Your saved channels are still on this browser. Sign in to sync them to the shared collection.</p>`
      : "";
    const loadNotice = sharedLoadError
      ? `<p class="sync-notice">${escapeHtml(sharedLoadError)}</p>`
      : "";
    return `
      <div class="page-header page-header-row">
        <div>
          <h1>Shorts</h1>
          <p>Your shared collection of Shorts channels.</p>
        </div>
        <button class="add-btn" id="addChannelBtn" aria-label="Add channel" title="Add channel">+</button>
      </div>
      ${localNotice}
      ${loadNotice}
      ${body}`;
  },

  history: () => `
    ${pageHeader("History", "Recently watched titles.")}
    ${listBlock(["Title 1 · Today, 20:14", "Title 2 · Yesterday, 22:40", "Title 3 · Dec 23, 19:05", "Title 4 · Dec 21, 21:30"])}`,

  "my-subtitles": () => `
    ${pageHeader("My Subtitles", "Subtitle files you uploaded or downloaded.")}
    ${listBlock(["Title 1 · English · .srt", "Title 2 · Russian · .srt", "Title 3 · Kyrgyz · .vtt"])}`,

  instructions: () => `
    ${pageHeader("Instructions", "How to use the platform.")}
    <p class="placeholder-text">
      Step-by-step guides will go here. Add a short section for each feature,
      such as searching, saving bookmarks, changing subtitles and switching the theme.
    </p>`,

  "knowledge-base": () => `
    ${pageHeader("Knowledge Base", "Articles and learning materials.")}
    ${listBlock(["Getting started", "Learning vocabulary with subtitles", "Grammar notes", "Frequently asked questions"])}`,
};

/* ---------- Routing ---------- */
const content = document.getElementById("content");

function renderPage() {
  const name = window.location.hash.replace("#", "") || "watching";
  const render = pages[name] || pages.watching;
  content.innerHTML = render();

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === name);
  });

  closeMenu();
  window.scrollTo(0, 0);
}

/* Clicks inside the page: settings toggles, add channel, remove channel */
content.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-toggle]");
  if (toggle) {
    toggle.classList.toggle("on");
    return;
  }

  if (event.target.closest("#addChannelBtn")) {
    openChannelModal();
    return;
  }

  const remove = event.target.closest("[data-remove]");
  if (remove) {
    void removeChannel(remove.dataset.remove);
  }
});

/* ---------- Navigation builder ---------- */
function orderedItems(section) {
  const order = navOrder[section.id] || [];
  return [...section.items].sort((a, b) => {
    const aIndex = order.indexOf(a.page);
    const bIndex = order.indexOf(b.page);
    return (aIndex < 0 ? Number.MAX_SAFE_INTEGER : aIndex) -
      (bIndex < 0 ? Number.MAX_SAFE_INTEGER : bIndex);
  });
}

function buildNav() {
  const nav = document.getElementById("nav");
  nav.replaceChildren();
  nav.classList.toggle("editing", navEditMode);

  const sectionOrder = navOrder.sections || DEFAULT_NAV_ORDER.sections;
  const orderedSections = [...sections].sort(
    (a, b) => sectionOrder.indexOf(a.id) - sectionOrder.indexOf(b.id)
  );
  orderedSections.forEach((section, sectionIndex) => {
    const wrapper = document.createElement("div");
    wrapper.className = "nav-section";

    const heading = document.createElement("div");
    heading.className = "nav-section-heading";
    const label = document.createElement("p");
    label.className = "nav-section-label";
    label.textContent = section.label;
    heading.appendChild(label);

    if (navEditMode) {
      const controls = document.createElement("span");
      controls.className = "nav-move-controls";

      for (const [direction, labelText] of [["up", "↑"], ["down", "↓"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nav-move-button";
        button.dataset.moveSection = direction;
        button.dataset.section = section.id;
        button.disabled = direction === "up" ? sectionIndex === 0 : sectionIndex === orderedSections.length - 1;
        button.setAttribute("aria-label", `${direction === "up" ? "Move up" : "Move down"} ${section.label} section`);
        button.textContent = labelText;
        controls.appendChild(button);
      }

      heading.appendChild(controls);
    }

    const list = document.createElement("ul");
    list.className = "nav-list";

    const items = orderedItems(section);
    items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "nav-item";
      const link = document.createElement("a");
      link.href = `#${item.page}`;
      link.className = "nav-link";
      link.dataset.page = item.page;
      link.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
        icons[item.icon] +
        "</svg><span>" +
        item.name +
        "</span>";

      li.appendChild(link);
      if (navEditMode) {
        const controls = document.createElement("span");
        controls.className = "nav-move-controls";

        for (const [direction, label] of [["up", "↑"], ["down", "↓"]]) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "nav-move-button";
          button.dataset.move = direction;
          button.dataset.page = item.page;
          button.dataset.section = section.id;
          button.disabled = direction === "up" ? index === 0 : index === items.length - 1;
          button.setAttribute("aria-label", `${direction === "up" ? "Move up" : "Move down"} ${item.name}`);
          button.textContent = label;
          controls.appendChild(button);
        }

        li.appendChild(controls);
      }
      list.appendChild(li);
    });

    wrapper.appendChild(heading);
    wrapper.appendChild(list);
    nav.appendChild(wrapper);
  });
}

document.getElementById("nav").addEventListener("click", (event) => {
  const sectionButton = event.target.closest("[data-move-section]");
  if (sectionButton) {
    void moveNavigationSection(sectionButton.dataset.section, sectionButton.dataset.moveSection);
    return;
  }
  const button = event.target.closest("[data-move]");
  if (button) void moveNavigationItem(button.dataset.section, button.dataset.page, button.dataset.move);
});

async function moveNavigationSection(sectionId, direction) {
  if (!currentUser) {
    deferredAuthAction = "edit-menu";
    openAuthModal("login");
    setSidebarStatus("Sign in to edit the shared menu.");
    return;
  }

  const sectionOrder = navOrder.sections;
  const currentIndex = sectionOrder.indexOf(sectionId);
  const nextIndex = currentIndex + (direction === "up" ? -1 : 1);
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= sectionOrder.length) return;

  const oldOrder = JSON.parse(JSON.stringify(navOrder));
  [sectionOrder[currentIndex], sectionOrder[nextIndex]] =
    [sectionOrder[nextIndex], sectionOrder[currentIndex]];
  buildNav();

  try {
    navOrder = await apiRequest("/navigation", {
      method: "PUT",
      body: { order: navOrder },
    });
    setSidebarStatus("Menu order saved for both accounts.");
  } catch (error) {
    navOrder = oldOrder;
    buildNav();
    setSidebarStatus(error.message);
  }
}

async function moveNavigationItem(sectionId, page, direction) {
  if (!currentUser) {
    deferredAuthAction = "edit-menu";
    openAuthModal("login");
    setSidebarStatus("Sign in to edit the shared menu.");
    return;
  }

  const sectionOrder = navOrder[sectionId];
  const currentIndex = sectionOrder.indexOf(page);
  const nextIndex = currentIndex + (direction === "up" ? -1 : 1);
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= sectionOrder.length) return;

  const oldOrder = JSON.parse(JSON.stringify(navOrder));
  [sectionOrder[currentIndex], sectionOrder[nextIndex]] =
    [sectionOrder[nextIndex], sectionOrder[currentIndex]];
  buildNav();

  try {
    navOrder = await apiRequest("/navigation", {
      method: "PUT",
      body: { order: navOrder },
    });
    setSidebarStatus("Menu order saved for both accounts.");
  } catch (error) {
    navOrder = oldOrder;
    buildNav();
    setSidebarStatus(error.message);
  }
}

document.getElementById("navEditButton").addEventListener("click", () => {
  if (!currentUser) {
    deferredAuthAction = "edit-menu";
    openAuthModal("login");
    setSidebarStatus("Sign in to edit the shared menu.");
    return;
  }

  navEditMode = !navEditMode;
  document.getElementById("navEditButton").textContent = navEditMode ? "Done" : "Edit";
  buildNav();
});

/* ---------- Mobile menu ---------- */
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const menuToggle = document.getElementById("menuToggle");

function openMenu() {
  sidebar.classList.add("open");
  overlay.classList.add("show");
  menuToggle.setAttribute("aria-expanded", "true");
}

function closeMenu() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
  menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
  sidebar.classList.contains("open") ? closeMenu() : openMenu();
});
overlay.addEventListener("click", closeMenu);

/* ---------- Theme switcher ---------- */
const themeToggle = document.getElementById("themeToggle");
const root = document.documentElement;

function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("rs-theme", theme);
  } catch (e) {
    /* storage may be unavailable; theme still applies for this session */
  }
}

themeToggle.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
  applyTheme(next);
});

let savedTheme = null;
try {
  savedTheme = localStorage.getItem("rs-theme");
} catch (e) {
  savedTheme = null;
}
if (savedTheme === "light" || savedTheme === "dark") {
  applyTheme(savedTheme);
}

/* ---------- Shorts channels ---------- */

const YOUTUBE_API_PROXY_URL =
  "https://rs-youtube-proxy.aoldadaniel.workers.dev/channels";

const LEVELS = [
  { id: "easy", label: "Easy", color: "#34d399" },
  { id: "medium", label: "Medium", color: "#facc15" },
  { id: "hard", label: "Hard", color: "#f87171" },
];

const CHANNEL_TAGS = [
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
];

const STORAGE_KEY = "rs-shorts-channels";

let selectedLevel = "easy";
let selectedTags = new Set();

function loadLocalChannels() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveLocalChannels(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    setSidebarStatus("This browser could not save the local migration copy.");
  }
}

function validMenuOrder(order) {
  return order &&
    typeof order === "object" &&
    Object.keys(order).length === Object.keys(DEFAULT_NAV_ORDER).length &&
    Object.keys(DEFAULT_NAV_ORDER).every((sectionId) =>
      Array.isArray(order[sectionId]) &&
      order[sectionId].length === DEFAULT_NAV_ORDER[sectionId].length &&
      new Set(order[sectionId]).size === DEFAULT_NAV_ORDER[sectionId].length &&
      DEFAULT_NAV_ORDER[sectionId].every((page) => order[sectionId].includes(page))
    );
}

async function refreshPublicData() {
  try {
    const [channels, order] = await Promise.all([
      apiRequest("/shorts"),
      apiRequest("/navigation"),
    ]);
    sharedChannels = channels;
    if (validMenuOrder(order)) navOrder = order;
    sharedLoadError = "";
  } catch (error) {
    sharedLoadError = `Shared collection could not be loaded: ${error.message}`;
  }
  buildNav();
  renderPage();
}

async function migrateLocalChannels() {
  const localChannels = loadLocalChannels();
  if (!localChannels.length) return;

  await apiRequest("/shorts/import", {
    method: "POST",
    body: { channels: localChannels },
  });
  localStorage.removeItem(STORAGE_KEY);
}

async function initializeSharedData() {
  const token = getAuthToken();
  if (token) {
    try {
      currentUser = (await apiRequest("/auth/me")).user;
    } catch {
      setAuthToken(null);
      currentUser = null;
    }
  }

  updateAuthButton();
  await refreshPublicData();
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function formatCount(n) {
  const units = [
    { value: 1e9, suffix: "B" },
    { value: 1e6, suffix: "M" },
    { value: 1e3, suffix: "K" },
  ];
  const unit = units.find((u) => n >= u.value);
  if (!unit) return String(n);
  return (n / unit.value).toFixed(1).replace(/\.0$/, "") + unit.suffix;
}

/* Accepts https://www.youtube.com/@name/shorts or https://www.youtube.com/channel/ID/shorts */
function parseShortsUrl(url) {
  const match = url.match(
    /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(@[\w.-]+|channel\/[\w-]+)\/shorts\/?$/i
  );
  if (!match) return null;
  const part = match[1];
  if (part.startsWith("@")) return { handle: part };
  return { channelId: part.split("/")[1] };
}

async function fetchChannelInfo(ref) {
  if (YOUTUBE_API_PROXY_URL.includes("YOUR-WORKER-SUBDOMAIN")) {
    throw new Error("PROXY_NOT_CONFIGURED");
  }

  const url = new URL(YOUTUBE_API_PROXY_URL);
  if (ref.handle) url.searchParams.set("handle", ref.handle);
  else url.searchParams.set("id", ref.channelId);

  const response = await fetch(url);
  if (!response.ok) throw new Error("API_ERROR");

  return response.json();
}

function channelCard(channel) {
  const level = LEVELS.find((l) => l.id === channel.level) || LEVELS[0];
  const subsTag =
    channel.subscribers != null
      ? `<span class="tag">${formatCount(channel.subscribers)} subscribers</span>`
      : "";
  const categoryTags = (channel.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("");
  const media = channel.logo
    ? `<img src="${escapeHtml(channel.logo)}" alt="${escapeHtml(channel.name)} logo" width="160" height="160" />`
    : `<span class="logo-fallback">${escapeHtml((channel.name || "?").charAt(0).toUpperCase())}</span>`;
  const removeButton = currentUser
    ? `<button class="remove-btn" data-remove="${escapeHtml(channel.id)}">Remove</button>`
    : "";

  return `
    <article class="channel-card">
      <div class="channel-media">
        <div class="channel-tags">
          <span class="tag tag-level" style="--chip-color:${level.color}">${level.label}</span>
          ${subsTag}
          ${categoryTags}
        </div>
        ${media}
      </div>
      <div class="channel-info">
        <a class="channel-name" href="${escapeHtml(channel.url)}" target="_blank" rel="noopener">${escapeHtml(channel.name)}</a>
        <p class="channel-desc">${escapeHtml(channel.description)}</p>
        ${removeButton}
      </div>
    </article>`;
}

/* Add-channel panel */
const channelModal = document.getElementById("channelModal");
const channelForm = document.getElementById("channelForm");
const formError = document.getElementById("formError");
const saveBtn = document.getElementById("saveBtn");

function renderChipGroups() {
  document.getElementById("levelGroup").innerHTML = LEVELS.map(
    (l) =>
      `<button type="button" class="chip level-chip ${l.id === selectedLevel ? "selected" : ""}" data-level="${l.id}" style="--chip-color:${l.color}">${l.label}</button>`
  ).join("");

  document.getElementById("tagGroup").innerHTML = CHANNEL_TAGS.map(
    (t) => `<button type="button" class="chip ${selectedTags.has(t) ? "selected" : ""}" data-tag="${t}">${t}</button>`
  ).join("");
}

function openChannelModal() {
  if (!currentUser) {
    deferredAuthAction = "add-channel";
    openAuthModal("login");
    return;
  }

  channelForm.reset();
  selectedLevel = "easy";
  selectedTags = new Set();
  formError.hidden = true;
  renderChipGroups();
  channelModal.hidden = false;
  channelForm.querySelector('[name="url"]').focus();
}

function closeChannelModal() {
  channelModal.hidden = true;
}

function showFormError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

const authModal = document.getElementById("authModal");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authError = document.getElementById("authError");
const authSubmit = document.getElementById("authSubmit");
const authModeButton = document.getElementById("authModeButton");
const setupCodeField = document.getElementById("setupCodeField");
let authMode = "login";

function updateAuthMode() {
  const registering = authMode === "register";
  authTitle.textContent = registering ? "Create account" : "Sign in";
  authSubmit.textContent = registering ? "Create account" : "Sign in";
  authModeButton.textContent = registering ? "I already have an account" : "Create account";
  setupCodeField.hidden = !registering;
  authForm.elements.setupCode.required = registering;
  authForm.elements.password.autocomplete = registering ? "new-password" : "current-password";
}

function openAuthModal(mode = "login") {
  authMode = mode;
  authError.hidden = true;
  authForm.reset();
  updateAuthMode();
  authModal.hidden = false;
  authForm.elements.email.focus();
}

function closeAuthModal() {
  authModal.hidden = true;
}

function updateAuthButton() {
  const button = document.getElementById("authButton");
  button.textContent = currentUser ? "Sign out" : "Sign in";
  button.title = currentUser ? `Signed in as ${currentUser.email}` : "Sign in to edit shared data";
}

async function removeChannel(id) {
  const localChannels = loadLocalChannels();
  if (localChannels.some((channel) => channel.id === id)) {
    saveLocalChannels(localChannels.filter((channel) => channel.id !== id));
    renderPage();
    return;
  }
  if (!currentUser) {
    deferredAuthAction = null;
    openAuthModal("login");
    return;
  }

  try {
    await apiRequest(`/shorts/${encodeURIComponent(id)}`, { method: "DELETE" });
    sharedChannels = sharedChannels.filter((channel) => channel.id !== id);
    renderPage();
  } catch (error) {
    setSidebarStatus(error.message);
  }
}

document.getElementById("authButton").addEventListener("click", () => {
  if (currentUser) void handleLogout();
  else openAuthModal("login");
});

authModeButton.addEventListener("click", () => {
  authMode = authMode === "login" ? "register" : "login";
  authError.hidden = true;
  updateAuthMode();
});

authModal.addEventListener("click", (event) => {
  if (event.target.closest("[data-auth-close]")) closeAuthModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!channelModal.hidden) closeChannelModal();
    if (!authModal.hidden) closeAuthModal();
  }
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authError.hidden = true;
  authSubmit.disabled = true;

  const formData = new FormData(authForm);
  const body = {
    email: String(formData.get("email") || "").trim(),
    password: String(formData.get("password") || ""),
  };
  if (authMode === "register") body.setupCode = String(formData.get("setupCode") || "");

  try {
    const result = await apiRequest(`/auth/${authMode}`, { method: "POST", body });
    setAuthToken(result.token);
    currentUser = result.user;
    closeAuthModal();
    updateAuthButton();

    try {
      await migrateLocalChannels();
    } catch (error) {
      setSidebarStatus(`Signed in, but channel sync failed: ${error.message}`);
    }

    await refreshPublicData();
    if (deferredAuthAction === "edit-menu") {
      navEditMode = true;
      document.getElementById("navEditButton").textContent = "Done";
      buildNav();
    } else if (deferredAuthAction === "add-channel") {
      openChannelModal();
    }
    deferredAuthAction = null;
  } catch (error) {
    authError.textContent = error.message;
    authError.hidden = false;
  } finally {
    authSubmit.disabled = false;
  }
});

async function handleLogout() {
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } catch (error) {
    setSidebarStatus(`Signed out locally; server session could not be revoked: ${error.message}`);
  }
  setAuthToken(null);
  currentUser = null;
  navEditMode = false;
  document.getElementById("navEditButton").textContent = "Edit";
  updateAuthButton();
  buildNav();
  renderPage();
}

channelModal.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]")) {
    closeChannelModal();
    return;
  }

  const level = event.target.closest("[data-level]");
  if (level) {
    selectedLevel = level.dataset.level;
    renderChipGroups();
    return;
  }

  const tag = event.target.closest("[data-tag]");
  if (tag) {
    const name = tag.dataset.tag;
    if (selectedTags.has(name)) selectedTags.delete(name);
    else selectedTags.add(name);
    renderChipGroups();
  }
});

channelForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.hidden = true;
  if (!currentUser) {
    deferredAuthAction = "add-channel";
    closeChannelModal();
    openAuthModal("login");
    return;
  }

  const data = new FormData(channelForm);
  const url = String(data.get("url") || "").trim();
  const ref = parseShortsUrl(url);

  if (!ref) {
    showFormError("Use a YouTube channel link that ends with /shorts, for example https://www.youtube.com/@name/shorts");
    return;
  }

  const typedName = String(data.get("name") || "").trim();
  saveBtn.disabled = true;
  saveBtn.textContent = "Loading...";

  let info = { name: "", description: "", logo: "", subscribers: null };

  try {
    info = await fetchChannelInfo(ref);
  } catch (error) {
    if (!typedName) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Add channel";
      showFormError(
        error.message === "PROXY_NOT_CONFIGURED"
          ? "YouTube lookup is not configured yet. Type the channel details yourself."
          : "Could not load this channel. Check the link, or type the name yourself."
      );
      return;
    }
  }

  const channel = {
    url,
    name: typedName || info.name,
    description: String(data.get("description") || "").trim() || info.description,
    logo: String(data.get("logo") || "").trim() || info.logo,
    subscribers: info.subscribers,
    level: selectedLevel,
    tags: [...selectedTags],
  };

  try {
    const savedChannel = await apiRequest("/shorts", {
      method: "POST",
      body: channel,
    });
    sharedChannels.unshift(savedChannel);
    closeChannelModal();
    renderPage();
  } catch (error) {
    showFormError(error.message);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Add channel";
  }
});

/* ---------- Init ---------- */
buildNav();
updateAuthButton();
window.addEventListener("hashchange", renderPage);
renderPage();
void initializeSharedData();
