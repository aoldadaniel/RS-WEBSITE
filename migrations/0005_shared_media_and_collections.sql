ALTER TABLE catalog_cards
  ADD COLUMN media_type TEXT NOT NULL DEFAULT 'general'
  CHECK (media_type IN ('general', 'channel', 'video', 'movie', 'series'));

ALTER TABLE catalog_cards
  ADD COLUMN metadata_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE global_tags
  ADD COLUMN color TEXT NOT NULL DEFAULT '#7aa2f7';

UPDATE global_tags
SET color = CASE normalized_name
  WHEN 'entertainment' THEN '#7aa2f7'
  WHEN 'news' THEN '#f7768e'
  WHEN 'music' THEN '#bb9af7'
  WHEN 'gaming' THEN '#9ece6a'
  WHEN 'comedy' THEN '#e0af68'
  WHEN 'education' THEN '#2ac3de'
  WHEN 'sports' THEN '#ff9e64'
  WHEN 'tech' THEN '#7dcfff'
  WHEN 'food' THEN '#f7768e'
  WHEN 'travel' THEN '#73daca'
  ELSE '#7aa2f7'
END;

CREATE TABLE catalog_card_placements (
  card_id TEXT NOT NULL REFERENCES catalog_cards(id) ON DELETE CASCADE,
  shelf_id TEXT NOT NULL REFERENCES site_shelves(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (card_id, shelf_id)
);

CREATE INDEX catalog_card_placements_shelf_position_idx
  ON catalog_card_placements(shelf_id, position, card_id);

INSERT INTO catalog_card_placements (card_id, shelf_id, position, created_by, created_at)
SELECT id, shelf_id, position, created_by, created_at
FROM catalog_cards;

INSERT OR IGNORE INTO catalog_cards
  (id, shelf_id, title, description, image_url, target_url, position,
   created_by, created_at, media_type, metadata_json)
SELECT id, 'shorts-main', name, description, logo, url,
       ROW_NUMBER() OVER (ORDER BY created_at, id) - 1,
       created_by, created_at, 'channel',
       json_object('subscribers', subscribers, 'level', level)
FROM shorts_channels;

INSERT OR IGNORE INTO catalog_card_placements
  (card_id, shelf_id, position, created_by, created_at)
SELECT cards.id, 'shorts-main', cards.position, cards.created_by, cards.created_at
FROM catalog_cards AS cards
JOIN shorts_channels AS channels ON channels.id = cards.id;

INSERT OR IGNORE INTO catalog_card_tags (card_id, tag_id)
SELECT channels.id, tags.id
FROM shorts_channels AS channels,
     json_each(channels.tags_json) AS channel_tag
JOIN global_tags AS tags
  ON tags.normalized_name = lower(channel_tag.value);

CREATE UNIQUE INDEX catalog_cards_channel_url_idx
  ON catalog_cards(target_url)
  WHERE media_type = 'channel' AND target_url != '';

CREATE TABLE collection_bars (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  tag TEXT NOT NULL DEFAULT '',
  start_level INTEGER NOT NULL CHECK (start_level BETWEEN 0 AND 5),
  end_level INTEGER NOT NULL CHECK (end_level BETWEEN 0 AND 5),
  row_index INTEGER NOT NULL CHECK (row_index BETWEEN 0 AND 11),
  color TEXT NOT NULL DEFAULT '#7aa2f7',
  target_page_id TEXT REFERENCES site_pages(id) ON DELETE SET NULL,
  position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  CHECK (end_level >= start_level)
);

CREATE INDEX collection_bars_position_idx
  ON collection_bars(position, row_index, start_level);

INSERT INTO collection_bars
  (id, title, subtitle, tag, start_level, end_level, row_index,
   color, target_page_id, position, created_at)
VALUES
  ('cefr-podcasts', 'Podcasts 🎧', '(listening)', '', 1, 3, 0, '#81a0da', 'youtube', 0, datetime('now')),
  ('cefr-fairy-tales', 'Fairy Tales 📖', '(reading)', 'cultural code', 0, 3, 1, '#7ecdbb', 'series', 1, datetime('now')),
  ('cefr-close-master', 'Close Master Ⓜ', '(vocabulary)', '', 0, 3, 2, '#78c7e4', 'collections', 2, datetime('now')),
  ('cefr-duolingo', 'Duolingo 🦉', '(vocabulary)', 'Stories', 0, 2, 3, '#add97d', 'collections', 3, datetime('now')),
  ('cefr-word-lists', 'Word Lists 📝', '(vocabulary)', '', 0, 2, 4, '#e7d7b5', 'collections', 4, datetime('now')),
  ('cefr-youtube', 'YouTube 📼', '(listening)', 'cultural code', 2, 5, 5, '#f49686', 'youtube', 5, datetime('now')),
  ('cefr-soviet-cartoons', 'Soviet Cartoons 📺', '(listening)', 'cultural code', 2, 3, 6, '#c39b7e', 'series', 6, datetime('now')),
  ('cefr-kikoriki', 'Kikoriki 🐰', '(listening)', '', 2, 3, 7, '#e9cf68', 'series', 7, datetime('now')),
  ('cefr-babadum', 'Babadum 🍓', '(vocabulary)', '', 1, 2, 8, '#f17b7d', 'collections', 8, datetime('now')),
  ('cefr-winx', 'Winx 🧚', '(listening)', 'mornings', 2, 3, 9, '#ec87c2', 'series', 9, datetime('now')),
  ('cefr-stand-up', 'Stand-Up Concerts 🎤', '(listening)', '', 3, 5, 10, '#d51b3f', 'stand-ups', 10, datetime('now')),
  ('cefr-tv-series', 'TV Series 🎞', '(listening)', 'evening', 3, 5, 11, '#b29be8', 'series', 11, datetime('now'));
