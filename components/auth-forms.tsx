"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const fieldClass = "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2";

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        const form = new FormData(event.currentTarget);
        const password = String(form.get("password") ?? "");
        if (password.length < 12 || password.length > 128) {
          setError("Password must be 12 to 128 characters.");
          return;
        }
        setPending(true);
        const result = await authClient.signUp.email({
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password,
          callbackURL: "/",
        });
        setPending(false);
        if (result.error) {
          setError(result.error.message ?? "Could not create the account.");
          return;
        }
        router.push("/");
        router.refresh();
      }}
    >
      <label className="block text-sm">
        Name
        <input name="name" required className={fieldClass} />
      </label>
      <label className="block text-sm">
        Email
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      <label className="block text-sm">
        Password
        <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={fieldClass} />
      </label>
      <p className="text-sm text-stone-600">Use 12 to 128 characters.</p>
      {error ? <p className="text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        Create account
      </button>
    </form>
  );
}

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        const form = new FormData(event.currentTarget);
        setPending(true);
        const result = await authClient.signIn.email({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
          callbackURL: "/",
        });
        setPending(false);
        if (result.error) {
          setError(result.error.message ?? "Could not sign in.");
          return;
        }
        router.push("/");
        router.refresh();
      }}
    >
      <label className="block text-sm">
        Email
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      <label className="block text-sm">
        Password
        <input name="password" type="password" required autoComplete="current-password" className={fieldClass} />
      </label>
      {error ? <p className="text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        Sign in
      </button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        setMessage(null);
        const form = new FormData(event.currentTarget);
        setPending(true);
        const result = await authClient.requestPasswordReset({
          email: String(form.get("email") ?? ""),
          redirectTo: "/reset-password",
        });
        setPending(false);
        if (result.error) {
          setError(result.error.message ?? "Could not send the reset email.");
          return;
        }
        setMessage("If an account uses that email, a reset link is on its way.");
      }}
    >
      <label className="block text-sm">
        Email
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      {message ? <p className="text-sm text-stone-700">{message}</p> : null}
      {error ? <p className="text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        Send reset link
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        const form = new FormData(event.currentTarget);
        const password = String(form.get("password") ?? "");
        if (password.length < 12 || password.length > 128) {
          setError("Password must be 12 to 128 characters.");
          return;
        }
        setPending(true);
        const result = await authClient.resetPassword({ newPassword: password, token });
        setPending(false);
        if (result.error) {
          setError(result.error.message ?? "Could not reset the password.");
          return;
        }
        router.push("/sign-in");
      }}
    >
      <label className="block text-sm">
        New password
        <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={fieldClass} />
      </label>
      {error ? <p className="text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-60">
        Set password
      </button>
    </form>
  );
}
