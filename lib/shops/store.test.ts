import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createDb, type Database } from "@/lib/db/client";
import { shop, shopMark, user, visit } from "@/lib/db/schema";
import { builtInShops } from "@/lib/shops/built-in";
import { ShopError, createShopStore } from "@/lib/shops/store";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required");

const connection = createDb(url);
const database: Database = connection.db;
const store = createShopStore(database);

async function reset() {
  await database.delete(visit);
  await database.delete(shopMark);
  await database.delete(shop);
  await database.delete(user);
  await database.insert(shop).values(builtInShops.map((item) => ({ ...item })));
  await database.insert(user).values([
    {
      id: "user-a",
      name: "A",
      email: "a@example.com",
      emailVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "user-b",
      name: "B",
      email: "b@example.com",
      emailVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);
}

beforeEach(reset);
afterAll(async () => {
  await connection.pool.end();
});

describe("shop list", () => {
  it("shows only built-in shops to a signed-out visitor", async () => {
    await store.addShop({ userId: "user-a", name: "Private Cup", address: "9 Side St", place: "Hilltop" });
    const shops = await store.listShops({ userId: null, query: "", filter: "all" });
    expect(shops).toHaveLength(builtInShops.length);
    expect(shops.every((item) => item.status === null && item.latestVisitAt === null)).toBe(true);
    expect(shops.some((item) => item.name === "Private Cup")).toBe(false);
  });

  it("searches name, address, and neighborhood without matching a different shop", async () => {
    const byName = await store.listShops({ userId: null, query: "bluebeard", filter: "all" });
    const byAddress = await store.listShops({ userId: null, query: "2201 6th", filter: "all" });
    const byPlace = await store.listShops({ userId: null, query: "proctor", filter: "all" });
    expect(byName.map((item) => item.name)).toEqual(["Bluebeard Coffee Roasters"]);
    expect(byAddress.map((item) => item.name)).toEqual(["Bluebeard Coffee Roasters"]);
    expect(byPlace.map((item) => item.name)).toEqual(["Olympia Coffee"]);
  });

  it("filters by the signed-in account's status and describes an empty result through the caller", async () => {
    const bluebeard = builtInShops[0].id;
    const manifesto = builtInShops[3].id;
    await store.setStatus({ userId: "user-a", shopId: bluebeard, status: "visited" });
    await store.setStatus({ userId: "user-a", shopId: manifesto, status: "interested" });
    await store.setStatus({ userId: "user-b", shopId: bluebeard, status: "interested" });

    const visited = await store.listShops({ userId: "user-a", query: "", filter: "visited" });
    const interested = await store.listShops({ userId: "user-a", query: "", filter: "interested" });
    const unmarked = await store.listShops({ userId: "user-a", query: "", filter: "unmarked" });

    expect(visited.map((item) => item.name)).toEqual(["Bluebeard Coffee Roasters"]);
    expect(visited[0]?.latestVisitAt).toBeNull();
    expect(interested.map((item) => item.name)).toEqual(["Manifesto Coffee"]);
    expect(unmarked).toHaveLength(builtInShops.length - 2);
    expect(unmarked.some((item) => item.id === bluebeard)).toBe(false);
  });
});

describe("ownership", () => {
  it("keeps a personal shop, its note, and its visits off other accounts", async () => {
    const shopId = await store.addShop({
      userId: "user-a",
      name: "Private Cup",
      address: "9 Side St",
      place: "Hilltop",
    });
    await store.setStatus({ userId: "user-a", shopId, status: "visited" });
    await store.setShopNote({ userId: "user-a", shopId, note: "Quiet corner" });
    await store.addVisit({
      userId: "user-a",
      shopId,
      visitedAt: "2026-11-02T16:00:00.000Z",
      note: "Cortado",
    });

    const otherList = await store.listShops({ userId: "user-b", query: "Private", filter: "all" });
    expect(otherList).toEqual([]);
    await expect(store.getShop({ userId: "user-b", shopId })).rejects.toThrow("Shop not found.");
    await expect(
      store.updateShop({ userId: "user-b", shopId, name: "Taken", address: "9 Side St", place: "Hilltop" }),
    ).rejects.toThrow("You can only change shops you added.");
    await expect(store.addVisit({ userId: "user-b", shopId, visitedAt: "2026-11-03T16:00:00.000Z", note: "" })).rejects.toThrow(
      "Shop not found.",
    );
  });

  it("refuses edits and deletes of a built-in shop", async () => {
    const shopId = builtInShops[0].id;
    await expect(
      store.updateShop({ userId: "user-a", shopId, name: "Renamed", address: "1 St", place: "Downtown" }),
    ).rejects.toThrow(ShopError);
    await expect(store.deleteShop({ userId: "user-a", shopId })).rejects.toThrow("You can only change shops you added.");
    const [stillThere] = await database.select().from(shop).where(eq(shop.id, shopId));
    expect(stillThere?.name).toBe("Bluebeard Coffee Roasters");
  });

  it("lets the owner edit and delete a shop they added, including its visits", async () => {
    const shopId = await store.addShop({ userId: "user-a", name: "Private Cup", address: "9 Side St", place: "Hilltop" });
    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-11-02T16:00:00.000Z", note: "First" });
    await store.updateShop({ userId: "user-a", shopId, name: "Private Cup Updated", address: "10 Side St", place: "Hilltop" });
    const updated = await store.getShop({ userId: "user-a", shopId });
    expect(updated.name).toBe("Private Cup Updated");
    expect(updated.address).toBe("10 Side St");

    await store.deleteShop({ userId: "user-a", shopId });
    const visits = await database.select().from(visit).where(eq(visit.shopId, shopId));
    const marks = await database.select().from(shopMark).where(eq(shopMark.shopId, shopId));
    expect(visits).toEqual([]);
    expect(marks).toEqual([]);
  });
});

describe("status, notes, and visits", () => {
  const shopId = builtInShops[1].id;

  it("marks a shop visited with no visits and leaves that status when the last visit is deleted", async () => {
    await store.setStatus({ userId: "user-a", shopId, status: "visited" });
    let detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.status).toBe("visited");
    expect(detail.visits).toEqual([]);
    expect(detail.latestVisitAt).toBeNull();

    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-11-01T15:00:00.000Z", note: "Only trip" });
    const [created] = await database.select().from(visit).where(eq(visit.userId, "user-a"));
    await store.deleteVisit({ userId: "user-a", visitId: created.id });
    detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.status).toBe("visited");
    expect(detail.visits).toEqual([]);
  });

  it("lists several visits newest first and shows the latest time", async () => {
    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-10-01T15:00:00.000Z", note: "Earlier" });
    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-11-01T18:00:00.000Z", note: "Later" });
    const detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.visits.map((item) => item.note)).toEqual(["Later", "Earlier"]);
    expect(detail.latestVisitAt?.toISOString()).toBe("2026-11-01T18:00:00.000Z");
    const [summary] = await store.listShops({ userId: "user-a", query: "Ebony", filter: "all" });
    expect(summary?.latestVisitAt?.toISOString()).toBe("2026-11-01T18:00:00.000Z");
  });

  it("keeps the shop note and visit note independent", async () => {
    await store.setStatus({ userId: "user-a", shopId, status: "interested" });
    await store.setShopNote({ userId: "user-a", shopId, note: "Shop note" });
    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-11-03T12:00:00.000Z", note: "Visit note" });
    let detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.note).toBe("Shop note");
    expect(detail.status).toBe("visited");
    expect(detail.visits[0]?.note).toBe("Visit note");

    const visitId = detail.visits[0]?.id;
    if (!visitId) throw new Error("expected a visit");
    await store.updateVisit({ userId: "user-a", visitId, visitedAt: "2026-11-04T12:00:00.000Z", note: "Updated visit" });
    await store.setShopNote({ userId: "user-a", shopId, note: "Updated shop" });
    detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.note).toBe("Updated shop");
    expect(detail.visits[0]?.note).toBe("Updated visit");
    expect(detail.visits[0]?.visitedAt.toISOString()).toBe("2026-11-04T12:00:00.000Z");
  });

  it("clears visits when the shop is marked interested or unmarked, and clears the note only when unmarked", async () => {
    await store.setStatus({ userId: "user-a", shopId, status: "visited" });
    await store.setShopNote({ userId: "user-a", shopId, note: "Remember the bar" });
    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-11-05T12:00:00.000Z", note: "Trip" });

    await store.setStatus({ userId: "user-a", shopId, status: "interested" });
    let detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.status).toBe("interested");
    expect(detail.note).toBe("Remember the bar");
    expect(detail.visits).toEqual([]);

    await store.setStatus({ userId: "user-a", shopId, status: "unmarked" });
    detail = await store.getShop({ userId: "user-a", shopId });
    expect(detail.status).toBeNull();
    expect(detail.note).toBeNull();
    expect(detail.visits).toEqual([]);
    await expect(store.setShopNote({ userId: "user-a", shopId, note: "Too soon" })).rejects.toThrow(
      "Mark this shop interested or visited before saving a note.",
    );
  });

  it("does not let one account change another account's visit", async () => {
    await store.addVisit({ userId: "user-a", shopId, visitedAt: "2026-11-06T12:00:00.000Z", note: "Mine" });
    const detail = await store.getShop({ userId: "user-a", shopId });
    const visitId = detail.visits[0]?.id;
    if (!visitId) throw new Error("expected a visit");
    await expect(
      store.updateVisit({ userId: "user-b", visitId, visitedAt: "2026-11-07T12:00:00.000Z", note: "Theirs" }),
    ).rejects.toThrow("Visit not found.");
    await expect(store.deleteVisit({ userId: "user-b", visitId })).rejects.toThrow("Visit not found.");
  });
});
