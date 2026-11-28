import { loadEnvConfig } from "@next/env";
import { createDb } from "../lib/db/client";
import { shop } from "../lib/db/schema";
import { builtInShops } from "../lib/shops/built-in";

loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const { db, pool } = createDb(url);

async function seed() {
  for (const item of builtInShops) {
    await db
      .insert(shop)
      .values(item)
      .onConflictDoUpdate({
        target: shop.id,
        set: { name: item.name, address: item.address, place: item.place },
      });
  }
  await pool.end();
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
