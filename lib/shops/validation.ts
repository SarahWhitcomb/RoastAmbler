export const fieldLimits = {
  name: 120,
  address: 200,
  place: 80,
  note: 2000,
} as const;

export const shopFilters = ["all", "interested", "visited", "unmarked"] as const;

export type ShopFilter = (typeof shopFilters)[number];
export type ShopStatus = "interested" | "visited";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export type ShopFields = {
  name: string;
  address: string;
  place: string;
};

export function validateShopFields(input: ShopFields): Result<ShopFields> {
  const name = input.name.trim();
  const address = input.address.trim();
  const place = input.place.trim();

  if (!name) return { ok: false, error: "Name is required." };
  if (!address) return { ok: false, error: "Address is required." };
  if (!place) return { ok: false, error: "Neighborhood is required." };
  if (name.length > fieldLimits.name) return { ok: false, error: "Name is too long." };
  if (address.length > fieldLimits.address) return { ok: false, error: "Address is too long." };
  if (place.length > fieldLimits.place) return { ok: false, error: "Neighborhood is too long." };

  return { ok: true, value: { name, address, place } };
}

export function validateNote(note: string): Result<string | null> {
  const trimmed = note.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > fieldLimits.note) return { ok: false, error: "Note is too long." };
  return { ok: true, value: trimmed };
}

export function validateVisitTime(value: string): Result<Date> {
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, error: "A visit time is required." };
  const visitedAt = new Date(trimmed);
  if (Number.isNaN(visitedAt.getTime())) return { ok: false, error: "Visit time is not a valid date." };
  return { ok: true, value: visitedAt };
}

export function parseShopFilter(value: string | undefined): ShopFilter {
  if (value && shopFilters.includes(value as ShopFilter)) return value as ShopFilter;
  return "all";
}

export function parseShopStatus(value: string | undefined): ShopStatus | "unmarked" | null {
  if (value === "interested" || value === "visited" || value === "unmarked") return value;
  return null;
}

export function emptyListMessage(filter: ShopFilter, query: string): string {
  if (query.trim()) return "No shops match that search.";
  if (filter === "visited") return "No shops marked visited yet.";
  if (filter === "interested") return "No shops marked interested yet.";
  if (filter === "unmarked") return "No unmarked shops.";
  return "No shops yet.";
}
