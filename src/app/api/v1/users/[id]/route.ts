import { ok, readBody, route } from "@/lib/http";
import { getUser, updateUser } from "@/lib/services/users";

type P = { id: string };

/** GET /api/v1/users/{id} — asset admin only. */
export const GET = route<P>(async ({ ctx, params }) => ok(await getUser(ctx, params.id)));

/** PATCH /api/v1/users/{id} — asset admin only: full_name, department, employee_no, role, is_active. */
export const PATCH = route<P>(async ({ req, ctx, params }) => ok(await updateUser(ctx, params.id, await readBody(req))));
