import { list, paging, route } from "@/lib/http";
import { listUsers } from "@/lib/services/users";

/** GET /api/v1/users?search=&role=&active=true|false&page=&pageSize= — asset admin only. */
export const GET = route(async ({ ctx, query }) => {
  const page = paging(query);
  const active = query.get("active");
  const result = await listUsers(
    ctx,
    { search: query.get("search"), role: query.get("role"), active: active === null ? null : active === "true" },
    page,
  );
  return list(result.data, result.total, page);
});
