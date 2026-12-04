import { ok, readBody, route } from "@/lib/http";
import { rejectLoan } from "@/lib/services/loans";

/** POST /api/v1/loans/{id}/reject — Approver only, not on own request. Body { note } (required reason). */
export const POST = route<{ id: string }>(async ({ req, ctx, params }) =>
  ok(await rejectLoan(ctx, params.id, await readBody(req))),
);
