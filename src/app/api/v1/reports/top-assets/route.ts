import { ok, route } from "@/lib/http";
import { getTopAssets } from "@/lib/services/reports";

/** GET /api/v1/reports/top-assets?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=10 — approver and admin only. */
export const GET = route(async ({ ctx, query }) =>
  ok(await getTopAssets(ctx, { from: query.get("from"), to: query.get("to"), limit: query.get("limit") })),
);
