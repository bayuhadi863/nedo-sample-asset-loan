import { requireRole, type Ctx } from "../context";
import { fromDb } from "../errors";
import { requireUuid, searchTerm, validator } from "../validation";

const CODE_PATTERN = /^[A-Z0-9-]{2,10}$/;
const LABEL = "Kategori aset";

function readCategory(raw: Record<string, unknown>, partial: boolean) {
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
  if (read("max_loan_days")) {
    input.max_loan_days = v.int("max_loan_days", "Lama pinjam maksimal", { required: true, min: 1, max: 90 });
  }
  v.done();
  return input as { code?: string; name?: string; description?: string | null; max_loan_days?: number };
}

export async function listCategories(ctx: Ctx, query: { search?: string | null } = {}) {
  let q = ctx.db.from("asset_categories").select("*, assets(count)").order("code");
  const term = searchTerm(query.search);
  if (term) q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
  const { data, error } = await q;
  if (error) throw fromDb(error);
  return data.map(({ assets, ...row }) => ({ ...row, asset_count: assets[0]?.count ?? 0 }));
}

export async function getCategory(ctx: Ctx, id: string) {
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("asset_categories").select("*").eq("id", id).single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function createCategory(ctx: Ctx, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  const input = readCategory(raw, false);
  const { data, error } = await ctx.db
    .from("asset_categories")
    .insert({ code: input.code!, name: input.name!, description: input.description, max_loan_days: input.max_loan_days })
    .select()
    .single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function updateCategory(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const input = readCategory(raw, true);
  if (Object.keys(input).length === 0) return getCategory(ctx, id);
  const { data, error } = await ctx.db.from("asset_categories").update(input).eq("id", id).select().single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function deleteCategory(ctx: Ctx, id: string) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("asset_categories").delete().eq("id", id).select("id").single();
  if (error) throw fromDb(error, LABEL);
  return data;
}
