import { ok, readBody, route } from "@/lib/http";
import { createCategory, listCategories } from "@/lib/services/categories";

/** GET /api/v1/categories?search= */
export const GET = route(async ({ ctx, query }) => ok(await listCategories(ctx, { search: query.get("search") })));

/** POST /api/v1/categories — asset admin only. */
export const POST = route(async ({ req, ctx }) => ok(await createCategory(ctx, await readBody(req)), 201));
