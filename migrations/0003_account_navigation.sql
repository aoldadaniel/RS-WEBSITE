CREATE TABLE user_navigation (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  navigation_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
