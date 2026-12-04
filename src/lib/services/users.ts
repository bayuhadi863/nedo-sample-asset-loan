import { requireRole, type Ctx } from "../context";
import { ROLES } from "../domain";
import { AppError, fromDb } from "../errors";
import type { Database } from "../database.types";
import { requireUuid, searchTerm, validator, type Paging } from "../validation";

type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

const LABEL = "Pengguna";

export async function listUsers(
  ctx: Ctx,
  query: { search?: string | null; role?: string | null; active?: boolean | null },
  page: Paging,
) {
  requireRole(ctx, ["asset_admin"]);
  let q = ctx.db.from("profiles").select("*", { count: "exact" }).order("full_name").range(page.from, page.to);
  const term = searchTerm(query.search);
  if (term) q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,employee_no.ilike.%${term}%`);
  if (query.role) {
    if (!(ROLES as readonly string[]).includes(query.role)) {
      throw new AppError("VALIDATION", `Peran harus salah satu dari: ${ROLES.join(", ")}`);
    }
    q = q.eq("role", query.role);
  }
  if (query.active !== null && query.active !== undefined) q = q.eq("is_active", query.active);
  const { data, error, count } = await q;
  if (error) throw fromDb(error);
  return { data, total: count ?? 0 };
}

/** Simple id + name list used to filter reports by borrower. */
export async function listPeople(ctx: Ctx) {
  requireRole(ctx, ["approver", "asset_admin"]);
  const { data, error } = await ctx.db.from("profiles").select("id, full_name, department").order("full_name");
  if (error) throw fromDb(error);
  return data;
}

export async function getUser(ctx: Ctx, id: string) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("profiles").select("*").eq("id", id).single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

function readProfileFields(v: ReturnType<typeof validator>, input: Record<string, unknown>) {
  if (v.has("full_name")) input.full_name = v.text("full_name", "Nama lengkap", { required: true, max: 100 });
  if (v.has("department")) input.department = v.text("department", "Departemen", { max: 80 });
}

/** Admin changes another user's data, role, or active flag. */
export async function updateUser(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const v = validator(raw);
  const input: Record<string, unknown> = {};
  readProfileFields(v, input);
  if (v.has("employee_no")) input.employee_no = v.text("employee_no", "Nomor karyawan", { max: 20 });
  if (v.has("role")) input.role = v.oneOf("role", "Peran", ROLES, { required: true });
  if (v.has("is_active")) input.is_active = v.bool("is_active", "Status aktif", { required: true });
  v.done();

  if (id === ctx.profile.id && (input.is_active === false || (input.role && input.role !== ctx.profile.role))) {
    throw new AppError("SELF_CHANGE", "Anda tidak bisa menonaktifkan atau mengubah peran akun sendiri");
  }
  if (Object.keys(input).length === 0) return getUser(ctx, id);

  const { data, error } = await ctx.db.from("profiles").update(input as ProfileUpdate).eq("id", id).select().single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function getMe(ctx: Ctx) {
  return ctx.profile;
}

/** Any user edits their own name and department. Role and active flag stay with the admin. */
export async function updateMe(ctx: Ctx, raw: Record<string, unknown>) {
  const v = validator(raw);
  const input: Record<string, unknown> = {};
  readProfileFields(v, input);
  for (const locked of ["role", "is_active", "employee_no", "email"]) {
    if (v.has(locked)) v.fields[locked] = "Kolom ini hanya bisa diubah admin aset";
  }
  v.done();
  if (Object.keys(input).length === 0) return ctx.profile;
  const { data, error } = await ctx.db.from("profiles").update(input as ProfileUpdate).eq("id", ctx.profile.id).select().single();
  if (error) throw fromDb(error, LABEL);
  return data;
}
