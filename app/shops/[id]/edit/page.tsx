import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ShopFields } from "@/components/shop-fields";
import { ShopError, createShopStore } from "@/lib/shops/store";

export default async function EditShopPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const { id } = await params;

  let shop;
  try {
    shop = await createShopStore().getShop({ userId: session.user.id, shopId: id });
  } catch (error) {
    if (error instanceof ShopError) notFound();
    throw error;
  }
  if (!shop.owned) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold">Edit shop</h1>
      <ShopFields shop={shop} />
    </div>
  );
}
