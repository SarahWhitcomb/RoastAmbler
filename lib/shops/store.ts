import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import type { Database } from "@/lib/db/client";
import { getDb } from "@/lib/db/client";
import { shop, shopMark, visit } from "@/lib/db/schema";
import {
  parseShopStatus,
  validateNote,
  validateShopFields,
  validateVisitTime,
  type ShopFields,
  type ShopFilter,
  type ShopStatus,
} from "@/lib/shops/validation";

export class ShopError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShopError";
  }
}

export type ShopSummary = {
  id: string;
  name: string;
  address: string;
  place: string;
  owned: boolean;
  status: ShopStatus | null;
  latestVisitAt: Date | null;
};

export type VisitRecord = {
  id: string;
  visitedAt: Date;
  note: string | null;
};

export type ShopDetail = ShopSummary & {
  note: string | null;
  visits: VisitRecord[];
};

function checked<T>(result: { ok: true; value: T } | { ok: false; error: string }) {
  if (!result.ok) throw new ShopError(result.error);
  return result.value;
}

export function createShopStore(database: Database = getDb()) {
  async function requireReadableShop(userId: string, shopId: string) {
    const [row] = await database.select().from(shop).where(eq(shop.id, shopId));
    if (!row || (row.ownerUserId !== null && row.ownerUserId !== userId)) {
      throw new ShopError("Shop not found.");
    }
    return row;
  }

  async function requireOwnedShop(userId: string, shopId: string) {
    const [row] = await database.select().from(shop).where(eq(shop.id, shopId));
    if (!row) throw new ShopError("Shop not found.");
    if (row.ownerUserId !== userId) throw new ShopError("You can only change shops you added.");
    return row;
  }

  return {
    async listShops(input: { userId: string | null; query: string; filter: ShopFilter }): Promise<ShopSummary[]> {
      const query = input.query.trim();
      const visible = input.userId
        ? or(isNull(shop.ownerUserId), eq(shop.ownerUserId, input.userId))
        : isNull(shop.ownerUserId);
      const search = query
        ? or(ilike(shop.name, `%${escapeLike(query)}%`), ilike(shop.address, `%${escapeLike(query)}%`), ilike(shop.place, `%${escapeLike(query)}%`))
        : undefined;

      const markJoin = input.userId
        ? and(eq(shopMark.shopId, shop.id), eq(shopMark.userId, input.userId))
        : sql`false`;

      const statusFilter =
        input.filter === "interested" || input.filter === "visited"
          ? eq(shopMark.status, input.filter)
          : input.filter === "unmarked"
            ? isNull(shopMark.userId)
            : undefined;

      const latestVisitAt = input.userId
        ? sql<Date | null>`(
            select max(${visit.visitedAt})
            from ${visit}
            where ${visit.shopId} = ${shop.id}
              and ${visit.userId} = ${input.userId}
          )`
        : sql<Date | null>`null`;

      const rows = await database
        .select({
          id: shop.id,
          name: shop.name,
          address: shop.address,
          place: shop.place,
          ownerUserId: shop.ownerUserId,
          status: shopMark.status,
          latestVisitAt,
        })
        .from(shop)
        .leftJoin(shopMark, markJoin)
        .where(and(visible, search, statusFilter))
        .orderBy(shop.name);

      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        address: row.address,
        place: row.place,
        owned: input.userId !== null && row.ownerUserId === input.userId,
        status: input.userId ? row.status : null,
        latestVisitAt: input.userId && row.latestVisitAt ? new Date(row.latestVisitAt) : null,
      }));
    },

    async getShop(input: { userId: string | null; shopId: string }): Promise<ShopDetail> {
      const [row] = await database.select().from(shop).where(eq(shop.id, input.shopId));
      if (!row || (row.ownerUserId !== null && row.ownerUserId !== input.userId)) {
        throw new ShopError("Shop not found.");
      }

      if (!input.userId) {
        return {
          id: row.id,
          name: row.name,
          address: row.address,
          place: row.place,
          owned: false,
          status: null,
          latestVisitAt: null,
          note: null,
          visits: [],
        };
      }

      const [mark] = await database
        .select()
        .from(shopMark)
        .where(and(eq(shopMark.shopId, row.id), eq(shopMark.userId, input.userId)));
      const visits = await database
        .select()
        .from(visit)
        .where(and(eq(visit.shopId, row.id), eq(visit.userId, input.userId)))
        .orderBy(desc(visit.visitedAt), desc(visit.id));

      return {
        id: row.id,
        name: row.name,
        address: row.address,
        place: row.place,
        owned: row.ownerUserId === input.userId,
        status: mark?.status ?? null,
        note: mark?.note ?? null,
        latestVisitAt: visits[0]?.visitedAt ?? null,
        visits: visits.map((item) => ({
          id: item.id,
          visitedAt: item.visitedAt,
          note: item.note,
        })),
      };
    },

    async addShop(input: { userId: string } & ShopFields) {
      const fields = checked(validateShopFields(input));
      const [created] = await database
        .insert(shop)
        .values({ ...fields, ownerUserId: input.userId })
        .returning();
      if (!created) throw new ShopError("Shop could not be saved.");
      return created.id;
    },

    async updateShop(input: { userId: string; shopId: string } & ShopFields) {
      await requireOwnedShop(input.userId, input.shopId);
      const fields = checked(validateShopFields(input));
      await database.update(shop).set(fields).where(and(eq(shop.id, input.shopId), eq(shop.ownerUserId, input.userId)));
    },

    async deleteShop(input: { userId: string; shopId: string }) {
      await requireOwnedShop(input.userId, input.shopId);
      await database.delete(shop).where(and(eq(shop.id, input.shopId), eq(shop.ownerUserId, input.userId)));
    },

    async setStatus(input: { userId: string; shopId: string; status: string }) {
      const status = parseShopStatus(input.status);
      if (!status) throw new ShopError("Choose interested, visited, or unmarked.");
      await requireReadableShop(input.userId, input.shopId);

      if (status === "unmarked") {
        await database.transaction(async (tx) => {
          await tx.delete(visit).where(and(eq(visit.userId, input.userId), eq(visit.shopId, input.shopId)));
          await tx.delete(shopMark).where(and(eq(shopMark.userId, input.userId), eq(shopMark.shopId, input.shopId)));
        });
        return;
      }

      await database.transaction(async (tx) => {
        if (status === "interested") {
          await tx.delete(visit).where(and(eq(visit.userId, input.userId), eq(visit.shopId, input.shopId)));
        }
        const [existing] = await tx
          .select({ note: shopMark.note })
          .from(shopMark)
          .where(and(eq(shopMark.userId, input.userId), eq(shopMark.shopId, input.shopId)));
        await tx
          .insert(shopMark)
          .values({
            userId: input.userId,
            shopId: input.shopId,
            status,
            note: existing?.note ?? null,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [shopMark.userId, shopMark.shopId],
            set: { status, updatedAt: new Date() },
          });
      });
    },

    async setShopNote(input: { userId: string; shopId: string; note: string }) {
      await requireReadableShop(input.userId, input.shopId);
      const note = checked(validateNote(input.note));
      const [existing] = await database
        .select({ status: shopMark.status })
        .from(shopMark)
        .where(and(eq(shopMark.userId, input.userId), eq(shopMark.shopId, input.shopId)));
      if (!existing) {
        throw new ShopError("Mark this shop interested or visited before saving a note.");
      }
      await database
        .update(shopMark)
        .set({ note, updatedAt: new Date() })
        .where(and(eq(shopMark.userId, input.userId), eq(shopMark.shopId, input.shopId)));
    },

    async addVisit(input: { userId: string; shopId: string; visitedAt: string; note: string }) {
      await requireReadableShop(input.userId, input.shopId);
      const visitedAt = checked(validateVisitTime(input.visitedAt));
      const note = checked(validateNote(input.note));

      await database.transaction(async (tx) => {
        const [existing] = await tx
          .select({ note: shopMark.note })
          .from(shopMark)
          .where(and(eq(shopMark.userId, input.userId), eq(shopMark.shopId, input.shopId)));
        await tx.insert(visit).values({
          userId: input.userId,
          shopId: input.shopId,
          visitedAt,
          note,
        });
        await tx
          .insert(shopMark)
          .values({
            userId: input.userId,
            shopId: input.shopId,
            status: "visited",
            note: existing?.note ?? null,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [shopMark.userId, shopMark.shopId],
            set: { status: "visited", updatedAt: new Date() },
          });
      });
    },

    async updateVisit(input: { userId: string; visitId: string; visitedAt: string; note: string }) {
      const visitedAt = checked(validateVisitTime(input.visitedAt));
      const note = checked(validateNote(input.note));
      const [existing] = await database
        .select()
        .from(visit)
        .where(and(eq(visit.id, input.visitId), eq(visit.userId, input.userId)));
      if (!existing) throw new ShopError("Visit not found.");
      await requireReadableShop(input.userId, existing.shopId);
      await database
        .update(visit)
        .set({ visitedAt, note })
        .where(and(eq(visit.id, input.visitId), eq(visit.userId, input.userId)));
    },

    async deleteVisit(input: { userId: string; visitId: string }) {
      const [existing] = await database
        .select({ id: visit.id })
        .from(visit)
        .where(and(eq(visit.id, input.visitId), eq(visit.userId, input.userId)));
      if (!existing) throw new ShopError("Visit not found.");
      await database.delete(visit).where(and(eq(visit.id, input.visitId), eq(visit.userId, input.userId)));
    },
  };
}

function escapeLike(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}
