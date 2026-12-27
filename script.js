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
    label: "Dashboard",
    items: [
      { name: "Watching", icon: "eye", page: "watching" },
      { name: "Profile", icon: "user", page: "profile" },
      { name: "Bookmarks", icon: "bookmark", page: "bookmarks" },
      { name: "Settings", icon: "settings", page: "settings" },
    ],
  },
  {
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
    label: "Other",
    items: [
      { name: "History", icon: "clock", page: "history" },
      { name: "My Subtitles", icon: "captions", page: "my-subtitles" },
      { name: "Instructions", icon: "book", page: "instructions" },
      { name: "Knowledge Base", icon: "cap", page: "knowledge-base" },
    ],
  },
];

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
    const channels = loadChannels();
    const body = channels.length
      ? `<div class="channel-grid">${channels.map(channelCard).join("")}</div>`
      : `<p class="placeholder-text">No channels yet. Click + to add your first Shorts channel.</p>`;
    return `
      <div class="page-header page-header-row">
        <div>
          <h1>Shorts</h1>
          <p>Your collection of Shorts channels.</p>
        </div>
        <button class="add-btn" id="addChannelBtn" aria-label="Add channel" title="Add channel">+</button>
      </div>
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
    saveChannels(loadChannels().filter((c) => c.id !== remove.dataset.remove));
    renderPage();
  }
});

/* ---------- Navigation builder ---------- */
function buildNav() {
  const nav = document.getElementById("nav");

  sections.forEach((section) => {
    const wrapper = document.createElement("div");

    const label = document.createElement("p");
    label.className = "nav-section-label";
    label.textContent = section.label;

    const list = document.createElement("ul");
    list.className = "nav-list";

    section.items.forEach((item) => {
      const li = document.createElement("li");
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
      list.appendChild(li);
    });

    wrapper.appendChild(label);
    wrapper.appendChild(list);
    nav.appendChild(wrapper);
  });
}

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

/*
  Paste a YouTube Data API v3 key here to load logo, name, description
  and subscriber count automatically. Create one in Google Cloud Console:
  APIs & Services → Library → YouTube Data API v3 → Credentials → API key.
  Without a key you can still add channels by typing the name yourself.
*/
const YOUTUBE_API_KEY = "AIzaSyBGfa1MAetMqPWFjyJ2pffGl1W0V_PlByA";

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

function loadChannels() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveChannels(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    /* storage unavailable: changes last for this session only */
  }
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
  if (!YOUTUBE_API_KEY) throw new Error("NO_KEY");

  const params = new URLSearchParams({ part: "snippet,statistics", key: YOUTUBE_API_KEY });
  if (ref.handle) params.set("forHandle", ref.handle);
  else params.set("id", ref.channelId);

  const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?${params}`);
  if (!response.ok) throw new Error("API_ERROR");

  const data = await response.json();
  const item = data.items && data.items[0];
  if (!item) throw new Error("NOT_FOUND");

  const thumbs = item.snippet.thumbnails;
  const hidden = item.statistics.hiddenSubscriberCount;

  return {
    name: item.snippet.title,
    description: item.snippet.description,
    logo: (thumbs.medium || thumbs.default).url,
    subscribers: hidden ? null : Number(item.statistics.subscriberCount),
  };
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
        <button class="remove-btn" data-remove="${channel.id}">Remove</button>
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

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !channelModal.hidden) closeChannelModal();
});

channelForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.hidden = true;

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
        error.message === "NO_KEY"
          ? "Add your YouTube API key in script.js, or type the channel name yourself."
          : "Could not load this channel. Check the link, or type the name yourself."
      );
      return;
    }
  }

  const channel = {
    id: Date.now().toString(),
    url,
    name: typedName || info.name,
    description: String(data.get("description") || "").trim() || info.description,
    logo: String(data.get("logo") || "").trim() || info.logo,
    subscribers: info.subscribers,
    level: selectedLevel,
    tags: [...selectedTags],
  };

  const list = loadChannels();
  list.unshift(channel);
  saveChannels(list);

  saveBtn.disabled = false;
  saveBtn.textContent = "Add channel";
  closeChannelModal();

  if (window.location.hash === "#shorts") renderPage();
});

/* ---------- Init ---------- */
buildNav();
window.addEventListener("hashchange", renderPage);
renderPage();
