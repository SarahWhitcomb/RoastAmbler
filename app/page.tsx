import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { StatusButtons } from "@/components/status-buttons";
import { createShopStore } from "@/lib/shops/store";
import { emptyListMessage, parseShopFilter, type ShopFilter } from "@/lib/shops/validation";

function formatVisitTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(value);
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const filter = parseShopFilter(params.status);
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user.id ?? null;
  const shops = await createShopStore().listShops({ userId, query, filter });
  const filters: { value: ShopFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "interested", label: "Interested" },
    { value: "visited", label: "Visited" },
    { value: "unmarked", label: "Unmarked" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Coffee shops</h1>
          <p className="mt-1 text-stone-600">Tacoma shops, plus the ones you add yourself.</p>
        </div>
        {session ? (
          <Link href="/shops/new" className="rounded-md bg-stone-900 px-3 py-2 text-sm text-white">
            Add a shop
          </Link>
        ) : null}
      </div>

      <form className="flex gap-2" action="/">
        {session ? <input type="hidden" name="status" value={filter} /> : null}
        <label className="sr-only" htmlFor="shop-search">
          Search shops
        </label>
        <input
          id="shop-search"
          name="q"
          defaultValue={query}
          placeholder="Search name, address, or neighborhood"
          className="w-full rounded-md border border-stone-300 bg-white px-3 py-2"
        />
        <button type="submit" className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm">
          Search
        </button>
      </form>

      {session ? (
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => {
            const href = `/?status=${item.value}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
            const selected = filter === item.value;
            return (
              <Link
                key={item.value}
                href={href}
                aria-current={selected ? "page" : undefined}
                className={`rounded-full px-3 py-1 text-sm ${selected ? "bg-stone-900 text-white" : "border border-stone-300 bg-white"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-stone-600">
          Sign in to mark a shop interested or visited.{" "}
          <Link href="/sign-in" className="underline">
            Sign in
          </Link>
        </p>
      )}

      {shops.length === 0 ? (
        <p className="rounded-md border border-dashed border-stone-300 px-4 py-6 text-stone-600">{emptyListMessage(filter, query)}</p>
      ) : (
        <ul className="space-y-3">
          {shops.map((item) => (
            <li key={item.id} className="rounded-lg border border-stone-200 bg-[#fffdf8] p-4">
              <Link href={`/shops/${item.id}`} className="block">
                <h2 className="text-lg font-semibold">{item.name}</h2>
                <p className="text-sm text-stone-700">{item.address}</p>
                <p className="text-sm text-stone-600">{item.place}</p>
              </Link>
              {session ? (
                <div className="mt-3 space-y-2">
                  {item.latestVisitAt ? (
                    <p className="text-sm text-stone-600">Latest visit {formatVisitTime(item.latestVisitAt)}</p>
                  ) : null}
                  <StatusButtons shopId={item.id} status={item.status} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
