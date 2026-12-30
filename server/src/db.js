/* The server's data: one file (orlis.db) beside it, in SQLite - built into
   Node, so there's nothing to install. Kept to plain SQL so it can move to a
   cloud PostgreSQL later.

   Changes to the layout are numbered steps below; a new file runs them all,
   an older one runs only the ones it hasn't had yet. Never edit a step once
   it's been released - add a new one. */
import { DatabaseSync } from 'node:sqlite';

export const STEPS = [
  /* 1: accounts (a parent's), the kids' profiles under them, signed-in
     devices, and invite codes. */
  `
  CREATE TABLE accounts (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('owner', 'creator', 'player')),
    created_at    TEXT NOT NULL
  );
  CREATE TABLE profiles (
    id         TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    avatar     TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX profiles_account ON profiles(account_id);
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    device     TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_seen  TEXT NOT NULL
  );
  CREATE TABLE invites (
    code       TEXT PRIMARY KEY,
    role       TEXT NOT NULL CHECK (role IN ('creator', 'player')),
    created_by TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    used_by    TEXT REFERENCES accounts(id) ON DELETE SET NULL,
    used_at    TEXT
  );
  `,
  /* 2: households - a family: its grown-ups' accounts, and the kids'
     profiles under them, which the whole family shares. An invite is to
     join a family (household_id), or to start a new one (none). Each
     account there already becomes a family of its own. */
  `
  CREATE TABLE households (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  ALTER TABLE accounts ADD COLUMN household_id TEXT REFERENCES households(id);
  ALTER TABLE invites ADD COLUMN household_id TEXT REFERENCES households(id) ON DELETE CASCADE;
  INSERT INTO households (id, name, created_at)
    SELECT 'h-' || a.id,
           COALESCE((SELECT p.name FROM profiles p WHERE p.account_id = a.id ORDER BY p.created_at, p.rowid LIMIT 1), 'A') || '''s family',
           a.created_at
    FROM accounts a;
  UPDATE accounts SET household_id = 'h-' || id;
  CREATE INDEX accounts_household ON accounts(household_id);
  `,
  /* 3: games a creator has sent in, waiting for the owner's OK (the file
     itself is in "submissions" in the data folder) */
  `
  CREATE TABLE submissions (
    id         TEXT PRIMARY KEY,
    game_id    TEXT NOT NULL,
    name       TEXT NOT NULL,
    version    TEXT NOT NULL,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    bytes      INTEGER NOT NULL,
    sha256     TEXT NOT NULL,
    status     TEXT NOT NULL CHECK (status IN ('waiting', 'approved', 'declined', 'withdrawn')),
    note       TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    decided_at TEXT
  );
  CREATE INDEX submissions_account ON submissions(account_id);
  `,
  /* 4: when the owner played a game waiting for their OK (it can't be
     approved before). */
  `
  ALTER TABLE submissions ADD COLUMN tried_at TEXT;
  `,
  /* 5: what happened to the family's games, kept for good (history.js) */
  `
  CREATE TABLE history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    who TEXT NOT NULL,
    what TEXT NOT NULL,
    game_id TEXT,
    name TEXT,
    version TEXT,
    note TEXT
  );
  `,
  /* 6: each profile's avatar - its look, from the avatar maker (looks.js) */
  `
  ALTER TABLE profiles ADD COLUMN look TEXT;
  `,
  /* 7: games asked for (Request a game - requests.js), and the jobs the
     owner's laptop picks up to make them: a queue of its own, so whatever
     makes the games can be somewhere else from the server (in the cloud,
     the server; on the laptop, Claude Code) */
  `
  CREATE TABLE requests (
    id           TEXT PRIMARY KEY,
    account_id   TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    kind         TEXT NOT NULL CHECK (kind IN ('new', 'change')),
    game_id      TEXT,
    recipe       TEXT NOT NULL,
    sentence     TEXT NOT NULL,
    words        TEXT NOT NULL DEFAULT '',
    prompt       TEXT,
    status       TEXT NOT NULL CHECK (status IN ('waiting', 'making', 'made', 'declined', 'withdrawn')),
    note         TEXT NOT NULL DEFAULT '',
    problem      TEXT,
    submission_id TEXT,
    created_at   TEXT NOT NULL,
    decided_at   TEXT
  );
  CREATE INDEX requests_account ON requests(account_id);
  CREATE TABLE jobs (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL,
    request_id  TEXT REFERENCES requests(id) ON DELETE CASCADE,
    status      TEXT NOT NULL CHECK (status IN ('queued', 'taken', 'done', 'failed')),
    taken_at    TEXT,
    finished_at TEXT,
    error       TEXT,
    created_at  TEXT NOT NULL
  );
  CREATE INDEX jobs_status ON jobs(status, created_at);
  `,
  /* 8: the Dev Kit - building games yourself, with Claude Code. Off unless
     the owner switches it on for someone (the owner always has it). */
  `
  ALTER TABLE accounts ADD COLUMN devkit INTEGER NOT NULL DEFAULT 0;
  `,
  /* 9: making is private; reaching everyone is earned. A game in the Store
     with a row here is for that one family; with none, for everyone (the
     owner's games, starter games, and anything shared). And each grown-up's
     game slots - how many made-for-them games they can keep. */
  `
  CREATE TABLE reach (
    game_id      TEXT PRIMARY KEY,
    household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE
  );
  ALTER TABLE accounts ADD COLUMN slots INTEGER NOT NULL DEFAULT 3;
  `,
  /* 10: joining with the owner's OK - an account that's asked to join waits
     (pending) until the owner lets them in */
  `
  ALTER TABLE accounts ADD COLUMN pending INTEGER NOT NULL DEFAULT 0;
  `,
  /* 11: the closed beta - emails that asked to join, and what the owner said
     (approved ones get the download link, and are straight in on signing up) */
  `
  CREATE TABLE beta (
    email      TEXT PRIMARY KEY,
    status     TEXT NOT NULL CHECK (status IN ('requested', 'approved', 'declined', 'joined')),
    created_at TEXT NOT NULL,
    decided_at TEXT,
    sent_at    TEXT
  );
  `,
  /* 12: this week - the rounds each family plays (for the weekly family
     challenges), the trophies won, and the Discover games the owner features */
  `
  CREATE TABLE plays (
    household_id TEXT NOT NULL,
    account_id   TEXT NOT NULL,
    game_id      TEXT NOT NULL,
    value        INTEGER NOT NULL DEFAULT 0,
    secs         INTEGER NOT NULL DEFAULT 0,
    players      INTEGER NOT NULL DEFAULT 1,
    at           TEXT NOT NULL
  );
  CREATE INDEX plays_week ON plays (household_id, at);
  CREATE TABLE trophies (
    household_id TEXT NOT NULL,
    week         TEXT NOT NULL,
    challenge_id TEXT NOT NULL,
    at           TEXT NOT NULL,
    PRIMARY KEY (household_id, week, challenge_id)
  );
  CREATE TABLE featured (
    game_id   TEXT PRIMARY KEY,
    pinned_at TEXT NOT NULL
  );
  `,
  /* 13: the family's own games, made in Create from pictures (a description in the Orlis.play vocabulary, and the picks that made it) */
  `
  CREATE TABLE creations (
    id           TEXT PRIMARY KEY,
    household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    maker_id     TEXT NOT NULL,
    name         TEXT NOT NULL,
    picks        TEXT NOT NULL,
    description  TEXT NOT NULL,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
  );
  CREATE INDEX creations_household ON creations(household_id, created_at);
  `,
  /* 14: indexes for the management page's lists, which page, search and sort
     on the server (admin.js) over thousands of families and a long history.
     (plays by family and time - plays_week - and accounts by family -
     accounts_household - are already there.) */
  `
  CREATE INDEX plays_game_at ON plays (game_id, at);
  CREATE INDEX plays_at ON plays (at, game_id, household_id, secs);
  CREATE INDEX households_created ON households (created_at);
  CREATE INDEX accounts_pending ON accounts (created_at) WHERE pending = 1;
  CREATE INDEX history_what ON history (what, id);
  CREATE INDEX submissions_status ON submissions (status, created_at);
  `,
  /* 15: Featured is three numbered slots the owner fills (decision 0058), not on/off pins. The pins become slots in pin order
     (a fourth pin or later gets no slot). A fresh server starts with none. */
  `
  CREATE TABLE featured_slots (
    slot    INTEGER PRIMARY KEY CHECK (slot BETWEEN 1 AND 3),
    game_id TEXT NOT NULL UNIQUE,
    set_at  TEXT NOT NULL
  );
  INSERT INTO featured_slots (slot, game_id, set_at)
    SELECT n, game_id, pinned_at FROM (SELECT ROW_NUMBER() OVER (ORDER BY pinned_at, rowid) AS n, game_id, pinned_at FROM featured) WHERE n <= 3;
  /* the owner's starting picks (2026-11-24): a server already in use (it has accounts) with no pins to carry over gets Sky Painter,
     Keep It Up and Stack It High, so its owner sees them as soon as it updates. A brand-new server starts with none. */
  INSERT INTO featured_slots (slot, game_id, set_at)
    SELECT n, g, strftime('%Y-%m-%dT%H:%M:%fZ', 'now') FROM (SELECT 1 AS n, 'sky-painter' AS g UNION ALL SELECT 2, 'keep-it-up' UNION ALL SELECT 3, 'stack-it-high')
    WHERE EXISTS (SELECT 1 FROM accounts) AND NOT EXISTS (SELECT 1 FROM featured);
  DROP TABLE featured;
  `,
  /* 16: the owner's picks in the 2D asset library (decision 0076, assets.js): Keep or Not now for an asset of the catalogue, and a short note.
     Not reviewed is simply no row (or a row with no status). */
  `
  CREATE TABLE IF NOT EXISTS asset_picks (
    asset_id   TEXT PRIMARY KEY,
    status     TEXT CHECK (status IN ('keep', 'not-now')),
    note       TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    updated_by TEXT
  );
  `,
  /* 17: one asset per shape (decision 0077): a pick on an old per-colour asset id moves to the shape's new id. If several old ids map to one
     shape the most recent pick is kept and the notes are joined with " / ". Safe to run again: an old id no longer exists after it, and a
     pick already on a new id is treated as one more of the group (so it takes part in the "most recent" choice and the notes). */
  `
  CREATE TEMP TABLE asset_pick_map (old_id TEXT PRIMARY KEY, new_id TEXT NOT NULL);
  INSERT INTO asset_pick_map (old_id, new_id) VALUES
    ('crew-blue', 'crew'), ('crew-green', 'crew'), ('crew-yellow', 'crew'), ('crew-pink', 'crew'), ('cubo', 'crew'),
    ('pop-balloon-cherry', 'balloon'), ('pop-balloon-tangerine', 'balloon'), ('pop-balloon-sunflower', 'balloon'), ('pop-balloon-mint', 'balloon'),
    ('pop-balloon-lagoon', 'balloon'), ('pop-balloon-skyblue', 'balloon'), ('pop-balloon-grape', 'balloon'), ('pop-balloon-bubblegum', 'balloon'),
    ('orb-blue', 'hand-orb'), ('orb-yellow', 'hand-orb');
  CREATE TEMP TABLE asset_pick_merge AS
    SELECT m.new_id AS asset_id,
           (SELECT p2.status FROM asset_picks p2 WHERE p2.asset_id IN (SELECT old_id FROM asset_pick_map WHERE new_id = m.new_id UNION SELECT m.new_id) AND p2.status IS NOT NULL ORDER BY p2.updated_at DESC, p2.asset_id LIMIT 1) AS status,
           (SELECT group_concat(note, ' / ') FROM (SELECT p3.note FROM asset_picks p3 WHERE p3.asset_id IN (SELECT old_id FROM asset_pick_map WHERE new_id = m.new_id UNION SELECT m.new_id) AND p3.note <> '' ORDER BY p3.updated_at DESC, p3.asset_id)) AS note,
           MAX(p.updated_at) AS updated_at,
           (SELECT p4.updated_by FROM asset_picks p4 WHERE p4.asset_id IN (SELECT old_id FROM asset_pick_map WHERE new_id = m.new_id UNION SELECT m.new_id) ORDER BY p4.updated_at DESC, p4.asset_id LIMIT 1) AS updated_by
    FROM asset_pick_map m JOIN asset_picks p ON p.asset_id = m.old_id
    GROUP BY m.new_id;
  DELETE FROM asset_picks WHERE asset_id IN (SELECT old_id FROM asset_pick_map);
  INSERT OR REPLACE INTO asset_picks (asset_id, status, note, updated_at, updated_by)
    SELECT asset_id, status, COALESCE(note, ''), updated_at, updated_by FROM asset_pick_merge WHERE status IS NOT NULL OR COALESCE(note, '') <> '';
  DROP TABLE asset_pick_merge;
  DROP TABLE asset_pick_map;
  `,
  /* 18: "Can make games" (decision 0099): a grown-up can switch the picture maker off for a child's profile. On (1) for everyone to begin with. */
  `
  ALTER TABLE profiles ADD COLUMN can_make INTEGER NOT NULL DEFAULT 1;
  `,
  /* 19: weekly gifts replace weekly challenges (decisions 0106, 0107). The trophies the challenges won are not used any more, so the table goes (the plays stay: the
     management page's numbers read them). A family's wardrobe is the accessories it has unlocked, shared by every child (item_id is an id in gifts.js ITEMS; week is the
     Monday the gift was given, which is how a week's gifts stay the same after one is opened); each child's worn items (hat, face, neck, back) are stored on their profile. */
  `
  DROP TABLE IF EXISTS trophies;
  CREATE TABLE wardrobe (
    household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    item_id      TEXT NOT NULL,
    week         TEXT NOT NULL,
    game_id      TEXT,
    at           TEXT NOT NULL,
    PRIMARY KEY (household_id, item_id)
  );
  ALTER TABLE profiles ADD COLUMN wear TEXT;
  `,
  /* 20: each child picks Cubo's colour from five (decision 0108: blue, green, yellow, pink, purple). The colour is the profile's existing look.colour, so there is no new column; a colour saved
     before that is no longer one of the five (orange, teal, red) becomes the nearest of them, as the app does (toolbox/look.js nearestFav): orange and red pink, teal green. */
  `
  UPDATE profiles SET look = json_set(look, '$.colour', CASE json_extract(look, '$.colour') WHEN 'orange' THEN 'pink' WHEN 'red' THEN 'pink' WHEN 'teal' THEN 'green' END)
    WHERE look IS NOT NULL AND json_valid(look) AND json_extract(look, '$.colour') IN ('orange', 'red', 'teal');
  `,
  /* 21: the asset review page takes over the Art picker (the owner, 2026-12-11): the version of an art slot the owner picked there, by its file's
     name ('autumn-tree~2'), or 'code' for today's code art; no row = the slot's own file, as now. (Its own table, beside asset_picks.) */
  `
  CREATE TABLE IF NOT EXISTS asset_versions (
    asset_id   TEXT PRIMARY KEY,
    version    TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT
  );
  `,
  /* 22: hearts (the owner, 2026-12-16: "the ability to 'favorite' a game"): the games each family hearted on its TV (app toolbox/hearts.js), for the management page's Games
     list. The family only, never who pressed it: no child, no profile. A family's hearts go with it. */
  `
  CREATE TABLE IF NOT EXISTS hearts (
    household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    game_id      TEXT NOT NULL,
    at           TEXT NOT NULL,
    PRIMARY KEY (household_id, game_id)
  );
  CREATE INDEX IF NOT EXISTS hearts_game ON hearts (game_id);
  `,
  /* 23: a light server (2026-12-16): each round was a row in plays for good, so the file (and each of the week of backups) grew by every
     round, and the management page's all-time numbers read every row. Now each family's running totals per game are kept here, by a
     trigger on plays (so every way a round is added counts), and plays itself keeps only the last PLAYS_KEEP_DAYS (prunePlays) for the
     page's week and fortnight numbers. Counts only, as before: no child, no profile. The per-game index on plays is no longer read. */
  `
  CREATE TABLE IF NOT EXISTS play_totals (
    household_id TEXT NOT NULL,
    game_id      TEXT NOT NULL,
    n            INTEGER NOT NULL,
    secs         INTEGER NOT NULL,
    last         TEXT NOT NULL,
    PRIMARY KEY (household_id, game_id)
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS play_totals_game ON play_totals (game_id);
  INSERT INTO play_totals (household_id, game_id, n, secs, last)
    SELECT household_id, game_id, COUNT(*), SUM(secs), MAX(at) FROM plays WHERE true GROUP BY household_id, game_id
    ON CONFLICT (household_id, game_id) DO NOTHING;
  CREATE TRIGGER IF NOT EXISTS plays_count AFTER INSERT ON plays BEGIN
    INSERT INTO play_totals (household_id, game_id, n, secs, last) VALUES (NEW.household_id, NEW.game_id, 1, NEW.secs, NEW.at)
      ON CONFLICT (household_id, game_id) DO UPDATE SET n = n + 1, secs = secs + excluded.secs, last = MAX(last, excluded.last);
  END;
  DROP INDEX IF EXISTS plays_game_at;
  `,
  /* 24: rounds left before their end (the owner's family sessions, 2026-12-19): which game, after how long, for the Games page's "Left early 7d".
     Kept like plays (prunePlays), counts only: no child, no profile. */
  `
  CREATE TABLE IF NOT EXISTS quits (
    game_id      TEXT NOT NULL,
    household_id TEXT NOT NULL,
    secs         INTEGER NOT NULL,
    at           TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS quits_at ON quits (at, game_id);
  `,
  /* 25: Cubo's levels (decision 0243) - play_secs: how long the family has really played, in seconds, which is what opens more of Create (a family
     from before starts with the rounds already counted); create_open: a grown-up has opened all of it */
  `
  ALTER TABLE households ADD COLUMN play_secs INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE households ADD COLUMN create_open INTEGER NOT NULL DEFAULT 0;
  UPDATE households SET play_secs = (SELECT COALESCE(SUM(secs), 0) FROM play_totals WHERE household_id = households.id);
  `,
  /* 26: made games on Discover (decision 0249, sharing.js) - made: a made game's whole description, frozen as it was sent (null for a creator's file);
     share_games: a grown-up's yes to sharing the family's made games (null: not asked yet); share_blocked: the owner stopped them */
  `
  ALTER TABLE submissions ADD COLUMN made TEXT;
  ALTER TABLE households ADD COLUMN share_games INTEGER;
  ALTER TABLE households ADD COLUMN share_blocked INTEGER NOT NULL DEFAULT 0;
  `
];

/* How long each round stays in plays (step 23): the management page reads at most 30 days of them (a family not seen in 30 days is
   inactive; the charts are 14 days); the rest is in play_totals. */
export const PLAYS_KEEP_DAYS = 60;
/* Rounds older than that go, a slice at a time so nothing waits long on the file. Returns how many went. After a big tidy (the first one,
   on a server that kept every round), the file is rewritten to its new size; otherwise the space is simply reused by new rounds. */
export const SHRINK_AFTER = 100000;
export function prunePlays(db, now = new Date()){
  const before = new Date(now.getTime() - PLAYS_KEEP_DAYS * 86400000).toISOString();
  const cut = db.prepare('DELETE FROM plays WHERE rowid IN (SELECT rowid FROM plays INDEXED BY plays_at WHERE at < ? LIMIT 20000)');
  let gone = 0;
  for (;;){ const n = Number(cut.run(before).changes); gone += n; if (n < 20000) break; }
  db.prepare('DELETE FROM quits WHERE at < ?').run(before);
  if (gone >= SHRINK_AFTER) db.exec('VACUUM; PRAGMA wal_checkpoint(TRUNCATE);');
  return gone;
}

export function openDb(file){
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');
  const row = db.prepare('SELECT version FROM schema_version').get();
  let v = row ? row.version : 0;
  if (!row) db.prepare('INSERT INTO schema_version (version) VALUES (0)').run();
  while (v < STEPS.length){
    db.exec('BEGIN');
    try {
      db.exec(STEPS[v]);
      v++;
      db.prepare('UPDATE schema_version SET version = ?').run(v);
      db.exec('COMMIT');
    } catch (e){ db.exec('ROLLBACK'); throw e; }
  }
  return db;
}

export const SCHEMA = STEPS.length;
export const now = () => new Date().toISOString();
