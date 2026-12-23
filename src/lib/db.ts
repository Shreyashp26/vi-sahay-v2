import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SEED_UNITS } from "./seed";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, city TEXT NOT NULL,
  lat REAL NOT NULL, lng REAL NOT NULL, volunteers INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  message TEXT NOT NULL,
  lat REAL NOT NULL, lng REAL NOT NULL,
  disaster_type TEXT NOT NULL,
  urgency INTEGER NOT NULL,
  people_affected INTEGER,
  needs TEXT NOT NULL,
  language TEXT NOT NULL,
  summary TEXT NOT NULL,
  safety_tips TEXT NOT NULL,
  triage_source TEXT NOT NULL,
  unit_id TEXT NOT NULL REFERENCES units(id),
  distance_km REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
);
CREATE INDEX IF NOT EXISTS idx_requests_unit ON requests(unit_id, status);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL REFERENCES requests(id),
  created_at TEXT NOT NULL,
  sender TEXT NOT NULL CHECK (sender IN ('citizen','volunteer','system')),
  body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id, id);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  unit_id TEXT NOT NULL REFERENCES units(id),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  donor TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  cause TEXT NOT NULL,
  note TEXT
);
`;

export function openDb(path: string): DatabaseSync {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  const count = db.prepare("SELECT COUNT(*) AS n FROM units").get() as { n: number };
  if (count.n === 0) {
    const ins = db.prepare("INSERT INTO units (id,name,kind,city,lat,lng,volunteers) VALUES (?,?,?,?,?,?,?)");
    for (const u of SEED_UNITS) ins.run(u.id, u.name, u.kind, u.city, u.lat, u.lng, u.volunteers);
  }
  return db;
}

const g = globalThis as unknown as { __visahayDb?: DatabaseSync };

/** One shared connection per server process. */
export function getDb(): DatabaseSync {
  if (!g.__visahayDb) g.__visahayDb = openDb(process.env.DATABASE_PATH ?? "data/visahay.db");
  return g.__visahayDb;
}
