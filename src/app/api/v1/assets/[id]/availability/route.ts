import { ok, route } from "@/lib/http";
import { checkAvailability } from "@/lib/services/assets";

/** GET /api/v1/assets/{id}/availability?start_date=YYYY-MM-DD&due_date=YYYY-MM-DD */
export const GET = route<{ id: string }>(async ({ ctx, params, query }) =>
  ok(await checkAvailability(ctx, params.id, { start_date: query.get("start_date"), due_date: query.get("due_date") })),
);
