CREATE TABLE IF NOT EXISTS financial_entries(id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('income','expense')),category TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',amount INTEGER NOT NULL CHECK(amount>0),occurred_at INTEGER NOT NULL,created_at INTEGER NOT NULL,deleted_at INTEGER);
CREATE INDEX IF NOT EXISTS financial_entries_date ON financial_entries(occurred_at);
