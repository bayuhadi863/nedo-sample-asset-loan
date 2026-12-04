import { ok, readBody, route } from "@/lib/http";
import { deleteAsset, getAsset, updateAsset } from "@/lib/services/assets";

type P = { id: string };

/** GET /api/v1/assets/{id} */
export const GET = route<P>(async ({ ctx, params }) => ok(await getAsset(ctx, params.id)));

/** PATCH /api/v1/assets/{id} — asset admin only. Status "on_loan" cannot be set by hand. */
export const PATCH = route<P>(async ({ req, ctx, params }) => ok(await updateAsset(ctx, params.id, await readBody(req))));

/** DELETE /api/v1/assets/{id} — asset admin only; refused once the asset has loan history. */
export const DELETE = route<P>(async ({ ctx, params }) => ok(await deleteAsset(ctx, params.id)));
