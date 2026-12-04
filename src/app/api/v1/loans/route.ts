import { list, ok, paging, readBody, route } from "@/lib/http";
import { createLoan, listLoans } from "@/lib/services/loans";

/**
 * GET /api/v1/loans?status=pending,approved&scope=mine&overdue=true&borrower_id=&search=&page=&pageSize=
 * Employees always get their own loans; approvers and asset admins get everyone's unless scope=mine.
 */
export const GET = route(async ({ ctx, query }) => {
  const page = paging(query);
  const result = await listLoans(
    ctx,
    {
      status: query.get("status"),
      scope: query.get("scope"),
      overdue: query.get("overdue") === "true",
      borrowerId: query.get("borrower_id"),
      search: query.get("search"),
    },
    page,
  );
  return list(result.data, result.total, page);
});

/** POST /api/v1/loans — submit a request: { purpose, start_date, due_date, asset_ids: [uuid] }. */
export const POST = route(async ({ req, ctx }) => ok(await createLoan(ctx, await readBody(req)), 201));
