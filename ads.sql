-- Added on 29 December 2026: ad-free clicks. An account's balance is bought minus used. pay has one row for each payment.
ALTER TABLE users ADD COLUMN bought INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN used INTEGER NOT NULL DEFAULT 0;
CREATE TABLE pay (payment TEXT PRIMARY KEY, user TEXT NOT NULL, clicks INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX pay_user ON pay (user);
