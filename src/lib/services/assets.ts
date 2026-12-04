import { requireRole, type Ctx } from "../context";
import { ASSET_MANUAL_STATUSES, ASSET_STATUSES, CONDITIONS } from "../domain";
import { AppError, fromDb } from "../errors";
import type { Database } from "../database.types";
import { requireUuid, searchTerm, validator, type Paging } from "../validation";

type AssetUpdate = Database["public"]["Tables"]["assets"]["Update"];

const CODE_PATTERN = /^[A-Z0-9-]{3,20}$/;
const LABEL = "Aset";
const SELECT = "*, category:asset_categories(id, code, name, max_loan_days), location:locations(id, code, name)";

export type AssetQuery = {
  search?: string | null;
  categoryId?: string | null;
  locationId?: string | null;
  status?: string | null;
};

function readAsset(raw: Record<string, unknown>, partial: boolean) {
  const v = validator(raw);
  const read = (name: string) => !partial || v.has(name);
  const input: Record<string, unknown> = {};
  if (read("code")) {
    input.code = v.text("code", "Kode aset", {
      required: true,
      pattern: CODE_PATTERN,
      patternHint: "Kode aset 3-20 karakter huruf besar, angka, atau tanda hubung (contoh LAP-005)",
    });
  }
  if (read("name")) input.name = v.text("name", "Nama aset", { required: true, max: 120 });
  if (read("category_id")) input.category_id = v.uuid("category_id", "Kategori", { required: true });
  if (read("location_id")) input.location_id = v.uuid("location_id", "Lokasi", { required: true });
  if (read("serial_number")) input.serial_number = v.text("serial_number", "Nomor seri", { max: 60 });
  if (read("condition")) {
    // Optional on create (defaults to good); when sent on update it must be a valid value.
    input.condition = v.oneOf("condition", "Kondisi", CONDITIONS, { required: partial }) ?? (partial ? undefined : "good");
  }
  if (read("status")) {
    if (raw.status === "on_loan") {
      v.fields.status = 'Status "dipinjam" hanya diatur lewat serah terima peminjaman';
    } else {
      input.status = v.oneOf("status", "Status", ASSET_MANUAL_STATUSES, { required: partial }) ?? (partial ? undefined : "available");
    }
  }
  if (read("notes")) input.notes = v.text("notes", "Catatan", { max: 500 });
  v.done();
  for (const key of Object.keys(input)) if (input[key] === undefined) delete input[key];
  return input;
}

export async function listAssets(ctx: Ctx, query: AssetQuery, page: Paging) {
  let q = ctx.db.from("assets").select(SELECT, { count: "exact" }).order("code").range(page.from, page.to);
  const term = searchTerm(query.search);
  if (term) q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%,serial_number.ilike.%${term}%`);
  if (query.categoryId) q = q.eq("category_id", requireUuid(query.categoryId, "Kategori"));
  if (query.locationId) q = q.eq("location_id", requireUuid(query.locationId, "Lokasi"));
  if (query.status) {
    if (!(ASSET_STATUSES as readonly string[]).includes(query.status)) {
      throw new AppError("VALIDATION", `Status harus salah satu dari: ${ASSET_STATUSES.join(", ")}`);
    }
    q = q.eq("status", query.status);
  }
  const { data, error, count } = await q;
  if (error) throw fromDb(error);
  return { data, total: count ?? 0 };
}

/** Assets a borrower can pick in a new request: everything except maintenance and retired. */
export async function listBookableAssets(ctx: Ctx) {
  const { data, error } = await ctx.db
    .from("assets")
    .select(SELECT)
    .in("status", ["available", "on_loan"])
    .order("code");
  if (error) throw fromDb(error);
  return data;
}

export async function getAsset(ctx: Ctx, id: string) {
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("assets").select(SELECT).eq("id", id).single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

/** Upcoming and ongoing bookings of an asset (loan code and dates only). */
export async function getAssetBookings(ctx: Ctx, id: string) {
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.rpc("asset_bookings", { p_asset_id: id });
  if (error) throw fromDb(error, LABEL);
  return data;
}

/** Loan history of an asset that the caller is allowed to see (own loans for employees). */
export async function getAssetLoanHistory(ctx: Ctx, id: string) {
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db
    .from("loan_items")
    .select("condition_out, condition_in, loan:loans(id, code, status, start_date, due_date, returned_at, borrower:profiles!loans_borrower_id_fkey(full_name))")
    .eq("asset_id", id);
  if (error) throw fromDb(error);
  return data
    .filter((row) => row.loan)
    .sort((a, b) => (b.loan!.start_date ?? "").localeCompare(a.loan!.start_date ?? ""));
}

/**
 * Whether an asset can be booked for a period. The database checks the same rules again on submit.
 */
export async function checkAvailability(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  const v = validator(raw);
  const start = v.date("start_date", "Tanggal mulai", { required: true });
  const due = v.date("due_date", "Tanggal kembali", { required: true });
  v.done();
  if (due! < start!) throw new AppError("INVALID_PERIOD", "Tanggal kembali tidak boleh sebelum tanggal mulai");

  const asset = await getAsset(ctx, id);
  const bookings = await getAssetBookings(ctx, id);
  const days = Math.round((Date.parse(due!) - Date.parse(start!)) / 86_400_000) + 1;
  const conflicts = bookings.filter((b) => b.start_date <= due! && b.due_date >= start!);
  const reasons: string[] = [];
  if (asset.status === "maintenance" || asset.status === "retired") reasons.push("ASSET_UNAVAILABLE");
  if (asset.category && days > asset.category.max_loan_days) reasons.push("PERIOD_TOO_LONG");
  if (conflicts.length > 0) reasons.push("ASSET_BOOKED");
  return {
    asset_id: asset.id,
    start_date: start,
    due_date: due,
    days,
    max_loan_days: asset.category?.max_loan_days ?? null,
    available: reasons.length === 0,
    reasons,
    conflicts,
  };
}

export async function createAsset(ctx: Ctx, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  const input = readAsset(raw, false);
  const { data, error } = await ctx.db
    .from("assets")
    .insert(input as { code: string; name: string; category_id: string; location_id: string })
    .select(SELECT)
    .single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function updateAsset(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const input = readAsset(raw, true);
  if (Object.keys(input).length === 0) return getAsset(ctx, id);
  const { data, error } = await ctx.db.from("assets").update(input as AssetUpdate).eq("id", id).select(SELECT).single();
  if (error) throw fromDb(error, LABEL);
  return data;
}

export async function deleteAsset(ctx: Ctx, id: string) {
  requireRole(ctx, ["asset_admin"]);
  requireUuid(id, LABEL);
  const { data, error } = await ctx.db.from("assets").delete().eq("id", id).select("id").single();
  if (error) {
    if (error.code === "23503") {
      throw new AppError("IN_USE", "Aset sudah punya riwayat peminjaman. Ubah statusnya menjadi \"tidak dipakai\" alih-alih menghapus");
    }
    throw fromDb(error, LABEL);
  }
  return data;
}
