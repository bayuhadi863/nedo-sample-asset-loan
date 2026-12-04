import { ok, readBody, route } from "@/lib/http";
import { approveLoan } from "@/lib/services/loans";

/** POST /api/v1/loans/{id}/approve — Approver only, not on own request. Body { note? }. */
export const POST = route<{ id: string }>(async ({ req, ctx, params }) =>
  ok(await approveLoan(ctx, params.id, await readBody(req))),
);
