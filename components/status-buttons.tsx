"use client";

import { useActionState } from "react";
import { setStatusAction, type ActionState } from "@/lib/actions";

const initialState: ActionState = { error: null };
const options = [
  { value: "interested", label: "Interested" },
  { value: "visited", label: "Visited" },
  { value: "unmarked", label: "Unmarked" },
] as const;

export function StatusButtons({ shopId, status }: { shopId: string; status: string | null }) {
  const [state, formAction, pending] = useActionState(setStatusAction, initialState);
  const current = status ?? "unmarked";

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="shopId" value={shopId} />
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="submit"
            name="status"
            value={option.value}
            disabled={pending}
            aria-pressed={current === option.value}
            className={`rounded-full px-3 py-1 text-sm ${
              current === option.value ? "bg-stone-900 text-white" : "border border-stone-300 bg-white"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {state.error ? <p className="text-sm text-red-800">{state.error}</p> : null}
    </form>
  );
}
