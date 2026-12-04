import { ok, readBody, route } from "@/lib/http";
import { returnLoan } from "@/lib/services/loans";

/** POST /api/v1/loans/{id}/return — Asset admin only. Body { items: [{ asset_id, condition }], note? }. Damaged assets go to maintenance. */
export const POST = route<{ id: string }>(async ({ req, ctx, params }) =>
  ok(await returnLoan(ctx, params.id, await readBody(req))),
);
