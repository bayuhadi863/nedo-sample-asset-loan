"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failure, formToObject, type ActionState } from "@/lib/actions";
import { pageContext } from "@/lib/page";
import { createAsset, deleteAsset, updateAsset } from "@/lib/services/assets";

export async function createAssetAction(_: ActionState, form: FormData): Promise<ActionState> {
  let id: string;
  try {
    const asset = await createAsset(await pageContext(), formToObject(form));
    id = asset.id;
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/aset");
  redirect(`/aset/${id}`);
}

export async function updateAssetAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await updateAsset(await pageContext(), id, formToObject(form));
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/aset");
  redirect(`/aset/${id}`);
}

export async function deleteAssetAction(id: string): Promise<ActionState> {
  try {
    await deleteAsset(await pageContext(), id);
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/aset");
  redirect("/aset");
}
