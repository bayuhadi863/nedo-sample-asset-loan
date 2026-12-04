import { ok, readBody, route } from "@/lib/http";
import { deleteCategory, getCategory, updateCategory } from "@/lib/services/categories";

type P = { id: string };

/** GET /api/v1/categories/{id} */
export const GET = route<P>(async ({ ctx, params }) => ok(await getCategory(ctx, params.id)));

/** PATCH /api/v1/categories/{id} — asset admin only; send only the fields to change. */
export const PATCH = route<P>(async ({ req, ctx, params }) => ok(await updateCategory(ctx, params.id, await readBody(req))));

/** DELETE /api/v1/categories/{id} — asset admin only; refused while assets still use it. */
export const DELETE = route<P>(async ({ ctx, params }) => ok(await deleteCategory(ctx, params.id)));
