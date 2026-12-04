"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failure, formToObject, type ActionState } from "@/lib/actions";
import { pageContext } from "@/lib/page";
import { createCategory, deleteCategory, updateCategory } from "@/lib/services/categories";
import { createLocation, deleteLocation, updateLocation } from "@/lib/services/locations";

export async function createCategoryAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const c = await createCategory(await pageContext(), formToObject(form));
    revalidatePath("/master/kategori");
    return { ok: true, message: `Kategori ${c.code} ditambahkan.` };
  } catch (error) {
    return failure(error, form);
  }
}

export async function updateCategoryAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await updateCategory(await pageContext(), id, formToObject(form));
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/master/kategori");
  redirect("/master/kategori");
}

export async function deleteCategoryAction(id: string): Promise<ActionState> {
  try {
    await deleteCategory(await pageContext(), id);
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/master/kategori");
  redirect("/master/kategori");
}

export async function createLocationAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const l = await createLocation(await pageContext(), formToObject(form));
    revalidatePath("/master/lokasi");
    return { ok: true, message: `Lokasi ${l.code} ditambahkan.` };
  } catch (error) {
    return failure(error, form);
  }
}

export async function updateLocationAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await updateLocation(await pageContext(), id, formToObject(form));
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/master/lokasi");
  redirect("/master/lokasi");
}

export async function deleteLocationAction(id: string): Promise<ActionState> {
  try {
    await deleteLocation(await pageContext(), id);
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/master/lokasi");
  redirect("/master/lokasi");
}
