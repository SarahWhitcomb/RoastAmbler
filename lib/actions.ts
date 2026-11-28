"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { ShopError, createShopStore } from "@/lib/shops/store";

export type ActionState = { error: string | null };

async function currentUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

function failure(error: unknown): ActionState {
  if (error instanceof ShopError) return { error: error.message };
  throw error;
}

export async function signOutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

export async function addShopAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Sign in to add a shop." };
  try {
    const id = await createShopStore().addShop({
      userId,
      name: String(formData.get("name") ?? ""),
      address: String(formData.get("address") ?? ""),
      place: String(formData.get("place") ?? ""),
    });
    revalidatePath("/");
    redirect(`/shops/${id}`);
  } catch (error) {
    return failure(error);
  }
}

export async function updateShopAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Sign in to edit a shop." };
  const shopId = String(formData.get("shopId") ?? "");
  try {
    await createShopStore().updateShop({
      userId,
      shopId,
      name: String(formData.get("name") ?? ""),
      address: String(formData.get("address") ?? ""),
      place: String(formData.get("place") ?? ""),
    });
    revalidatePath("/");
    revalidatePath(`/shops/${shopId}`);
    redirect(`/shops/${shopId}`);
  } catch (error) {
    return failure(error);
  }
}

export async function deleteShopAction(formData: FormData) {
  const userId = await currentUserId();
  if (!userId) redirect("/sign-in");
  const shopId = String(formData.get("shopId") ?? "");
  await createShopStore().deleteShop({ userId, shopId });
  revalidatePath("/");
  redirect("/");
}

export async function setStatusAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Sign in to save a status." };
  const shopId = String(formData.get("shopId") ?? "");
  try {
    await createShopStore().setStatus({
      userId,
      shopId,
      status: String(formData.get("status") ?? ""),
    });
    revalidatePath("/");
    revalidatePath(`/shops/${shopId}`);
    return { error: null };
  } catch (error) {
    return failure(error);
  }
}

export async function setShopNoteAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Sign in to save a note." };
  const shopId = String(formData.get("shopId") ?? "");
  try {
    await createShopStore().setShopNote({
      userId,
      shopId,
      note: String(formData.get("note") ?? ""),
    });
    revalidatePath(`/shops/${shopId}`);
    return { error: null };
  } catch (error) {
    return failure(error);
  }
}

export async function addVisitAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Sign in to record a visit." };
  const shopId = String(formData.get("shopId") ?? "");
  try {
    await createShopStore().addVisit({
      userId,
      shopId,
      visitedAt: String(formData.get("visitedAt") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
    revalidatePath("/");
    revalidatePath(`/shops/${shopId}`);
    return { error: null };
  } catch (error) {
    return failure(error);
  }
}

export async function updateVisitAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Sign in to edit a visit." };
  const shopId = String(formData.get("shopId") ?? "");
  try {
    await createShopStore().updateVisit({
      userId,
      visitId: String(formData.get("visitId") ?? ""),
      visitedAt: String(formData.get("visitedAt") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
    revalidatePath("/");
    revalidatePath(`/shops/${shopId}`);
    return { error: null };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteVisitAction(formData: FormData) {
  const userId = await currentUserId();
  if (!userId) redirect("/sign-in");
  const shopId = String(formData.get("shopId") ?? "");
  await createShopStore().deleteVisit({
    userId,
    visitId: String(formData.get("visitId") ?? ""),
  });
  revalidatePath("/");
  revalidatePath(`/shops/${shopId}`);
}
