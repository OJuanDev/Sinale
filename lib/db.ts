import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { schema } from "./schema";

let connection: DatabaseSync | undefined;
export function db() {
  if (connection) return connection;
  const path = resolve(process.env.SINALE_DB_PATH || "data/sinale.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;");
  database.exec(schema);
  connection = database;
  return database;
}

export function transaction<T>(operation: () => T): T {
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
