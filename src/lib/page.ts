import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { loadContext, type Ctx } from "./context";
import type { Role } from "./domain";
import { AppError } from "./errors";
import { createCookieClient } from "./supabase/server";

/** Context for a page or server action. Signed-out users go to the login page. Cached per request. */
export const pageContext = cache(async (): Promise<Ctx> => {
  try {
    return await loadContext(await createCookieClient());
  } catch (error) {
    if (error instanceof AppError && error.code === "UNAUTHORIZED") redirect("/login");
    if (error instanceof AppError && error.code === "ACCOUNT_INACTIVE") redirect("/login?inactive=1");
    throw error;
  }
});

/** Same as pageContext, but shows the "no access" screen when the role does not match. */
export async function pageContextFor(roles: Role[]): Promise<Ctx> {
  const ctx = await pageContext();
  if (!roles.includes(ctx.profile.role)) redirect("/tidak-diizinkan");
  return ctx;
}

/** Awaits a service call and turns NOT_FOUND into the page's not-found screen. */
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    if (error instanceof AppError && error.code === "FORBIDDEN") redirect("/tidak-diizinkan");
    throw error;
  }
}

export type SearchParams = Record<string, string | string[] | undefined>;

/** Flattens Next.js searchParams into URLSearchParams (first value wins). */
export function toQuery(sp: SearchParams): URLSearchParams {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) q.set(k, value);
  }
  return q;
}
