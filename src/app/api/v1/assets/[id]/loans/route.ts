import { ok, route } from "@/lib/http";
import { getAssetLoanHistory } from "@/lib/services/assets";

/** GET /api/v1/assets/{id}/loans — loan history the caller may see (employees: own loans only). */
export const GET = route<{ id: string }>(async ({ ctx, params }) => ok(await getAssetLoanHistory(ctx, params.id)));
