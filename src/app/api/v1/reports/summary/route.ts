import { ok, route } from "@/lib/http";
import { getSummary } from "@/lib/services/reports";

/** GET /api/v1/reports/summary — dashboard counts (office-wide for approvers and admins, own for employees). */
export const GET = route(async ({ ctx }) => ok(await getSummary(ctx)));
