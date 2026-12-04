"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { failure, type ActionState } from "@/lib/actions";
import { AppError } from "@/lib/errors";
import { createCookieClient } from "@/lib/supabase/server";
import { validator } from "@/lib/validation";

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const v = validator({ email: form.get("email"), password: form.get("password") });
    const email = v.text("email", "Email", { required: true });
    const password = v.text("password", "Kata sandi", { required: true });
    v.done();

    const db = await createCookieClient();
    const { data, error } = await db.auth.signInWithPassword({ email: email!, password: password! });
    if (error || !data.user) throw new AppError("UNAUTHORIZED", "Email atau kata sandi salah");

    const { data: profile } = await db.from("profiles").select("is_active").eq("id", data.user.id).maybeSingle();
    if (!profile?.is_active) {
      await db.auth.signOut();
      throw new AppError("ACCOUNT_INACTIVE", "Akun Anda dinonaktifkan. Hubungi admin aset");
    }
  } catch (error) {
    const state = failure(error, form);
    delete state.values?.password;
    return state;
  }
  redirect(safeNext(form.get("next")));
}

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  let signedIn = false;
  try {
    const v = validator({
      full_name: form.get("full_name"),
      email: form.get("email"),
      password: form.get("password"),
      password_confirm: form.get("password_confirm"),
    });
    const fullName = v.text("full_name", "Nama lengkap", { required: true, max: 100 });
    const email = v.text("email", "Email", { required: true, max: 200, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternHint: "Format email tidak valid" });
    const password = v.text("password", "Kata sandi", { required: true, max: 72 });
    const confirm = v.text("password_confirm", "Ulangi kata sandi", { required: true });
    if (password && password.length < 8) v.fields.password = "Kata sandi minimal 8 karakter";
    if (password && confirm && password !== confirm) v.fields.password_confirm = "Kata sandi tidak sama";
    v.done();

    const h = await headers();
    const origin = h.get("origin") ?? `https://${h.get("host")}`;
    const db = await createCookieClient();
    const { data, error } = await db.auth.signUp({
      email: email!,
      password: password!,
      options: { data: { full_name: fullName }, emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) {
      const taken = /already|registered|exists/i.test(error.message);
      throw new AppError(taken ? "DUPLICATE" : "VALIDATION", taken ? "Email sudah terdaftar. Silakan masuk" : error.message);
    }
    signedIn = !!data.session;
  } catch (error) {
    const state = failure(error, form);
    delete state.values?.password;
    delete state.values?.password_confirm;
    return state;
  }
  if (signedIn) redirect("/");
  return { ok: true, message: "Pendaftaran berhasil. Buka email Anda dan klik tautan konfirmasi, lalu masuk." };
}

export async function logout(): Promise<void> {
  const db = await createCookieClient();
  await db.auth.signOut();
  redirect("/login");
}
