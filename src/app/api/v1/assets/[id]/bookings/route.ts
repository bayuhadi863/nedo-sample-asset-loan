import { ok, route } from "@/lib/http";
import { getAssetBookings } from "@/lib/services/assets";

/** GET /api/v1/assets/{id}/bookings — approved and ongoing loans of the asset (code and dates only). */
export const GET = route<{ id: string }>(async ({ ctx, params }) => ok(await getAssetBookings(ctx, params.id)));
