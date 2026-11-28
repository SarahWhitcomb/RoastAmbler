import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ShopFields } from "@/components/shop-fields";

export default async function NewShopPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold">Add a shop</h1>
      <p className="text-stone-600">This shop is visible only on your account.</p>
      <ShopFields />
    </div>
  );
}
