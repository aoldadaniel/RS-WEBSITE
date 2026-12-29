CREATE TABLE user_usage_daily (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  usage_date TEXT NOT NULL,
  tool_id TEXT NOT NULL,
  opens INTEGER NOT NULL DEFAULT 0 CHECK (opens >= 0),
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  PRIMARY KEY (user_id, usage_date, tool_id)
);

CREATE INDEX user_usage_daily_date_idx ON user_usage_daily(user_id, usage_date);

CREATE TABLE user_home_tools (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  page_id TEXT NOT NULL REFERENCES site_pages(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  PRIMARY KEY (user_id, page_id),
  UNIQUE (user_id, position)
);
