import { ok, readBody, route } from "@/lib/http";
import { cancelLoan } from "@/lib/services/loans";

/** POST /api/v1/loans/{id}/cancel — Borrower only, while pending or approved. Body { note? }. */
export const POST = route<{ id: string }>(async ({ req, ctx, params }) =>
  ok(await cancelLoan(ctx, params.id, await readBody(req))),
);
