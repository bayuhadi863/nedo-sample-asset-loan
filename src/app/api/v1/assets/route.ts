import { list, ok, paging, readBody, route } from "@/lib/http";
import { createAsset, listAssets } from "@/lib/services/assets";

/** GET /api/v1/assets?search=&category_id=&location_id=&status=&page=&pageSize= */
export const GET = route(async ({ ctx, query }) => {
  const page = paging(query);
  const result = await listAssets(
    ctx,
    {
      search: query.get("search"),
      categoryId: query.get("category_id"),
      locationId: query.get("location_id"),
      status: query.get("status"),
    },
    page,
  );
  return list(result.data, result.total, page);
});

/** POST /api/v1/assets — asset admin only. */
export const POST = route(async ({ req, ctx }) => ok(await createAsset(ctx, await readBody(req)), 201));
