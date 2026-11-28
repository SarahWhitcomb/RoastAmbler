import { readFileSync } from "node:fs";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "./lib/db/client";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const separator = trimmed.indexOf("=");
  if (separator === -1) continue;
  const key = trimmed.slice(0, separator);
  if (!process.env[key]) process.env[key] = trimmed.slice(separator + 1);
}

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required");

const connection = createDb(url);
await migrate(connection.db, { migrationsFolder: "./drizzle" });
await connection.pool.end();
