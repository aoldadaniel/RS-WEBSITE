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
  folder: '<path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  pencil: '<path d="m15 5 4 4"/><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/>',
  "chevron-up": '<path d="m6 14 6-6 6 6"/>',
  "chevron-down": '<path d="m6 10 6 6 6-6"/>',
};

/* ---------- Navigation structure ---------- */
const sections = [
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

const API_BASE_URL = "https://rs-youtube-proxy.aoldadaniel.workers.dev/api";
const AUTH_TOKEN_KEY = "rs-auth-token";
let navigation = JSON.parse(JSON.stringify(sections));
let siteData = { pages: [], tags: [], navigation };
let contentEditMode = false;
let navEditMode = false;
let homeToolIds = [];
let homeToolEditMode = false;
let usageStats = null;
let usageSort = { key: "opens", direction: "desc" };
let currentUser = null;
let currentProfile = null;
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
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(description)}</p>
    </div>`;
}

function listBlock(items) {
  return `<ul class="list">${items.map((text) => `<li>${text}</li>`).join("")}</ul>`;
}

function profileAvatarMarkup(profile = currentProfile, className = "") {
  const image = profile?.avatarDataUrl
    ? `<img src="${escapeHtml(profile.avatarDataUrl)}" alt="" />`
    : escapeHtml((profile?.displayName || profile?.email || currentUser?.email || "?").trim().charAt(0).toUpperCase());
  return `<span class="profile-avatar ${className}">${image}</span>`;
}

function updateProfileAvatar() {
  const shortcut = document.getElementById("profileShortcut");
  if (shortcut) shortcut.innerHTML = profileAvatarMarkup();
}

function iconMarkup(name, className = "icon") {
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.folder}</svg>`;
}

function formatUsageTime(seconds) {
  const totalMinutes = Math.floor(Math.max(0, seconds) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function renderUsagePanels() {
  const daily = usageStats?.daily || Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - (29 - index));
    return { date: date.toISOString().slice(0, 10), seconds: 0 };
  });
  const tools = [...(usageStats?.tools || [])];
  const maxSeconds = Math.max(60, ...daily.map((entry) => entry.seconds));
  const dayLabels = daily.map((entry, index) => {
    const date = new Date(`${entry.date}T00:00:00Z`);
    const label = index % 5 === 0 || index === daily.length - 1
      ? String(date.getUTCDate())
      : "";
    const height = Math.max(2, (entry.seconds / maxSeconds) * 100);
    return `<div class="usage-day" title="${escapeHtml(date.toLocaleDateString(undefined, { timeZone: "UTC" }))}: ${escapeHtml(formatUsageTime(entry.seconds))}">
      <div class="usage-bar-track"><span class="usage-bar" style="height:${height}%"></span></div>
      <span class="usage-day-label">${label}</span>
    </div>`;
  }).join("");
  const totalRecentSeconds = daily.reduce((total, entry) => total + entry.seconds, 0);
  tools.sort((left, right) => {
    const leftValue = left[usageSort.key];
    const rightValue = right[usageSort.key];
    const comparison = typeof leftValue === "string"
      ? leftValue.localeCompare(rightValue)
      : leftValue - rightValue;
    return comparison * (usageSort.direction === "asc" ? 1 : -1);
  });
  const rows = tools.length
    ? tools.map((tool) => `<tr>
        <td>${escapeHtml(tool.toolName)}</td>
        <td>${tool.opens}</td>
        <td>${escapeHtml(formatUsageTime(tool.seconds))}</td>
      </tr>`).join("")
    : `<tr><td class="usage-empty" colspan="3">${currentUser ? "No usage recorded yet." : "Sign in to record your usage."}</td></tr>`;
  const sortButton = (key, label) =>
    `<button type="button" class="usage-sort" data-usage-sort="${key}" aria-label="Sort by ${label}">${label}${usageSort.key === key ? usageSort.direction === "desc" ? " ↓" : " ↑" : ""}</button>`;

  return `
    <div class="usage-panels">
      <section class="usage-panel panel">
        <div class="usage-panel-heading">
          <h2>Time on RS</h2>
          <span>Last 30 days · ${escapeHtml(formatUsageTime(totalRecentSeconds))}</span>
        </div>
        <div class="usage-chart" role="img" aria-label="Daily active time for the last 30 days">${dayLabels}</div>
      </section>
      <section class="usage-panel panel">
        <div class="usage-panel-heading">
          <h2>Tool usage</h2>
          <span>All time</span>
        </div>
        <div class="usage-table-scroll">
          <table class="usage-table">
            <thead><tr>
              <th scope="col">${sortButton("toolName", "Tool name")}</th>
              <th scope="col">${sortButton("opens", "Times open")}</th>
              <th scope="col">${sortButton("seconds", "Time spent")}</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>
    </div>`;
}

function refreshUsagePanels() {
  const panels = content.querySelector(".usage-panels");
  if (panels) panels.outerHTML = renderUsagePanels();
}

async function saveHomeTools(pageIds) {
  try {
    homeToolIds = await apiRequest("/home-tools", {
      method: "PUT",
      body: { pageIds },
    });
    renderPage();
  } catch (error) {
    setSidebarStatus(error.message);
  }
}

function findPageMenuNode(items, pageId) {
  for (const item of items) {
    if (item.page === pageId && item.type !== "shelf") return item;
    const nested = findPageMenuNode(item.children || [], pageId);
    if (nested) return nested;
  }
  return null;
}

function renderHomeFavorites() {
  const tools = homeToolIds.map((id) => {
    const page = siteData.pages.find((entry) => entry.id === id);
    if (!page) return "";
    const node = navigation.flatMap((section) => section.items)
      .reduce((match, item) => match || findPageMenuNode([item], id), null);
    return `<div class="favorite-tool-card">
      <a href="#${escapeHtml(id)}">
        ${iconMarkup(node?.icon || "folder", "favorite-tool-icon")}
        <span>${escapeHtml(page.title)}</span>
      </a>
      ${homeToolEditMode ? `<button type="button" class="favorite-tool-remove" data-remove-home-tool="${escapeHtml(id)}" aria-label="Remove ${escapeHtml(page.title)} from favorites">&times;</button>` : ""}
    </div>`;
  }).join("");
  const editAction = currentUser
    ? `<button type="button" class="text-action" data-toggle-home-tools>${homeToolEditMode ? "Done" : "Edit"}</button>
       <button type="button" class="btn ghost" data-add-home-tool>+ Add tool</button>`
    : "";
  return `
    <section class="home-favorites">
      <div class="shelf-heading">
        <h2>Favorite tools</h2>
        <div class="shelf-actions">${editAction}</div>
      </div>
      <div class="favorite-tool-grid">${tools || `<p class="empty-shelf">${currentUser ? "Add your favorite tools here." : "Sign in to save favorite tools."}</p>`}</div>
    </section>`;
}

function renderCatalogCard(card) {
  const media = card.imageUrl
    ? `<img src="${escapeHtml(card.imageUrl)}" alt="" loading="lazy" />`
    : `<span class="catalog-card-placeholder">${escapeHtml(card.title.charAt(0).toUpperCase())}</span>`;
  const mediaLink = card.targetUrl
    ? `<a class="catalog-card-media-link" href="${escapeHtml(card.targetUrl)}" target="_blank" rel="noopener">${media}</a>`
    : media;
  const title = card.targetUrl
    ? `<a class="catalog-card-title" href="${escapeHtml(card.targetUrl)}" target="_blank" rel="noopener">${escapeHtml(card.title)}</a>`
    : `<h3 class="catalog-card-title">${escapeHtml(card.title)}</h3>`;
  const tags = (card.tags || []).length
    ? `<div class="catalog-card-tags">${card.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>`
    : "";
  const actions = contentEditMode && currentUser
    ? `<div class="catalog-card-actions">
         <button type="button" class="text-action" data-edit-card="${escapeHtml(card.id)}">Edit</button>
         <button type="button" class="text-action danger" data-delete-card="${escapeHtml(card.id)}">Remove</button>
       </div>`
    : "";
  return `
    <article class="catalog-card">
      <div class="catalog-card-media">${mediaLink}</div>
      <div class="catalog-card-body">
        ${title}
        ${card.description ? `<p class="catalog-card-description">${escapeHtml(card.description)}</p>` : ""}
        ${tags}
        ${actions}
      </div>
    </article>`;
}

function renderCatalogPage(page, {
  showHeader = true,
  leadingContent = "",
  headerTitle = page.title,
  headerDescription = page.description,
} = {}) {
  const editControls = currentUser
    ? `<div class="page-edit-toolbar">
         <button type="button" class="btn ghost" data-page-edit>${contentEditMode ? "Done" : "Edit shelves"}</button>
         ${contentEditMode ? `<button type="button" class="btn primary" data-add-shelf="${escapeHtml(page.id)}">+ Add shelf</button>` : ""}
       </div>`
    : "";
  const shelves = page.shelves.map((shelf, index) => {
    const shelfControls = contentEditMode && currentUser
      ? `<div class="shelf-actions">
           <button type="button" class="icon-action" data-edit-shelf="${escapeHtml(shelf.id)}" aria-label="Rename shelf">${iconMarkup("pencil")}</button>
           <button type="button" class="icon-action" data-move-shelf="up" data-shelf-id="${escapeHtml(shelf.id)}" ${index === 0 ? "disabled" : ""} aria-label="Move shelf up">${iconMarkup("chevron-up")}</button>
           <button type="button" class="icon-action" data-move-shelf="down" data-shelf-id="${escapeHtml(shelf.id)}" ${index === page.shelves.length - 1 ? "disabled" : ""} aria-label="Move shelf down">${iconMarkup("chevron-down")}</button>
           <button type="button" class="icon-action danger" data-delete-shelf="${escapeHtml(shelf.id)}" aria-label="Remove shelf">${iconMarkup("trash")}</button>
         </div>`
      : "";
    const cards = shelf.cards.length
      ? shelf.cards.map(renderCatalogCard).join("")
      : `<p class="empty-shelf">This shelf is empty${contentEditMode && currentUser ? " — add a card to get started." : "."}</p>`;
    const addCard = `<button type="button" class="catalog-add-card" data-add-card="${escapeHtml(shelf.id)}">+ Add card</button>`;
    return `
      <section class="catalog-shelf" id="shelf-${escapeHtml(shelf.id)}">
        <div class="shelf-heading">
          <h2>${escapeHtml(shelf.title)}</h2>
          ${shelfControls}
        </div>
        <div class="shelf-row">${cards}${addCard}</div>
      </section>`;
  }).join("");
  const empty = page.shelves.length
    ? ""
    : `<p class="placeholder-text">No shelves yet. ${contentEditMode && currentUser ? "Add one to start building this page." : "Sign in and choose Edit shelves to add content."}</p>`;

  const header = showHeader
    ? `<div class="page-header page-header-row">
         <div><h1>${escapeHtml(headerTitle)}</h1><p>${escapeHtml(headerDescription)}</p></div>
         ${editControls}
       </div>`
    : editControls
      ? `<div class="page-edit-toolbar shorts-edit-toolbar">${editControls}</div>`
      : "";
  return `
    ${header}
    ${leadingContent}
    ${shelves}
    ${empty}`;
}

function renderShortsPage(page) {
  return `${pages.shorts()}${renderCatalogPage(page, { showHeader: false })}`;
}

function addCardToShelf(shelfId) {
  if (!currentUser) {
    deferredAuthAction = { type: "add-card", shelfId };
    openAuthModal("login");
    return;
  }
  openEditor("card", { shelfId });
}

function renderProfilePage() {
  if (!currentUser) {
    return `
      ${pageHeader("Profile", "Sign in to see your shared profile and settings.")}
      <button type="button" class="btn primary" data-open-auth>Sign in</button>`;
  }
  const displayName = currentProfile?.displayName || currentUser.email.split("@")[0];
  return `
    <section class="profile-panel">
      <header class="profile-hero">
        ${profileAvatarMarkup(currentProfile, "profile-avatar-large")}
        <h1 class="profile-name">${escapeHtml(displayName)}</h1>
        <div class="profile-actions">
          <button type="button" class="btn ghost" data-edit-profile>Edit profile</button>
          <button type="button" class="btn ghost" data-auth-logout>Sign out</button>
        </div>
      </header>
      ${renderUsagePanels()}
    </section>`;
}

function renderHomePage() {
  return `
    ${pageHeader("RS", "Your favorite tools and learning space.")}
    ${renderHomeFavorites()}
    ${renderUsagePanels()}`;
}

function renderWatchingPage(page) {
  return `${pages.watching()}${page ? renderCatalogPage(page, { showHeader: false }) : ""}`;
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
    ${renderComingSoon()}`,

  "my-subtitles": () => `
    ${renderComingSoon()}`,

  instructions: () => `
    ${renderComingSoon()}`,

  "knowledge-base": () => `
    ${renderComingSoon()}`,
  "coming-soon": () => renderComingSoon(),
};

/* ---------- Routing ---------- */
const content = document.getElementById("content");
const comingSoonPages = new Set(["history", "knowledge-base", "instructions", "my-subtitles"]);

function renderComingSoon() {
  return `
    <section class="coming-soon-stage" aria-label="Coming soon">
      <h1>Coming soon</h1>
      <div class="confetti" aria-hidden="true"></div>
      <span class="flying-owl" aria-hidden="true">🦉</span>
    </section>`;
}

let owlAnimationFrame = null;

function stopComingSoonAnimation() {
    if (owlAnimationFrame !== null) cancelAnimationFrame(owlAnimationFrame);
    owlAnimationFrame = null;
}

function startComingSoonAnimation() {
    stopComingSoonAnimation();
    const stage = content.querySelector(".coming-soon-stage");
    const owl = stage?.querySelector(".flying-owl");
    if (!stage || !owl) return;

    const confetti = stage.querySelector(".confetti");
    const colors = ["#7aa2f7", "#2aa198", "#f7b267", "#f28b82", "#c792ea"];
    for (let index = 0; index < 42; index += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.setProperty("--confetti-x", `${Math.random() * 100}%`);
      piece.style.setProperty("--confetti-delay", `${Math.random() * 1.2}s`);
      piece.style.setProperty("--confetti-duration", `${2 + Math.random() * 2}s`);
      piece.style.setProperty("--confetti-color", colors[index % colors.length]);
      confetti.appendChild(piece);
    }

    let x = Math.random() * Math.max(1, stage.clientWidth - 56);
    let y = Math.random() * Math.max(1, stage.clientHeight - 56);
    let velocityX = 105;
    let velocityY = 78;
    let previousTime = 0;
    const animate = (time) => {
      if (!owl.isConnected) return;
      const elapsed = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
      previousTime = time;
      const maxX = Math.max(0, stage.clientWidth - owl.offsetWidth);
      const maxY = Math.max(0, stage.clientHeight - owl.offsetHeight);
      x += velocityX * elapsed;
      y += velocityY * elapsed;
      if (x <= 0 || x >= maxX) velocityX *= -1;
      if (y <= 0 || y >= maxY) velocityY *= -1;
      x = Math.max(0, Math.min(x, maxX));
      y = Math.max(0, Math.min(y, maxY));
      owl.style.transform = `translate(${x}px, ${y}px) scaleX(${velocityX < 0 ? -1 : 1})`;
      owlAnimationFrame = requestAnimationFrame(animate);
    };
    owlAnimationFrame = requestAnimationFrame(animate);
}

function renderPage() {
  const [route, hashQuery = ""] = window.location.hash.replace(/^#/, "").split("?");
  const name = route || "home";
  const shelfTarget = new URLSearchParams(hashQuery).get("shelf");
  const page = siteData.pages.find((entry) => entry.id === name);
  if (name === "profile") {
    content.innerHTML = renderProfilePage();
  } else if (name === "coming-soon" || comingSoonPages.has(name)) {
    content.innerHTML = renderComingSoon();
  } else if (name === "home") {
    content.innerHTML = renderHomePage();
  } else if (name === "watching") {
    content.innerHTML = renderWatchingPage(page);
  } else if (name === "shorts" && page) {
    content.innerHTML = renderShortsPage(page);
  } else if (!page) {
    const render = pages[name] || pages.watching;
    content.innerHTML = render();
  } else {
    content.innerHTML = renderCatalogPage(page);
  }

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === name);
  });
  updateProfileAvatar();
  if (name === "coming-soon" || comingSoonPages.has(name)) startComingSoonAnimation();
  else stopComingSoonAnimation();
  if (shelfTarget) {
    requestAnimationFrame(() => {
      document.getElementById(`shelf-${CSS.escape(shelfTarget)}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  closeMenu();
  window.scrollTo(0, 0);
}

document.getElementById("searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (window.location.hash === "#coming-soon") {
    renderPage();
    trackUsagePageOpen();
  }
  else window.location.hash = "#coming-soon";
});

/* Page actions */
content.addEventListener("click", (event) => {
  if (event.target.closest("[data-open-auth]")) {
    openAuthModal("login");
    return;
  }
  if (event.target.closest("[data-auth-logout]")) {
    void handleLogout();
    return;
  }
  const usageSortButton = event.target.closest("[data-usage-sort]");
  if (usageSortButton) {
    const key = usageSortButton.dataset.usageSort;
    usageSort = {
      key,
      direction: usageSort.key === key && usageSort.direction === "desc" ? "asc" : "desc",
    };
    refreshUsagePanels();
    return;
  }
  if (event.target.closest("[data-toggle-home-tools]")) {
    homeToolEditMode = !homeToolEditMode;
    renderPage();
    return;
  }
  if (event.target.closest("[data-add-home-tool]")) {
    if (!currentUser) {
      openAuthModal("login");
      return;
    }
    openEditor("home-tool");
    return;
  }
  const removeHomeTool = event.target.closest("[data-remove-home-tool]");
  if (removeHomeTool) {
    void saveHomeTools(homeToolIds.filter((id) => id !== removeHomeTool.dataset.removeHomeTool));
    return;
  }
  if (event.target.closest("#addChannelBtn")) {
    openChannelModal();
    return;
  }
  if (event.target.closest("[data-page-edit]")) {
    contentEditMode = !contentEditMode;
    renderPage();
    return;
  }
  const themeOption = event.target.closest("[data-theme-option]");
  if (themeOption) {
    void updateThemePreference(themeOption.dataset.themeOption);
    return;
  }
  if (event.target.closest("[data-edit-profile]")) {
    openEditor("profile");
    return;
  }
  const addShelf = event.target.closest("[data-add-shelf]");
  if (addShelf) {
    openEditor("shelf", { pageId: addShelf.dataset.addShelf });
    return;
  }
  const addCard = event.target.closest("[data-add-card]");
  if (addCard) {
    addCardToShelf(addCard.dataset.addCard);
    return;
  }
  const editCard = event.target.closest("[data-edit-card]");
  if (editCard) {
    const card = siteData.pages.flatMap((page) => page.shelves)
      .flatMap((shelf) => shelf.cards).find((item) => item.id === editCard.dataset.editCard);
    if (card) openEditor("card", { card });
    return;
  }
  const editShelf = event.target.closest("[data-edit-shelf]");
  if (editShelf) {
    const shelf = siteData.pages.flatMap((page) => page.shelves)
      .find((item) => item.id === editShelf.dataset.editShelf);
    if (shelf) openEditor("shelf", { shelf });
    return;
  }
  const moveShelfButton = event.target.closest("[data-move-shelf]");
  if (moveShelfButton) {
    void moveShelf(moveShelfButton.dataset.shelfId, moveShelfButton.dataset.moveShelf);
    return;
  }
  const deleteShelfButton = event.target.closest("[data-delete-shelf]");
  if (deleteShelfButton) {
    void deleteShelf(deleteShelfButton.dataset.deleteShelf);
    return;
  }
  const deleteCardButton = event.target.closest("[data-delete-card]");
  if (deleteCardButton) {
    void deleteCard(deleteCardButton.dataset.deleteCard);
    return;
  }
  const remove = event.target.closest("[data-remove]");
  if (remove) {
    void removeChannel(remove.dataset.remove);
  }
});

const editorModal = document.getElementById("editorModal");
const editorForm = document.getElementById("editorForm");
const editorFields = document.getElementById("editorFields");
const editorError = document.getElementById("editorError");
const editorSave = document.getElementById("editorSave");
let editorState = null;

function editorField(label, name, value = "", type = "text", placeholder = "") {
  return `<label class="field"><span>${escapeHtml(label)}</span><input name="${name}" type="${type}" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" /></label>`;
}

function openEditor(type, options = {}) {
  editorState = { type, ...options };
  editorError.hidden = true;
  let title = "Edit";
  let fields = "";

  if (type === "page") {
    title = "Add sidebar page";
    const sectionOptions = navigation.map((section) =>
      `<option value="${escapeHtml(section.id)}">${escapeHtml(section.label)}</option>`
    ).join("");
    const placement = options.parentType
      ? `<input type="hidden" name="sectionId" value="${escapeHtml(options.sectionId)}" />
         <input type="hidden" name="parentType" value="${escapeHtml(options.parentType)}" />
         <input type="hidden" name="parentId" value="${escapeHtml(options.parentId)}" />
         <p class="card-meta">This page will be nested under ${escapeHtml(options.parentName)}.</p>`
      : `<label class="field"><span>Menu section</span><select name="sectionId">${sectionOptions}</select></label>`;
    fields = `${editorField("Page name", "title", "", "text", "My collection")}${placement}`;
  } else if (type === "shelf") {
    title = options.shelf ? "Rename shelf" : "Add shelf";
    fields = editorField("Shelf name", "title", options.shelf?.title || "", "text", "Favorites");
  } else if (type === "folder") {
    title = "Add folder";
    fields = editorField("Folder name", "title", "", "text", "Russian study");
  } else if (type === "shelf-shortcut") {
    title = "Add shelf shortcut";
    const shelves = siteData.pages.flatMap((page) =>
      page.shelves.map((shelf) => ({ ...shelf, pageId: page.id, pageTitle: page.title }))
    );
    fields = shelves.length
      ? `<label class="field"><span>Shelf</span><select name="shelfId">${shelves.map((shelf) =>
          `<option value="${escapeHtml(shelf.id)}">${escapeHtml(shelf.pageTitle)} · ${escapeHtml(shelf.title)}</option>`
        ).join("")}</select></label>`
      : `<p class="placeholder-text">There are no shelves to add yet.</p>`;
  } else if (type === "home-tool") {
    title = "Add favorite tool";
    const availablePages = siteData.pages.filter((page) => !homeToolIds.includes(page.id));
    fields = availablePages.length
      ? `<label class="field"><span>Tool</span><select name="toolId">${availablePages.map((page) =>
          `<option value="${escapeHtml(page.id)}">${escapeHtml(page.title)}</option>`
        ).join("")}</select></label>`
      : `<p class="placeholder-text">All available pages are already in your favorites.</p>`;
  } else if (type === "card") {
    title = options.card ? "Edit card" : "Add card";
    const card = options.card || {};
    fields = `${editorField("Title", "title", card.title || "", "text", "Card title")}
      <label class="field"><span>Description</span><textarea name="description" placeholder="Optional details">${escapeHtml(card.description || "")}</textarea></label>
      ${editorField("Image URL (optional)", "imageUrl", card.imageUrl || "", "url", "https://...")}
      ${editorField("Link URL (optional)", "targetUrl", card.targetUrl || "", "url", "https://...")}
      ${editorField("Tags (comma-separated)", "tags", (card.tags || []).join(", "), "text", "Music, Favorites")}
      <p class="card-meta">Tags are shared across the site. New names are added globally when this card is saved.</p>`;
  } else if (type === "profile") {
    title = "Edit profile";
    const profile = currentProfile || {};
    const settings = profile.settings || {};
    fields = `${editorField("Display name", "displayName", profile.displayName || "", "text", currentUser?.email || "")}
      <label class="field"><span>Profile picture</span><input name="avatarFile" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label class="field checkbox-field"><input name="removeAvatar" type="checkbox" /><span>Remove current profile picture</span></label>
      <label class="field checkbox-field"><input name="autoplay" type="checkbox" ${settings.autoplay ? "checked" : ""} /><span>Autoplay next episode</span></label>
      <label class="field checkbox-field"><input name="subtitles" type="checkbox" ${settings.subtitles ? "checked" : ""} /><span>Show subtitles by default</span></label>
      <label class="field checkbox-field"><input name="notifications" type="checkbox" ${settings.notifications ? "checked" : ""} /><span>New episode notifications</span></label>
      <label class="field checkbox-field"><input name="compactCards" type="checkbox" ${settings.compactCards ? "checked" : ""} /><span>Compact cards</span></label>`;
  }

  document.getElementById("editorTitle").textContent = title;
  editorFields.innerHTML = fields;
  editorSave.textContent = type === "page" ? "Add page"
    : type === "folder" ? "Add folder"
      : type === "shelf-shortcut" ? "Add shortcut"
        : type === "home-tool" ? "Add tool"
          : type === "shelf" && !options.shelf ? "Add shelf"
            : type === "card" && !options.card ? "Add card" : "Save";
  editorForm.reset();
  if (type === "profile") {
    editorFields.querySelector('[name="displayName"]').value = currentProfile?.displayName || "";
    for (const setting of ["autoplay", "subtitles", "notifications", "compactCards"]) {
      editorFields.querySelector(`[name="${setting}"]`).checked = Boolean(currentProfile?.settings?.[setting]);
    }
  } else if (type === "shelf") {
    editorFields.querySelector('[name="title"]').value = options.shelf?.title || "";
  } else if (type === "card" && options.card) {
    editorFields.querySelector('[name="title"]').value = options.card.title;
    editorFields.querySelector('[name="description"]').value = options.card.description || "";
    editorFields.querySelector('[name="imageUrl"]').value = options.card.imageUrl || "";
    editorFields.querySelector('[name="targetUrl"]').value = options.card.targetUrl || "";
    editorFields.querySelector('[name="tags"]').value = (options.card.tags || []).join(", ");
  } else if (type === "page" && options.sectionId && !options.parentType) {
    editorFields.querySelector('[name="sectionId"]').value = options.sectionId;
  }
  editorModal.hidden = false;
  editorFields.querySelector("input,textarea,select")?.focus();
}

function closeEditor() {
  editorModal.hidden = true;
  editorState = null;
}

editorModal.addEventListener("click", (event) => {
  if (event.target.closest("[data-editor-close]")) closeEditor();
});

async function fileToAvatarDataUrl(file) {
  if (!file.type.match(/^image\/(png|jpeg|webp)$/) || file.size > 8_000_000) {
    throw new Error("Choose a PNG, JPEG, or WebP image smaller than 8 MB.");
  }
  const image = await createImageBitmap(file);
  const size = 256;
  const scale = Math.min(1, size / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const dataUrl = canvas.toDataURL("image/webp", 0.8);
  if (dataUrl.length > 145_000) throw new Error("That image is too large after compression. Choose another image.");
  return dataUrl;
}

editorForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editorState) return;
  editorError.hidden = true;
  editorSave.disabled = true;
  const data = new FormData(editorForm);
  const value = (name) => String(data.get(name) || "").trim();

  try {
    if (editorState.type === "page") {
      const body = { title: value("title"), sectionId: value("sectionId") };
      if (value("parentType")) {
        body.parentType = value("parentType");
        body.parentId = value("parentId");
      }
      await apiRequest("/pages", {
        method: "POST",
        body,
      });
    } else if (editorState.type === "folder") {
      const destination = getMenuDestination(
        editorState.sectionId,
        editorState.parentType,
        editorState.parentId
      );
      if (!destination) throw new Error("The selected menu location is no longer available.");
      const oldNavigation = JSON.parse(JSON.stringify(navigation));
      destination.push({
        type: "folder",
        id: `folder-${crypto.randomUUID()}`,
        name: value("title"),
        icon: "folder",
        children: [],
      });
      if (!await saveNavigation(oldNavigation)) throw new Error("Could not save this folder.");
    } else if (editorState.type === "shelf-shortcut") {
      const shelf = siteData.pages.flatMap((page) => page.shelves)
        .find((entry) => entry.id === value("shelfId"));
      if (!shelf) throw new Error("That shelf is no longer available.");
      const page = siteData.pages.find((entry) => entry.shelves.some((item) => item.id === shelf.id));
      const destination = getMenuDestination(
        editorState.sectionId,
        editorState.parentType,
        editorState.parentId
      );
      if (!page || !destination) throw new Error("The selected menu location is no longer available.");
      const oldNavigation = JSON.parse(JSON.stringify(navigation));
      destination.push({
        type: "shelf",
        shelfId: shelf.id,
        page: page.id,
        name: shelf.title,
        icon: "bookmark",
      });
      if (!await saveNavigation(oldNavigation)) throw new Error("Could not save this shelf shortcut.");
    } else if (editorState.type === "home-tool") {
      homeToolIds = await apiRequest("/home-tools", {
        method: "PUT",
        body: { pageIds: [...homeToolIds, value("toolId")] },
      });
    } else if (editorState.type === "shelf") {
      if (editorState.shelf) {
        await apiRequest(`/shelves/${encodeURIComponent(editorState.shelf.id)}`, {
          method: "PUT",
          body: { title: value("title") },
        });
      } else {
        await apiRequest("/shelves", {
          method: "POST",
          body: { pageId: editorState.pageId, title: value("title") },
        });
      }
    } else if (editorState.type === "card") {
      const tags = [...new Set(value("tags").split(",").map((tag) => tag.trim()).filter(Boolean))];
      for (const name of tags) {
        await apiRequest("/tags", { method: "POST", body: { name } });
      }
      const card = {
        title: value("title"),
        description: value("description"),
        imageUrl: value("imageUrl"),
        targetUrl: value("targetUrl"),
        tags,
      };
      if (editorState.card) {
        await apiRequest(`/cards/${encodeURIComponent(editorState.card.id)}`, {
          method: "PUT",
          body: card,
        });
      } else {
        await apiRequest("/cards", {
          method: "POST",
          body: { ...card, shelfId: editorState.shelfId },
        });
      }
    } else if (editorState.type === "profile") {
      const body = {
        displayName: value("displayName"),
        settings: Object.fromEntries(
          ["autoplay", "subtitles", "notifications", "compactCards"]
            .map((key) => [key, data.has(key)])
        ),
      };
      const avatar = data.get("avatarFile");
      if (avatar instanceof File && avatar.size) {
        body.avatarDataUrl = await fileToAvatarDataUrl(avatar);
      } else if (data.has("removeAvatar")) {
        body.avatarDataUrl = "";
      }
      currentProfile = await apiRequest("/profile", { method: "PUT", body });
      applyTheme(currentProfile.theme);
    }
    closeEditor();
    await refreshPublicData();
  } catch (error) {
    editorError.textContent = error.message;
    editorError.hidden = false;
  } finally {
    editorSave.disabled = false;
  }
});

async function moveShelf(id, direction) {
  try {
    await apiRequest(`/shelves/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { direction },
    });
    await refreshPublicData();
  } catch (error) {
    setSidebarStatus(error.message);
  }
}

async function deleteShelf(id) {
  const shelf = siteData.pages.flatMap((page) => page.shelves).find((item) => item.id === id);
  if (!shelf || !confirm(`Remove "${shelf.title}" and all cards on it?`)) return;
  try {
    await apiRequest(`/shelves/${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshPublicData();
  } catch (error) {
    setSidebarStatus(error.message);
  }
}

async function deleteCard(id) {
  const card = siteData.pages.flatMap((page) => page.shelves)
    .flatMap((shelf) => shelf.cards).find((item) => item.id === id);
  if (!card || !confirm(`Remove "${card.title}"?`)) return;
  try {
    await apiRequest(`/cards/${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshPublicData();
  } catch (error) {
    setSidebarStatus(error.message);
  }
}

/* ---------- Navigation builder ---------- */
function navigationNodeType(node) {
  return node.type || (node.shelfId ? "shelf" : node.page ? "page" : "folder");
}

function findNavigationNodeLocation(currentNavigation, type, id) {
  const search = (items, sectionId) => {
    for (let index = 0; index < items.length; index += 1) {
      const node = items[index];
      const nodeType = navigationNodeType(node);
      const nodeId = nodeType === "page" ? node.page : nodeType === "folder" ? node.id : node.shelfId;
      if (nodeType === type && nodeId === id) return { node, items, index, sectionId };
      const nested = search(node.children || [], sectionId);
      if (nested) return nested;
    }
    return null;
  };
  for (const section of currentNavigation) {
    const result = search(section.items, section.id);
    if (result) return result;
  }
  return null;
}

function getMenuDestination(sectionId, parentType = null, parentId = null) {
  const section = navigation.find((item) => item.id === sectionId);
  if (!section) return null;
  if (!parentType) return section.items;
  const parent = findNavigationNodeLocation(navigation, parentType, parentId);
  if (!parent || parent.sectionId !== sectionId) return null;
  parent.node.children ||= [];
  return parent.node.children;
}

function navItemTitle(item) {
  if (item.customName) return item.customName;
  if (navigationNodeType(item) === "shelf") {
    const shelf = siteData.pages.flatMap((page) => page.shelves).find((entry) => entry.id === item.shelfId);
    return shelf?.title || item.name;
  }
  if (navigationNodeType(item) === "page") {
    return siteData.pages.find((page) => page.id === item.page)?.title || item.name;
  }
  return item.name;
}

function makeMenuRenameInput(name, type, id) {
  const input = document.createElement("input");
  input.type = "text";
  input.className = "nav-inline-rename";
  input.value = name;
  input.maxLength = type === "section" ? 50 : 60;
  input.autocomplete = "off";
  input.spellcheck = false;
  input.dataset.navRename = "";
  input.dataset.renameType = type;
  input.dataset.renameId = id;
  input.dataset.originalName = name;
  input.setAttribute("aria-label", `Rename ${name}`);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      input.blur();
    } else if (event.key === "Escape") {
      input.value = input.dataset.originalName;
      input.blur();
    }
  });
  input.addEventListener("blur", () => {
    const newName = input.value.trim();
    const oldName = input.dataset.originalName;
    if (!newName) {
      input.value = oldName;
      setSidebarStatus("Menu names cannot be empty.");
      return;
    }
    if (newName === oldName) return;

    const oldNavigation = JSON.parse(JSON.stringify(navigation));
    if (type === "section") {
      const section = navigation.find((item) => item.id === id);
      if (!section) return;
      section.label = newName;
    } else {
      const location = findNavigationNodeLocation(navigation, type, id);
      if (!location) return;
      if (type === "folder") location.node.name = newName;
      else location.node.customName = newName;
    }
    void saveNavigation(oldNavigation);
  });
  return input;
}

function renderNavigationNode(item, sectionId) {
  const type = navigationNodeType(item);
  const nodeId = type === "page" ? item.page : type === "folder" ? item.id : item.shelfId;
  const li = document.createElement("li");
  li.className = "nav-item";
  li.dataset.navNode = nodeId;
  li.dataset.nodeType = type;
  li.dataset.section = sectionId;

  if (navEditMode) {
    const iconButton = document.createElement("button");
    iconButton.type = "button";
    iconButton.className = "nav-icon-edit";
    iconButton.dataset.editNavIcon = "";
    iconButton.dataset.nodeType = type;
    iconButton.dataset.nodeId = nodeId;
    iconButton.setAttribute("aria-label", `Change ${navItemTitle(item)} icon`);
    iconButton.innerHTML = iconMarkup(item.icon);
    li.appendChild(iconButton);
  } else {
    const icon = document.createElement("span");
    icon.className = "nav-item-icon";
    icon.innerHTML = iconMarkup(item.icon);
    li.appendChild(icon);
  }

  let link;
  if (navEditMode) {
    link = document.createElement("div");
    link.className = "nav-link nav-rename-link";
    link.appendChild(makeMenuRenameInput(navItemTitle(item), type, nodeId));
  } else if (type === "folder") {
    link = document.createElement("button");
    link.type = "button";
    link.className = "nav-link nav-folder-toggle";
    link.dataset.toggleNavFolder = item.id;
    link.setAttribute("aria-expanded", String(!collapsedNavFolders.has(item.id)));
  } else {
    link = document.createElement("a");
    link.href = type === "shelf"
      ? `#${item.page}?shelf=${encodeURIComponent(item.shelfId)}`
      : `#${item.page}`;
    link.className = "nav-link";
    link.dataset.page = item.page;
  }
  if (!navEditMode) {
    const label = document.createElement("span");
    label.textContent = navItemTitle(item);
    link.appendChild(label);
  }
  li.appendChild(link);

  if (navEditMode) {
    const actions = document.createElement("span");
    actions.className = "nav-node-actions";
    if (type !== "shelf") {
      const add = document.createElement("button");
      add.type = "button";
      add.className = "nav-node-add";
      add.dataset.menuAdd = "";
      add.dataset.section = sectionId;
      add.dataset.parentType = type;
      add.dataset.parentId = nodeId;
      add.dataset.parentName = navItemTitle(item);
      add.setAttribute("aria-label", `Add under ${navItemTitle(item)}`);
      add.textContent = "+";
      actions.appendChild(add);
    }
    const isCustomPage = type === "page" &&
      siteData.pages.find((page) => page.id === item.page)?.isSystem === false;
    if (type !== "page" || isCustomPage) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "nav-node-remove";
      remove.dataset.removeMenuNode = "";
      remove.dataset.nodeType = type;
      remove.dataset.nodeId = nodeId;
      remove.setAttribute("aria-label", `Remove ${navItemTitle(item)} from menu`);
      remove.textContent = "×";
      actions.appendChild(remove);
    }
    li.appendChild(actions);
  }

  const children = item.children || [];
  const isCollapsed = type === "folder" && collapsedNavFolders.has(item.id) && !navEditMode;
  if (children.length) {
    const list = document.createElement("ul");
    list.className = "nav-list nav-children";
    list.hidden = isCollapsed;
    for (const child of children) list.appendChild(renderNavigationNode(child, sectionId));
    li.appendChild(list);
  }
  return li;
}

function showMenuAddOptions(anchor, options) {
  document.querySelectorAll(".nav-add-popover").forEach((menu) => menu.remove());
  const popover = document.createElement("div");
  popover.className = "nav-add-popover";
  for (const [type, label] of [
    ["page", "New page"],
    ["folder", "New folder"],
    ["shelf-shortcut", "Add shelf shortcut"],
  ]) {
    const action = document.createElement("button");
    action.type = "button";
    action.textContent = label;
    action.addEventListener("click", () => {
      popover.remove();
      openEditor(type, options);
    });
    popover.appendChild(action);
  }
  anchor.after(popover);
}

function buildNav() {
  const nav = document.getElementById("nav");
  nav.replaceChildren();
  nav.classList.toggle("nav-editing", navEditMode);
  const editButton = document.getElementById("navEditButton");
  editButton.hidden = !currentUser;
  editButton.textContent = navEditMode ? "Done" : "Edit Menu";
  nav.setAttribute(
    "aria-label",
    currentUser
      ? navEditMode
        ? "Menu editor. Drag pages to reorder or nest them."
        : "Main navigation"
      : "Main navigation"
  );

  navigation.forEach((section) => {
    const wrapper = document.createElement("div");
    wrapper.className = "nav-section";
    wrapper.dataset.navSection = section.id;

    const heading = document.createElement("div");
    heading.className = "nav-section-heading";
    heading.dataset.navSectionHandle = section.id;
    heading.title = currentUser ? "Press and hold, then drag to reorder this section" : "";
    const label = navEditMode
      ? makeMenuRenameInput(section.label, "section", section.id)
      : document.createElement("p");
    if (!navEditMode) {
      label.className = "nav-section-label";
      label.textContent = section.label;
    } else {
      label.classList.add("nav-section-label");
    }
    heading.appendChild(label);

    if (navEditMode) {
      const add = document.createElement("button");
      add.type = "button";
      add.className = "nav-node-add nav-section-add";
      add.dataset.menuAdd = "";
      add.dataset.section = section.id;
      add.setAttribute("aria-label", `Add to ${section.label}`);
      add.textContent = "+";
      heading.appendChild(add);
    }

    const list = document.createElement("ul");
    list.className = "nav-list";
    section.items.forEach((item) => list.appendChild(renderNavigationNode(item, section.id)));

    wrapper.appendChild(heading);
    wrapper.appendChild(list);
    nav.appendChild(wrapper);
  });

  if (currentUser && navEditMode) {
    const addNode = document.createElement("button");
    addNode.type = "button";
    addNode.className = "nav-add-page";
    addNode.dataset.addRootMenuNode = "";
    addNode.textContent = "+ Add to menu";
    nav.appendChild(addNode);
  }
}

const nav = document.getElementById("nav");
nav.addEventListener("click", (event) => {
  if (Date.now() < suppressNavClickUntil) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const folderToggle = event.target.closest("[data-toggle-nav-folder]");
  if (folderToggle) {
    const id = folderToggle.dataset.toggleNavFolder;
    if (collapsedNavFolders.has(id)) collapsedNavFolders.delete(id);
    else collapsedNavFolders.add(id);
    buildNav();
    return;
  }
  const iconButton = event.target.closest("[data-edit-nav-icon]");
  if (iconButton) {
    openIconPicker(iconButton.dataset.nodeType, iconButton.dataset.nodeId);
    return;
  }
  const menuAdd = event.target.closest("[data-menu-add]");
  if (menuAdd) {
    showMenuAddOptions(menuAdd, {
      sectionId: menuAdd.dataset.section,
      parentType: menuAdd.dataset.parentType || null,
      parentId: menuAdd.dataset.parentId || null,
      parentName: menuAdd.dataset.parentName || "",
    });
    return;
  }
  if (event.target.closest("[data-add-root-menu-node]")) {
    openEditor("page");
    return;
  }
  const removeNode = event.target.closest("[data-remove-menu-node]");
  if (removeNode) {
    const oldNavigation = JSON.parse(JSON.stringify(navigation));
    const location = findNavigationNodeLocation(navigation, removeNode.dataset.nodeType, removeNode.dataset.nodeId);
    if (location) {
      location.items.splice(location.index, 1, ...(location.node.children || []));
      buildNav();
      void saveNavigation(oldNavigation);
    }
    return;
  }
});

let pendingNavDrag = null;
let activeNavDrag = null;
let suppressNavClickUntil = 0;
const collapsedNavFolders = new Set();

async function saveNavigation(oldNavigation) {
  try {
    navigation = await apiRequest("/navigation", {
      method: "PUT",
      body: { navigation },
    });
    siteData.navigation = navigation;
    buildNav();
    return true;
  } catch (error) {
    navigation = oldNavigation;
    siteData.navigation = navigation;
    buildNav();
    setSidebarStatus(error.message);
    return false;
  }
}

function clearNavDrag() {
  clearTimeout(pendingNavDrag?.timer);
  pendingNavDrag = null;
  activeNavDrag = null;
  nav.classList.remove("dragging-nav");
  document.querySelectorAll(".nav-drop-target, .nav-dragging").forEach((element) => {
    element.classList.remove("nav-drop-target", "nav-dragging");
  });
}

nav.addEventListener("pointerdown", (event) => {
  if (!currentUser || !navEditMode || event.button !== 0 ||
      event.target.closest("button, .nav-inline-rename")) return;
  const sectionHandle = event.target.closest("[data-nav-section-handle]");
  const navItem = event.target.closest("[data-nav-node]");
  const type = sectionHandle ? "section" : navItem ? navigationNodeType({ type: navItem.dataset.nodeType }) : null;
  if (!type) return;

  pendingNavDrag = {
    type,
    sectionId: type === "section" ? sectionHandle.dataset.navSectionHandle : navItem.dataset.section,
    nodeId: type === "section" ? null : navItem.dataset.navNode,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    timer: setTimeout(() => {
      if (!pendingNavDrag) return;
      activeNavDrag = { ...pendingNavDrag };
      nav.classList.add("dragging-nav");
      const source = type === "section"
        ? nav.querySelector(`[data-nav-section="${CSS.escape(activeNavDrag.sectionId)}"]`)
        : nav.querySelector(`[data-nav-node="${CSS.escape(activeNavDrag.nodeId)}"]`);
      source?.classList.add("nav-dragging");
    }, 450),
  };
});

document.addEventListener("pointermove", (event) => {
  if (pendingNavDrag && !activeNavDrag && event.pointerId === pendingNavDrag.pointerId) {
    if (Math.hypot(event.clientX - pendingNavDrag.startX, event.clientY - pendingNavDrag.startY) > 10) {
      clearNavDrag();
    }
    return;
  }
  if (!activeNavDrag || event.pointerId !== activeNavDrag.pointerId) return;
  event.preventDefault();

  document.querySelectorAll(".nav-drop-target").forEach((element) => {
    element.classList.remove("nav-drop-target");
  });
  const hovered = document.elementFromPoint(event.clientX, event.clientY);
  const target = activeNavDrag.type === "section"
    ? hovered?.closest("[data-nav-section]")
    : hovered?.closest("[data-nav-node], [data-nav-section]");
  if (!target) return;
  const targetId = activeNavDrag.type === "section" ? target.dataset.navSection : target.dataset.navNode;
  const sourceId = activeNavDrag.type === "section" ? activeNavDrag.sectionId : activeNavDrag.nodeId;
  if (targetId !== sourceId) target.classList.add("nav-drop-target");
});

document.addEventListener("pointerup", (event) => {
  if (pendingNavDrag && !activeNavDrag && event.pointerId === pendingNavDrag.pointerId) {
    clearNavDrag();
    return;
  }
  if (!activeNavDrag || event.pointerId !== activeNavDrag.pointerId) return;

  const drag = activeNavDrag;
  const targetElement = document.elementFromPoint(event.clientX, event.clientY);
  const oldNavigation = JSON.parse(JSON.stringify(navigation));
  let changed = false;
  if (drag.type === "section") {
    const targetSectionElement = targetElement?.closest("[data-nav-section]");
    const targetId = targetSectionElement?.dataset.navSection;
    const sourceIndex = navigation.findIndex((section) => section.id === drag.sectionId);
    const targetIndex = navigation.findIndex((section) => section.id === targetId);
    if (sourceIndex >= 0 && targetIndex >= 0 && sourceIndex !== targetIndex) {
      const [moved] = navigation.splice(sourceIndex, 1);
      const rect = targetSectionElement.getBoundingClientRect();
      const adjustedTargetIndex = targetIndex - (sourceIndex < targetIndex ? 1 : 0);
      const insertAt = adjustedTargetIndex + (event.clientY > rect.top + rect.height / 2 ? 1 : 0);
      navigation.splice(Math.min(insertAt, navigation.length), 0, moved);
      changed = true;
    }
  } else {
    const source = findNavigationNodeLocation(navigation, drag.type, drag.nodeId);
    const targetItem = targetElement?.closest("[data-nav-node]");
    const targetSection = targetElement?.closest("[data-nav-section]");
    const target = targetItem
      ? findNavigationNodeLocation(navigation, targetItem.dataset.nodeType, targetItem.dataset.navNode)
      : null;
    if (source && targetItem && target && !(source.items === target.items && source.index === target.index)) {
      const isDescendant = (node, id) =>
        (node.children || []).some((child) =>
          (child.page || child.id || child.shelfId) === id || isDescendant(child, id)
        );
      if (!isDescendant(source.node, targetItem.dataset.navNode)) {
        const rect = targetItem.getBoundingClientRect();
        const nest = ["page", "folder"].includes(targetItem.dataset.nodeType) &&
          event.clientX > rect.left + rect.width * 0.7;
        source.items.splice(source.index, 1);
        const refreshedTarget = findNavigationNodeLocation(
          navigation,
          targetItem.dataset.nodeType,
          targetItem.dataset.navNode
        );
        if (refreshedTarget) {
          if (nest) {
            refreshedTarget.node.children ||= [];
            refreshedTarget.node.children.push(source.node);
          } else {
            const insertIndex = refreshedTarget.index + (event.clientY > rect.top + rect.height / 2 ? 1 : 0);
            refreshedTarget.items.splice(insertIndex, 0, source.node);
          }
          changed = true;
        }
      }
    } else if (source && targetSection) {
      const section = navigation.find((entry) => entry.id === targetSection.dataset.navSection);
      if (section) {
        source.items.splice(source.index, 1);
        section.items.push(source.node);
        changed = true;
      }
    }
  }

  suppressNavClickUntil = Date.now() + 500;
  clearNavDrag();
  if (changed) {
    buildNav();
    void saveNavigation(oldNavigation);
  }
});

document.addEventListener("pointercancel", (event) => {
  if (event.pointerId === pendingNavDrag?.pointerId || event.pointerId === activeNavDrag?.pointerId) {
    clearNavDrag();
  }
});

document.getElementById("navEditButton").addEventListener("click", () => {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }
  navEditMode = !navEditMode;
  buildNav();
});

const iconPickerModal = document.getElementById("iconPickerModal");
let iconPickerTarget = null;

function openIconPicker(type, id) {
  iconPickerTarget = { type, id };
  const choices = document.getElementById("iconPickerOptions");
  choices.replaceChildren();
  const iconChoices = Object.keys(icons).filter(
    (name) => !["pencil", "trash", "chevron-up", "chevron-down"].includes(name)
  );
  for (const name of iconChoices) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "icon-picker-option";
    option.dataset.iconName = name;
    option.setAttribute("aria-label", name);
    option.title = name;
    option.innerHTML = iconMarkup(name);
    choices.appendChild(option);
  }
  iconPickerModal.hidden = false;
}

iconPickerModal.addEventListener("click", (event) => {
  if (event.target.closest("[data-icon-picker-close]")) {
    iconPickerModal.hidden = true;
    iconPickerTarget = null;
    return;
  }
  const option = event.target.closest("[data-icon-name]");
  if (!option || !iconPickerTarget) return;
  const oldNavigation = JSON.parse(JSON.stringify(navigation));
  const location = findNavigationNodeLocation(
    navigation,
    iconPickerTarget.type,
    iconPickerTarget.id
  );
  if (location) {
    location.node.icon = option.dataset.iconName;
    buildNav();
    void saveNavigation(oldNavigation);
  }
  iconPickerModal.hidden = true;
  iconPickerTarget = null;
});

async function deletePage(id) {
  const page = siteData.pages.find((entry) => entry.id === id);
  if (!page || !confirm(`Remove "${page.title}" and all its shelves and cards?`)) return;
  try {
    await apiRequest(`/pages/${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshPublicData();
    if (window.location.hash === `#${id}`) window.location.hash = "#watching";
  } catch (error) {
    setSidebarStatus(error.message);
  }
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
const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
let themePreference = "system";

function applyTheme(theme) {
  if (!["system", "night-owl", "tokyo-night"].includes(theme)) return;
  themePreference = theme;
  const resolvedTheme = theme === "system"
    ? (systemThemeQuery.matches ? "tokyo-night" : "night-owl")
    : theme;
  root.setAttribute("data-theme", resolvedTheme);
  try {
    localStorage.setItem("rs-theme", theme);
  } catch (e) {
    /* storage may be unavailable; theme still applies for this session */
  }
}

function applySystemThemeIfSelected() {
  if (themePreference === "system") applyTheme("system");
}

systemThemeQuery.addEventListener("change", applySystemThemeIfSelected);

themeToggle.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "night-owl" ? "tokyo-night" : "night-owl";
  void updateThemePreference(next);
});

async function updateThemePreference(theme) {
  applyTheme(theme);
  if (currentProfile) currentProfile.theme = theme;
  if (!currentUser) return;
  try {
    currentProfile = await apiRequest("/profile", {
      method: "PUT",
      body: { theme },
    });
    renderPage();
  } catch (error) {
    setSidebarStatus(`Theme changed on this device, but sync failed: ${error.message}`);
  }
}

let savedTheme = null;
try {
  savedTheme = localStorage.getItem("rs-theme");
} catch (e) {
  savedTheme = null;
}
applyTheme(["system", "night-owl", "tokyo-night"].includes(savedTheme) ? savedTheme : "system");

/* ---------- Shorts channels ---------- */

const YOUTUBE_API_PROXY_URL =
  "https://rs-youtube-proxy.aoldadaniel.workers.dev/channels";

const LEVELS = [
  { id: "easy", label: "Easy", color: "#34d399" },
  { id: "medium", label: "Medium", color: "#facc15" },
  { id: "hard", label: "Hard", color: "#f87171" },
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

function emptyUsageStats() {
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 29);
  const daily = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return { date: date.toISOString().slice(0, 10), seconds: 0 };
  });
  return { daily, tools: [] };
}

function currentUsageTool() {
  const route = window.location.hash.replace(/^#/, "").split("?")[0] || "home";
  return route === "coming-soon" ? "search" : route;
}

function isUsagePageActive() {
  return Boolean(currentUser) && document.visibilityState === "visible" && document.hasFocus();
}

let usageToolId = null;
let usageTimer = null;
let usageLastTick = 0;
let usageActiveRemainder = 0;
let usageWasActive = false;
let usageErrorShown = false;

function updateLocalUsage(entry) {
  usageStats ||= emptyUsageStats();
  const today = new Date().toISOString().slice(0, 10);
  let todayEntry = usageStats.daily.find((item) => item.date === today);
  if (!todayEntry) {
    usageStats.daily.shift();
    todayEntry = { date: today, seconds: 0 };
    usageStats.daily.push(todayEntry);
  }
  let tool = usageStats.tools.find((item) => item.toolId === entry.toolId);
  if (!tool) {
    const page = siteData.pages.find((item) => item.id === entry.toolId);
    tool = {
      toolId: entry.toolId,
      toolName: entry.toolId === "search" ? "Search"
        : entry.toolId === "home" ? "Home"
          : page?.title || "Tool",
      opens: 0,
      seconds: 0,
    };
    usageStats.tools.push(tool);
  }
  todayEntry.seconds += entry.activeSeconds || 0;
  tool.opens += entry.opens || 0;
  tool.seconds += entry.activeSeconds || 0;
}

async function persistUsage(entry, keepalive = false) {
  try {
    await apiRequest("/usage", { method: "POST", body: entry, keepalive });
    updateLocalUsage(entry);
    usageErrorShown = false;
    refreshUsagePanels();
  } catch (error) {
    if (!usageErrorShown) setSidebarStatus(`Usage stats could not be saved: ${error.message}`);
    usageErrorShown = true;
  }
}

function flushUsageTime(keepalive = false) {
  const now = performance.now();
  if (usageLastTick) {
    const elapsed = Math.min(60, Math.max(0, (now - usageLastTick) / 1000));
    if (usageWasActive && usageToolId) {
      usageActiveRemainder += elapsed;
      const activeSeconds = Math.floor(usageActiveRemainder);
      if (activeSeconds > 0) {
        usageActiveRemainder -= activeSeconds;
        void persistUsage({ toolId: usageToolId, activeSeconds }, keepalive);
      }
    }
  }
  usageLastTick = now;
  usageWasActive = isUsagePageActive();
}

function trackUsagePageOpen() {
  if (!currentUser) return;
  const nextToolId = currentUsageTool();
  if (!siteData.pages.some((page) => page.id === nextToolId) &&
      !["home", "search"].includes(nextToolId)) {
    usageToolId = null;
    usageActiveRemainder = 0;
    return;
  }
  flushUsageTime();
  usageToolId = nextToolId;
  usageActiveRemainder = 0;
  void persistUsage({ toolId: usageToolId, opens: 1 });
}

function startUsageTracking() {
  if (!currentUser) {
    stopUsageTracking();
    return;
  }
  if (usageTimer) clearInterval(usageTimer);
  usageLastTick = 0;
  usageToolId = null;
  usageWasActive = false;
  trackUsagePageOpen();
  usageTimer = setInterval(flushUsageTime, 10_000);
}

function stopUsageTracking() {
  flushUsageTime();
  if (usageTimer) clearInterval(usageTimer);
  usageTimer = null;
  usageToolId = null;
  usageLastTick = 0;
  usageActiveRemainder = 0;
  usageWasActive = false;
}

document.addEventListener("visibilitychange", () => flushUsageTime());
window.addEventListener("focus", () => flushUsageTime());
window.addEventListener("blur", () => flushUsageTime());
window.addEventListener("pagehide", () => flushUsageTime(true));

async function refreshPublicData() {
  try {
    const [channels, data] = await Promise.all([
      apiRequest("/shorts"),
      apiRequest("/site"),
    ]);
    sharedChannels = channels;
    siteData = data;
    navigation = data.navigation;
    sharedLoadError = "";
    currentProfile = currentUser ? await apiRequest("/profile") : null;
    if (currentUser) {
      if (currentProfile?.theme) applyTheme(currentProfile.theme);
      const [statsResult, toolsResult] = await Promise.allSettled([
        apiRequest("/usage"),
        apiRequest("/home-tools"),
      ]);
      if (statsResult.status === "fulfilled") usageStats = statsResult.value;
      else {
        usageStats = emptyUsageStats();
        setSidebarStatus(`Usage stats could not be loaded: ${statsResult.reason.message}`);
      }
      if (toolsResult.status === "fulfilled") homeToolIds = toolsResult.value;
      else {
        homeToolIds = [];
        setSidebarStatus(`Favorite tools could not be loaded: ${toolsResult.reason.message}`);
      }
    } else {
      usageStats = null;
      homeToolIds = [];
      homeToolEditMode = false;
      navEditMode = false;
    }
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

  await refreshPublicData();
  startUsageTracking();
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
        ${media}
      </div>
      <div class="channel-info">
        <a class="channel-name" href="${escapeHtml(channel.url)}" target="_blank" rel="noopener">${escapeHtml(channel.name)}</a>
        <p class="channel-desc">${escapeHtml(channel.description)}</p>
        <div class="channel-tags">
          <span class="tag tag-level" style="--chip-color:${level.color}">${level.label}</span>
          ${subsTag}
          ${categoryTags}
        </div>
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

  document.getElementById("tagGroup").innerHTML = siteData.tags.map(
    (tag) => `<button type="button" class="chip ${selectedTags.has(tag.name) ? "selected" : ""}" data-tag="${escapeHtml(tag.name)}">${escapeHtml(tag.name)}</button>`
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
    if (!editorModal.hidden) closeEditor();
    if (!iconPickerModal.hidden) {
      iconPickerModal.hidden = true;
      iconPickerTarget = null;
    }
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

    try {
      await migrateLocalChannels();
    } catch (error) {
      setSidebarStatus(`Signed in, but channel sync failed: ${error.message}`);
    }

    await refreshPublicData();
    startUsageTracking();
    if (deferredAuthAction === "add-channel") {
      openChannelModal();
    } else if (deferredAuthAction?.type === "add-card") {
      openEditor("card", { shelfId: deferredAuthAction.shelfId });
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
  stopUsageTracking();
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } catch (error) {
    setSidebarStatus(`Signed out locally; server session could not be revoked: ${error.message}`);
  }
  setAuthToken(null);
  currentUser = null;
  currentProfile = null;
  navigation = JSON.parse(JSON.stringify(sections));
  buildNav();
  renderPage();
  await refreshPublicData();
  startUsageTracking();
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
window.addEventListener("hashchange", () => {
  flushUsageTime();
  renderPage();
  trackUsagePageOpen();
});
renderPage();
void initializeSharedData();
