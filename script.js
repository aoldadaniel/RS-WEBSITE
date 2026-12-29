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
let navigation = JSON.parse(JSON.stringify(sections));
let siteData = { pages: [], tags: [], navigation };
let contentEditMode = false;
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

function profileAvatarMarkup(profile = currentProfile) {
  const image = profile?.avatarDataUrl
    ? `<img src="${escapeHtml(profile.avatarDataUrl)}" alt="" />`
    : escapeHtml((profile?.displayName || profile?.email || currentUser?.email || "?").trim().charAt(0).toUpperCase());
  return `<span class="profile-avatar">${image}</span>`;
}

function updateProfileAvatar() {
  const shortcut = document.getElementById("profileShortcut");
  if (shortcut) shortcut.innerHTML = profileAvatarMarkup();
}

function renderCatalogCard(card) {
  const media = card.imageUrl
    ? `<img src="${escapeHtml(card.imageUrl)}" alt="" loading="lazy" />`
    : `<span class="catalog-card-placeholder">${escapeHtml(card.title.charAt(0).toUpperCase())}</span>`;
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
      <div class="catalog-card-media">${media}</div>
      <div class="catalog-card-body">
        ${title}
        ${card.description ? `<p class="catalog-card-description">${escapeHtml(card.description)}</p>` : ""}
        ${tags}
        ${actions}
      </div>
    </article>`;
}

function renderCatalogPage(page, { showHeader = true } = {}) {
  const editControls = currentUser
    ? `<div class="page-edit-toolbar">
         <button type="button" class="btn ghost" data-page-edit>${contentEditMode ? "Done" : "Edit shelves"}</button>
         ${contentEditMode ? `<button type="button" class="btn primary" data-add-shelf="${escapeHtml(page.id)}">+ Add shelf</button>` : ""}
       </div>`
    : "";
  const shelves = page.shelves.map((shelf, index) => {
    const shelfControls = contentEditMode && currentUser
      ? `<div class="shelf-actions">
           <button type="button" class="text-action" data-move-shelf="up" data-shelf-id="${escapeHtml(shelf.id)}" ${index === 0 ? "disabled" : ""} aria-label="Move shelf up">↑</button>
           <button type="button" class="text-action" data-move-shelf="down" data-shelf-id="${escapeHtml(shelf.id)}" ${index === page.shelves.length - 1 ? "disabled" : ""} aria-label="Move shelf down">↓</button>
           <button type="button" class="text-action" data-edit-shelf="${escapeHtml(shelf.id)}">Rename</button>
           <button type="button" class="text-action danger" data-delete-shelf="${escapeHtml(shelf.id)}">Remove</button>
         </div>`
      : "";
    const cards = shelf.cards.length
      ? shelf.cards.map(renderCatalogCard).join("")
      : `<p class="empty-shelf">This shelf is empty${contentEditMode && currentUser ? " — add a card to get started." : "."}</p>`;
    const addCard = `<button type="button" class="catalog-add-card" data-add-card="${escapeHtml(shelf.id)}">+ Add card</button>`;
    return `
      <section class="catalog-shelf">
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
         <div><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.description)}</p></div>
         ${editControls}
       </div>`
    : `<div class="page-edit-toolbar shorts-edit-toolbar">${editControls}</div>`;
  return `
    ${header}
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
  const totalCards = siteData.pages.reduce(
    (total, page) => total + page.shelves.reduce((count, shelf) => count + shelf.cards.length, 0),
    0
  );
  const totalShelves = siteData.pages.reduce((total, page) => total + page.shelves.length, 0);
  const memberSince = currentProfile?.createdAt
    ? new Date(currentProfile.createdAt).toLocaleDateString()
    : "—";
  const displayName = currentProfile?.displayName || currentUser.email.split("@")[0];
  const theme = currentProfile?.theme || document.documentElement.dataset.theme;
  return `
    ${pageHeader("Profile", "Your shared account, preferences, and activity.")}
    <section class="profile-panel panel">
      <div class="profile">
        ${profileAvatarMarkup()}
        <div>
          <div class="profile-name">${escapeHtml(displayName)}</div>
          <div class="profile-sub">${escapeHtml(currentUser.email)}</div>
        </div>
        <div class="profile-actions">
          <button type="button" class="btn ghost" data-edit-profile>Edit profile</button>
          <button type="button" class="btn ghost" data-auth-logout>Sign out</button>
        </div>
      </div>
      <div class="profile-stat-grid">
        <div class="profile-stat"><strong>${totalCards}</strong><span>Cards</span></div>
        <div class="profile-stat"><strong>${totalShelves}</strong><span>Shelves</span></div>
        <div class="profile-stat"><strong>${sharedChannels.length}</strong><span>Shorts channels</span></div>
        <div class="profile-stat"><strong>${siteData.tags.length}</strong><span>Global tags</span></div>
      </div>
      <div class="setting-row"><span>Email</span><span class="card-meta">${escapeHtml(currentUser.email)}</span></div>
      <div class="setting-row"><span>Member since</span><span class="card-meta">${escapeHtml(memberSince)}</span></div>
      <div class="profile-theme">
        <span>Color theme</span>
        <div class="theme-options">
          <button type="button" class="chip ${theme === "system" ? "selected" : ""}" data-theme-option="system">System</button>
          <button type="button" class="chip ${theme === "night-owl" ? "selected" : ""}" data-theme-option="night-owl">Night Owl · Light</button>
          <button type="button" class="chip ${theme === "tokyo-night" ? "selected" : ""}" data-theme-option="tokyo-night">Tokyo Night · Dark</button>
        </div>
      </div>
    </section>`;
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
  const name = window.location.hash.replace("#", "") || "watching";
  const page = siteData.pages.find((entry) => entry.id === name);
  if (name === "profile") {
    content.innerHTML = renderProfilePage();
  } else if (name === "coming-soon" || comingSoonPages.has(name)) {
    content.innerHTML = renderComingSoon();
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

  closeMenu();
  window.scrollTo(0, 0);
}

document.getElementById("searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (window.location.hash === "#coming-soon") renderPage();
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
    fields = `${editorField("Page name", "title", "", "text", "My collection")}
      <label class="field"><span>Sidebar section</span><select name="sectionId">${sectionOptions}</select></label>`;
  } else if (type === "shelf") {
    title = options.shelf ? "Rename shelf" : "Add shelf";
    fields = editorField("Shelf name", "title", options.shelf?.title || "", "text", "Favorites");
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
      <label class="field"><span>Theme</span><select name="theme">
        <option value="system" ${profile.theme === "system" ? "selected" : ""}>System</option>
        <option value="night-owl" ${profile.theme === "night-owl" ? "selected" : ""}>Night Owl · Light</option>
        <option value="tokyo-night" ${profile.theme === "tokyo-night" ? "selected" : ""}>Tokyo Night · Dark</option>
      </select></label>
      <label class="field checkbox-field"><input name="removeAvatar" type="checkbox" /><span>Remove current profile picture</span></label>
      <label class="field checkbox-field"><input name="autoplay" type="checkbox" ${settings.autoplay ? "checked" : ""} /><span>Autoplay next episode</span></label>
      <label class="field checkbox-field"><input name="subtitles" type="checkbox" ${settings.subtitles ? "checked" : ""} /><span>Show subtitles by default</span></label>
      <label class="field checkbox-field"><input name="notifications" type="checkbox" ${settings.notifications ? "checked" : ""} /><span>New episode notifications</span></label>
      <label class="field checkbox-field"><input name="compactCards" type="checkbox" ${settings.compactCards ? "checked" : ""} /><span>Compact cards</span></label>`;
  }

  document.getElementById("editorTitle").textContent = title;
  editorFields.innerHTML = fields;
  editorSave.textContent = type === "page" ? "Add page" : type === "shelf" && !options.shelf
    ? "Add shelf"
    : type === "card" && !options.card
      ? "Add card"
      : "Save";
  editorForm.reset();
  if (type === "profile") {
    editorFields.querySelector('[name="displayName"]').value = currentProfile?.displayName || "";
    editorFields.querySelector('[name="theme"]').value = currentProfile?.theme || "tokyo-night";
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
      await apiRequest("/pages", {
        method: "POST",
        body: { title: value("title"), sectionId: value("sectionId") },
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
        theme: value("theme"),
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
function buildNav() {
  const nav = document.getElementById("nav");
  nav.replaceChildren();
  nav.setAttribute(
    "aria-label",
    currentUser
      ? "Main navigation. Press and hold a page or section, then drag to reorder."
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
    const label = document.createElement("p");
    label.className = "nav-section-label";
    label.textContent = section.label;
    heading.appendChild(label);

    const list = document.createElement("ul");
    list.className = "nav-list";

    section.items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "nav-item";
      li.dataset.navItem = item.page;
      li.dataset.section = section.id;
      const link = document.createElement("a");
      link.href = `#${item.page}`;
      link.className = "nav-link";
      link.dataset.page = item.page;
      link.title = currentUser ? "Press and hold, then drag to reorder this page" : "";
      link.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[item.icon] || icons.folder}</svg>`;
      const linkLabel = document.createElement("span");
      linkLabel.textContent = item.name;
      link.appendChild(linkLabel);

      li.appendChild(link);
      const page = siteData.pages.find((entry) => entry.id === item.page);
      if (currentUser && page && !page.isSystem) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "nav-delete-button";
        remove.dataset.deletePage = page.id;
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${page.title} page`);
        li.appendChild(remove);
      }
      list.appendChild(li);
    });

    wrapper.appendChild(heading);
    wrapper.appendChild(list);
    nav.appendChild(wrapper);
  });

  if (currentUser) {
    const addPage = document.createElement("button");
    addPage.type = "button";
    addPage.className = "nav-add-page";
    addPage.textContent = "+ Add page";
    addPage.addEventListener("click", () => openEditor("page"));
    nav.appendChild(addPage);
  }
}

const nav = document.getElementById("nav");
nav.addEventListener("click", (event) => {
  if (Date.now() < suppressNavClickUntil) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const removePage = event.target.closest("[data-delete-page]");
  if (removePage) void deletePage(removePage.dataset.deletePage);
});

let pendingNavDrag = null;
let activeNavDrag = null;
let suppressNavClickUntil = 0;

async function saveNavigation(oldNavigation) {
  try {
    navigation = await apiRequest("/navigation", {
      method: "PUT",
      body: { navigation },
    });
    siteData.navigation = navigation;
    buildNav();
  } catch (error) {
    navigation = oldNavigation;
    siteData.navigation = navigation;
    buildNav();
    setSidebarStatus(error.message);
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
  if (!currentUser || event.button !== 0 || event.target.closest("button")) return;
  const sectionHandle = event.target.closest("[data-nav-section-handle]");
  const navItem = event.target.closest("[data-nav-item]");
  const type = sectionHandle ? "section" : navItem ? "page" : null;
  if (!type) return;

  pendingNavDrag = {
    type,
    sectionId: type === "section" ? sectionHandle.dataset.navSectionHandle : navItem.dataset.section,
    page: type === "page" ? navItem.dataset.navItem : null,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    timer: setTimeout(() => {
      if (!pendingNavDrag) return;
      activeNavDrag = { ...pendingNavDrag };
      nav.classList.add("dragging-nav");
      const source = type === "section"
        ? nav.querySelector(`[data-nav-section="${CSS.escape(activeNavDrag.sectionId)}"]`)
        : nav.querySelector(`[data-nav-item="${CSS.escape(activeNavDrag.page)}"]`);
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
    : hovered?.closest("[data-nav-item], [data-nav-section]");
  if (!target) return;
  const targetId = activeNavDrag.type === "section"
    ? target.dataset.navSection
    : target.dataset.navItem || target.dataset.navSection;
  const sourceId = activeNavDrag.type === "section" ? activeNavDrag.sectionId : activeNavDrag.page;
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
    const targetItemElement = targetElement?.closest("[data-nav-item]");
    const targetSectionElement = targetItemElement?.closest("[data-nav-section]") ||
      targetElement?.closest("[data-nav-section]");
    const sourceSection = navigation.find((section) => section.id === drag.sectionId);
    const targetSection = navigation.find((section) =>
      section.id === (targetItemElement?.dataset.section || targetSectionElement?.dataset.navSection)
    );
    const sourceIndex = sourceSection?.items.findIndex((item) => item.page === drag.page) ?? -1;
    const targetPage = targetItemElement?.dataset.navItem;
    if (sourceSection && targetSection && sourceIndex >= 0 && targetPage !== drag.page) {
      const [moved] = sourceSection.items.splice(sourceIndex, 1);
      let insertAt = targetSection.items.length;
      if (targetPage) {
        const targetIndex = targetSection.items.findIndex((item) => item.page === targetPage);
        const rect = targetItemElement.getBoundingClientRect();
        insertAt = targetIndex + (event.clientY > rect.top + rect.height / 2 ? 1 : 0);
      }
      targetSection.items.splice(insertAt, 0, moved);
      changed = true;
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
    if (currentProfile?.theme) applyTheme(currentProfile.theme);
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
window.addEventListener("hashchange", renderPage);
renderPage();
void initializeSharedData();
