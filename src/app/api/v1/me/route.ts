import { ok, readBody, route } from "@/lib/http";
import { getMe, updateMe } from "@/lib/services/users";

/** GET /api/v1/me — profile of the signed-in user. */
export const GET = route(async ({ ctx }) => ok(await getMe(ctx)));

/** PATCH /api/v1/me — change own full_name or department. */
export const PATCH = route(async ({ req, ctx }) => ok(await updateMe(ctx, await readBody(req))));
