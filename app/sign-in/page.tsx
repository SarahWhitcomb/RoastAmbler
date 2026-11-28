import Link from "next/link";
import { SignInForm } from "@/components/auth-forms";

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <SignInForm />
      <p className="text-sm text-stone-600">
        <Link href="/forgot-password" className="underline">
          Forgot your password?
        </Link>
      </p>
      <p className="text-sm text-stone-600">
        New here?{" "}
        <Link href="/sign-up" className="underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
