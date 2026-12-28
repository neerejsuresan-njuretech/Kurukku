-- state: 0 working, 1 paused by Njure Group, 2 paused because the site is listed as harmful, 3 deleted (the name is never given out again)
CREATE TABLE links (code TEXT PRIMARY KEY, url TEXT NOT NULL, keyhash TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL DEFAULT 0, state INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, checked INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
-- One row for each mix of link, day, country, device and site, so a click writes a single row.
CREATE TABLE hits (code TEXT NOT NULL, day TEXT NOT NULL, country TEXT NOT NULL, device TEXT NOT NULL, site TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (code, day, country, device, site)) WITHOUT ROWID;
CREATE TABLE reports (code TEXT NOT NULL, who TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, who)) WITHOUT ROWID;
-- Limits. The salt is random, changes every day and is wiped, so the scrambled network addresses cannot be read back.
CREATE TABLE used (who TEXT NOT NULL, hour INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (who, hour)) WITHOUT ROWID;
CREATE TABLE salt (day INTEGER PRIMARY KEY, v TEXT NOT NULL);
