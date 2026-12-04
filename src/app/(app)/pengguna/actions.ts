"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failure, formToObject, type ActionState } from "@/lib/actions";
import { pageContext } from "@/lib/page";
import { updateMe, updateUser } from "@/lib/services/users";

export async function updateUserAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    const raw = formToObject(form);
    raw.is_active = form.get("is_active") === "on" ? "true" : "false";
    await updateUser(await pageContext(), id, raw);
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/pengguna");
  redirect("/pengguna");
}

export async function updateMeAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    await updateMe(await pageContext(), formToObject(form));
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil disimpan." };
}
