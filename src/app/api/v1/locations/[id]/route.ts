import { ok, readBody, route } from "@/lib/http";
import { deleteLocation, getLocation, updateLocation } from "@/lib/services/locations";

type P = { id: string };

/** GET /api/v1/locations/{id} */
export const GET = route<P>(async ({ ctx, params }) => ok(await getLocation(ctx, params.id)));

/** PATCH /api/v1/locations/{id} — asset admin only; send only the fields to change. */
export const PATCH = route<P>(async ({ req, ctx, params }) => ok(await updateLocation(ctx, params.id, await readBody(req))));

/** DELETE /api/v1/locations/{id} — asset admin only; refused while assets still use it. */
export const DELETE = route<P>(async ({ ctx, params }) => ok(await deleteLocation(ctx, params.id)));
