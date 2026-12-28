-- Added on 29 December 2026: accounts. links.owner is the account that holds a link, or empty for one kept in a browser.
ALTER TABLE links ADD COLUMN owner TEXT NOT NULL DEFAULT '';
CREATE INDEX links_owner ON links (owner, created);
CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created INTEGER NOT NULL) WITHOUT ROWID;
CREATE TABLE codes (email TEXT PRIMARY KEY, hash TEXT NOT NULL, tries INTEGER NOT NULL, sent INTEGER NOT NULL, expires INTEGER NOT NULL) WITHOUT ROWID;
CREATE TABLE sessions (id TEXT PRIMARY KEY, user TEXT NOT NULL, device TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX sessions_user ON sessions (user);
