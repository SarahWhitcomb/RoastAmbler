import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { signOutAction } from "@/lib/actions";

export async function Header() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <header className="border-b border-stone-200 bg-[#fffdf8]">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-lg font-semibold">
          RoastAmbler
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          {session ? (
            <>
              <span className="text-stone-600">{session.user.email}</span>
              <form action={signOutAction}>
                <button type="submit" className="rounded-md border border-stone-300 px-3 py-1.5">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="rounded-md border border-stone-300 px-3 py-1.5">
                Sign in
              </Link>
              <Link href="/sign-up" className="rounded-md bg-stone-900 px-3 py-1.5 text-white">
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
