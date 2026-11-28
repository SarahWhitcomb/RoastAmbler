import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { deleteShopAction, deleteVisitAction } from "@/lib/actions";
import { ShopNoteForm } from "@/components/shop-note-form";
import { StatusButtons } from "@/components/status-buttons";
import { VisitForm } from "@/components/visit-form";
import { ShopError, createShopStore } from "@/lib/shops/store";

function toDateTimeLocal(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default async function ShopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user.id ?? null;

  let shop;
  try {
    shop = await createShopStore().getShop({ userId, shopId: id });
  } catch (error) {
    if (error instanceof ShopError) notFound();
    throw error;
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/" className="text-sm text-stone-600 underline">
          All shops
        </Link>
        <h1 className="mt-2 text-3xl font-semibold">{shop.name}</h1>
        <p className="mt-1 text-stone-700">{shop.address}</p>
        <p className="text-stone-600">{shop.place}</p>
      </div>

      {session ? (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Status</h2>
            <StatusButtons shopId={shop.id} status={shop.status} />
            {shop.owned ? (
              <div className="flex gap-3 text-sm">
                <Link href={`/shops/${shop.id}/edit`} className="underline">
                  Edit shop
                </Link>
                <form action={deleteShopAction}>
                  <input type="hidden" name="shopId" value={shop.id} />
                  <button type="submit" className="text-red-800 underline">
                    Delete shop
                  </button>
                </form>
              </div>
            ) : null}
          </section>

          <section>
            <ShopNoteForm shopId={shop.id} note={shop.note} />
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Visits</h2>
            {shop.visits.length === 0 ? <p className="text-sm text-stone-600">No visits yet.</p> : null}
            <ul className="space-y-4">
              {shop.visits.map((item) => (
                <li key={item.id} className="rounded-lg border border-stone-200 bg-[#fffdf8] p-4">
                  <VisitForm shopId={shop.id} defaultLocal={toDateTimeLocal(item.visitedAt)} visit={{ id: item.id, note: item.note }} />
                  <form action={deleteVisitAction} className="mt-2">
                    <input type="hidden" name="shopId" value={shop.id} />
                    <input type="hidden" name="visitId" value={item.id} />
                    <button type="submit" className="text-sm text-red-800 underline">
                      Delete visit
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <div className="rounded-lg border border-stone-200 bg-[#fffdf8] p-4">
              <h3 className="mb-2 font-medium">Add a visit</h3>
              <VisitForm shopId={shop.id} defaultLocal={toDateTimeLocal(new Date())} />
            </div>
          </section>
        </>
      ) : (
        <p className="text-sm text-stone-600">
          <Link href="/sign-in" className="underline">
            Sign in
          </Link>{" "}
          to mark this shop, save a note, or record a visit.
        </p>
      )}
    </div>
  );
}
