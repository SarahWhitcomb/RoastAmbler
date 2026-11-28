import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth-forms";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const params = await searchParams;
  const token = params.token ?? "";

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      <Suspense>
        {params.error || !token ? (
          <p className="text-sm text-red-800">This reset link is invalid or has expired. Request a new one.</p>
        ) : (
          <ResetPasswordForm token={token} />
        )}
      </Suspense>
    </div>
  );
}
