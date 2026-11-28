"use client";

import { useActionState } from "react";
import { addShopAction, updateShopAction, type ActionState } from "@/lib/actions";

const initialState: ActionState = { error: null };

export function ShopFields({
  shop,
}: {
  shop?: { id: string; name: string; address: string; place: string };
}) {
  const action = shop ? updateShopAction : addShopAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {shop ? <input type="hidden" name="shopId" value={shop.id} /> : null}
      <label className="block text-sm">
        Name
        <input name="name" required defaultValue={shop?.name ?? ""} className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2" />
      </label>
      <label className="block text-sm">
        Street address
        <input name="address" required defaultValue={shop?.address ?? ""} className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2" />
      </label>
      <label className="block text-sm">
        Neighborhood
        <input name="place" required defaultValue={shop?.place ?? ""} className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2" />
      </label>
      {state.error ? <p className="text-sm text-red-800">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        {shop ? "Save shop" : "Add shop"}
      </button>
    </form>
  );
}
