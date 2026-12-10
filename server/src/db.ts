import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncT } from 'node:sqlite';

// Loaded via require so bundlers keep the `node:` prefix of this builtin.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');

let db: DatabaseSyncT | null = null;

/** Node's built-in SQLite in /tmp (writable on Vercel). Each visitor workspace (one agent's book of business) is seeded on first use. */
export function getDb(): DatabaseSyncT {
  if (db) return db;
  db = new DatabaseSync(process.env.SQLITE_FILE || '/tmp/coverly.db');
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS agents (ws TEXT PRIMARY KEY, name TEXT NOT NULL, agency TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, npn TEXT NOT NULL, color TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS clients (id INTEGER PRIMARY KEY AUTOINCREMENT, ws TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      zip TEXT NOT NULL, members TEXT NOT NULL, income REAL NOT NULL, life_amount REAL NOT NULL, lines TEXT NOT NULL, stage TEXT NOT NULL,
      source TEXT NOT NULL, notes TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS clients_ws ON clients(ws);
    CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL, title TEXT NOT NULL, due TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS quotes (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, ws TEXT NOT NULL, client_id INTEGER NOT NULL,
      message TEXT NOT NULL, plans TEXT NOT NULL, subsidy TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, viewed_at TEXT,
      chosen TEXT, signature TEXT, signed_at TEXT);
  `);
  return db;
}
