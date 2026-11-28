import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth-forms";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-semibold">Reset your password</h1>
      <p className="text-stone-600">We will email a link if an account uses that address.</p>
      <ForgotPasswordForm />
      <Link href="/sign-in" className="text-sm underline">
        Back to sign in
      </Link>
    </div>
  );
}
