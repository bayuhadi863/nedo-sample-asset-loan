import { ok, route } from "@/lib/http";
import { getOverdueLoans } from "@/lib/services/reports";

/** GET /api/v1/reports/overdue — loans past their due date and not yet returned. Approver and admin only. */
export const GET = route(async ({ ctx }) => ok(await getOverdueLoans(ctx)));
