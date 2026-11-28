"use client";

import { useActionState } from "react";
import { setShopNoteAction, type ActionState } from "@/lib/actions";

const initialState: ActionState = { error: null };

export function ShopNoteForm({ shopId, note }: { shopId: string; note: string | null }) {
  const [state, formAction, pending] = useActionState(setShopNoteAction, initialState);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="shopId" value={shopId} />
      <label className="block text-sm" htmlFor="shop-note">
        Shop note
      </label>
      <textarea
        id="shop-note"
        name="note"
        rows={3}
        defaultValue={note ?? ""}
        className="w-full rounded-md border border-stone-300 bg-white px-3 py-2"
      />
      <p className="text-sm text-stone-600">This note stays with the shop. It is separate from notes on individual visits.</p>
      {state.error ? <p className="text-sm text-red-800">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        Save note
      </button>
    </form>
  );
}
