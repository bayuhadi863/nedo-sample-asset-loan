import { requireRole, type Ctx } from "../context";
import { fromDb } from "../errors";
import { requireUuid, searchTerm, validator } from "../validation";

const CODE_PATTERN = /^[A-Z0-9-]{2,10}$/;
const LABEL = "Lokasi";

function readLocation(raw: Record<string, unknown>, partial: boolean) {
  const v = validator(raw);
  const read = (name: string) => !partial || v.has(name);
  const input: Record<string, unknown> = {};
  if (read("code")) {
    input.code = v.text("code", "Kode", {
      required: true,
      pattern: CODE_PATTERN,
      patternHint: "Kode 2-10 karakter huruf besar, angka, atau tanda hubung",
    });
  }
  if (read("name")) input.name = v.text("name", "Nama", { required: true, max: 80 });
  if (read("description")) input.description = v.text("description", "Deskripsi", { max: 500 });
  v.done();
  return input as { code?: string; name?: string; description?: string | null };
}

export async function listLocations(ctx: Ctx, query: { search?: string | null } = {}) {
  let q = ctx.db.from("locations").select("*, assets(count)").order("code");
  const term = searchTerm(query.search);
  if (term) q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
  const { data, error } = await q;
  if (error) throw fromDb(error);
  return data.map(({ assets, ...row }) => ({ ...row, asset_count: assets[0]?.count ?? 0 }));
}

export async function getLocation(ctx: Ctx, id: string) {
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("locations").select("*").eq("id", id).single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function createLocation(ctx: Ctx, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  const input = readLocation(raw, false);
  const { data, error } = await ctx.db
    .from("locations")
    .insert({ code: input.code!, name: input.name!, description: input.description })
    .select()
    .single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function updateLocation(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const input = readLocation(raw, true);
  if (Object.keys(input).length === 0) return getLocation(ctx, id);
  const { data, error } = await ctx.db.from("locations").update(input).eq("id", id).select().single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function deleteLocation(ctx: Ctx, id: string) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("locations").delete().eq("id", id).select("id").single();
  if (error) throw fromDb(error, LABEL);
  return data;
}
