"use client";

import { useActionState } from "react";
import { addVisitAction, updateVisitAction, type ActionState } from "@/lib/actions";

const initialState: ActionState = { error: null };

export function VisitForm({
  shopId,
  defaultLocal,
  visit,
}: {
  shopId: string;
  defaultLocal: string;
  visit?: { id: string; note: string | null };
}) {
  const action = visit ? updateVisitAction : addVisitAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      className="space-y-2"
      action={(formData) => {
        const local = String(formData.get("visitedAtLocal") ?? "");
        formData.set("visitedAt", local ? new Date(local).toISOString() : "");
        formAction(formData);
      }}
    >
      <input type="hidden" name="shopId" value={shopId} />
      {visit ? <input type="hidden" name="visitId" value={visit.id} /> : null}
      <label className="block text-sm">
        Time
        <input
          type="datetime-local"
          name="visitedAtLocal"
          required
          defaultValue={defaultLocal}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2"
        />
      </label>
      <label className="block text-sm">
        Visit note
        <textarea name="note" rows={2} defaultValue={visit?.note ?? ""} className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2" />
      </label>
      {state.error ? <p className="text-sm text-red-800">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        {visit ? "Save visit" : "Add visit"}
      </button>
    </form>
  );
}
