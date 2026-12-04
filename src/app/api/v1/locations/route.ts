import { ok, readBody, route } from "@/lib/http";
import { createLocation, listLocations } from "@/lib/services/locations";

/** GET /api/v1/locations?search= */
export const GET = route(async ({ ctx, query }) => ok(await listLocations(ctx, { search: query.get("search") })));

/** POST /api/v1/locations — asset admin only. */
export const POST = route(async ({ req, ctx }) => ok(await createLocation(ctx, await readBody(req)), 201));
