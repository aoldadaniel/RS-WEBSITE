CREATE TABLE user_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_data_url TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL DEFAULT 'tokyo-night',
  settings_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE site_pages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_system INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE site_shelves (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES site_pages(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE INDEX site_shelves_page_position_idx ON site_shelves(page_id, position);

CREATE TABLE catalog_cards (
  id TEXT PRIMARY KEY,
  shelf_id TEXT NOT NULL REFERENCES site_shelves(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  target_url TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE INDEX catalog_cards_shelf_position_idx ON catalog_cards(shelf_id, position);

CREATE TABLE global_tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE catalog_card_tags (
  card_id TEXT NOT NULL REFERENCES catalog_cards(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES global_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (card_id, tag_id)
);

INSERT INTO global_tags (id, name, normalized_name, created_at) VALUES
  ('seed-tag-entertainment', 'Entertainment', 'entertainment', datetime('now')),
  ('seed-tag-news', 'News', 'news', datetime('now')),
  ('seed-tag-music', 'Music', 'music', datetime('now')),
  ('seed-tag-gaming', 'Gaming', 'gaming', datetime('now')),
  ('seed-tag-comedy', 'Comedy', 'comedy', datetime('now')),
  ('seed-tag-education', 'Education', 'education', datetime('now')),
  ('seed-tag-sports', 'Sports', 'sports', datetime('now')),
  ('seed-tag-tech', 'Tech', 'tech', datetime('now')),
  ('seed-tag-food', 'Food', 'food', datetime('now')),
  ('seed-tag-travel', 'Travel', 'travel', datetime('now'));

INSERT INTO site_pages (id, title, description, is_system, position, created_at) VALUES
  ('watching', 'Watching', 'Pick up where you left off.', 1, 0, datetime('now')),
  ('profile', 'Profile', 'Your account, preferences, and activity.', 1, 1, datetime('now')),
  ('bookmarks', 'Bookmarks', 'Titles you saved for later.', 1, 2, datetime('now')),
  ('settings', 'Settings', 'Adjust how the app works for you.', 1, 3, datetime('now')),
  ('new-releases', 'New Releases', 'The latest titles added to the library.', 1, 4, datetime('now')),
  ('collections', 'Collections', 'Curated groups of titles.', 1, 5, datetime('now')),
  ('movies', 'Movies', 'All films in the library.', 1, 6, datetime('now')),
  ('series', 'Series', 'Scripted series in the library.', 1, 7, datetime('now')),
  ('tv-shows', 'TV Shows', 'Talk shows, reality, and variety programs.', 1, 8, datetime('now')),
  ('stand-ups', 'Stand-ups', 'Stand-up comedy specials.', 1, 9, datetime('now')),
  ('documentaries', 'Documentaries', 'Feature-length documentary films.', 1, 10, datetime('now')),
  ('youtube', 'YouTube', 'Videos from your YouTube library.', 1, 11, datetime('now')),
  ('shorts', 'Shorts', 'Your shared collection of Shorts channels.', 1, 12, datetime('now')),
  ('history', 'History', 'Recently watched titles.', 1, 13, datetime('now')),
  ('my-subtitles', 'My Subtitles', 'Subtitle files you uploaded or downloaded.', 1, 14, datetime('now')),
  ('instructions', 'Instructions', 'How to use the platform.', 1, 15, datetime('now')),
  ('knowledge-base', 'Knowledge Base', 'Articles and learning materials.', 1, 16, datetime('now'));

INSERT INTO site_shelves (id, page_id, title, position, created_at) VALUES
  ('home-continue', 'watching', 'Continue watching', 0, datetime('now')),
  ('home-recommended', 'watching', 'Recommended', 1, datetime('now')),
  ('home-recent', 'watching', 'Recently added', 2, datetime('now')),
  ('home-watchlist', 'watching', 'Watchlist', 3, datetime('now')),
  ('home-favorites', 'watching', 'Favorites', 4, datetime('now')),
  ('home-popular', 'watching', 'Popular this week', 5, datetime('now')),
  ('bookmarks-saved', 'bookmarks', 'Saved for later', 0, datetime('now')),
  ('releases-current', 'new-releases', 'Recent releases', 0, datetime('now')),
  ('collections-main', 'collections', 'My collections', 0, datetime('now')),
  ('movies-main', 'movies', 'All movies', 0, datetime('now')),
  ('series-main', 'series', 'All series', 0, datetime('now')),
  ('tv-shows-main', 'tv-shows', 'All TV shows', 0, datetime('now')),
  ('stand-ups-main', 'stand-ups', 'All specials', 0, datetime('now')),
  ('documentaries-main', 'documentaries', 'All documentaries', 0, datetime('now')),
  ('youtube-main', 'youtube', 'Saved videos', 0, datetime('now')),
  ('shorts-main', 'shorts', 'Shorts channels and cards', 0, datetime('now')),
  ('history-main', 'history', 'Recently watched', 0, datetime('now')),
  ('subtitles-main', 'my-subtitles', 'My subtitle files', 0, datetime('now')),
  ('instructions-main', 'instructions', 'Guides', 0, datetime('now')),
  ('knowledge-base-main', 'knowledge-base', 'Articles', 0, datetime('now'));
