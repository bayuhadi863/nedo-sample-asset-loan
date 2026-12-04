import { ok, readBody, route } from "@/lib/http";
import { handOverLoan } from "@/lib/services/loans";

/** POST /api/v1/loans/{id}/handover — Asset admin only, approved loans. Assets become on_loan. Body { note? }. */
export const POST = route<{ id: string }>(async ({ req, ctx, params }) =>
  ok(await handOverLoan(ctx, params.id, await readBody(req))),
);
