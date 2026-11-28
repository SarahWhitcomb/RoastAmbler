import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";

export default function SignUpPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-semibold">Create an account</h1>
      <SignUpForm />
      <p className="text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
