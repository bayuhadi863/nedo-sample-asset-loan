import { ok, route } from "@/lib/http";
import { getLoan } from "@/lib/services/loans";

/** GET /api/v1/loans/{id} — detail with items, history, and the actions the caller may take. */
export const GET = route<{ id: string }>(async ({ ctx, params }) => ok(await getLoan(ctx, params.id)));
