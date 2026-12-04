import type { Tables } from "./database.types";
import type { Role } from "./domain";
import { AppError, forbidden } from "./errors";
import type { Db } from "./supabase/server";

export type Profile = Tables<"profiles">;

/** Everything a service needs: a database client acting as the user, and who the user is. */
export type Ctx = {
  db: Db;
  profile: Profile & { role: Role };
};

/**
 * Resolves the signed-in user. Pass the bearer token for API clients;
 * cookie clients read the session from their own storage.
 */
export async function loadContext(db: Db, token?: string): Promise<Ctx> {
  const { data, error } = token ? await db.auth.getUser(token) : await db.auth.getUser();
  if (error || !data.user) {
    throw new AppError("UNAUTHORIZED", "Silakan masuk terlebih dahulu");
  }
  const { data: profile } = await db.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    throw new AppError("UNAUTHORIZED", "Profil pengguna tidak ditemukan");
  }
  if (!profile.is_active) {
    throw new AppError("ACCOUNT_INACTIVE", "Akun Anda dinonaktifkan. Hubungi admin aset");
  }
  return { db, profile: profile as Ctx["profile"] };
}

export function requireRole(ctx: Ctx, roles: Role[], message?: string): void {
  if (!roles.includes(ctx.profile.role)) throw forbidden(message);
}

export function hasRole(ctx: Ctx, ...roles: Role[]): boolean {
  return roles.includes(ctx.profile.role);
}
