import { hasRole, requireRole, type Ctx } from "../context";
import { ASSET_STATUSES, LOAN_STATUSES } from "../domain";
import { AppError, fromDb } from "../errors";
import { validator } from "../validation";

function countBy<T extends string>(keys: readonly T[], values: string[]): Record<T, number> {
  const result = Object.fromEntries(keys.map((k) => [k, 0])) as Record<T, number>;
  for (const value of values) if (value in result) result[value as T] += 1;
  return result;
}

/** Date in Jakarta office time (YYYY-MM-DD), matching the database timezone. */
function isoDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

/**
 * Dashboard numbers. Approvers and admins see the whole office; employees see their own loans.
 */
export async function getSummary(ctx: Ctx) {
  const seesAll = hasRole(ctx, "approver", "asset_admin");
  let loansQuery = ctx.db.from("loans_overview").select("status, is_overdue, due_date");
  if (!seesAll) loansQuery = loansQuery.eq("borrower_id", ctx.profile.id);

  const [assets, loans] = await Promise.all([ctx.db.from("assets").select("status"), loansQuery]);
  if (assets.error) throw fromDb(assets.error);
  if (loans.error) throw fromDb(loans.error);

  const soon = isoDate(2);
  const today = isoDate(0);
  return {
    scope: seesAll ? "all" : "mine",
    assets_by_status: countBy(ASSET_STATUSES, assets.data.map((a) => a.status)),
    loans_by_status: countBy(LOAN_STATUSES, loans.data.map((l) => l.status)),
    overdue: loans.data.filter((l) => l.is_overdue).length,
    due_soon: loans.data.filter((l) => l.status === "handed_over" && l.due_date >= today && l.due_date <= soon).length,
  };
}

export async function getOverdueLoans(ctx: Ctx) {
  requireRole(ctx, ["approver", "asset_admin"]);
  const { data, error } = await ctx.db
    .from("loans_overview")
    .select("*")
    .eq("is_overdue", true)
    .order("due_date");
  if (error) throw fromDb(error);
  return data;
}

export async function getTopAssets(ctx: Ctx, raw: Record<string, unknown>) {
  requireRole(ctx, ["approver", "asset_admin"]);
  const v = validator(raw);
  const from = v.date("from", "Tanggal awal");
  const to = v.date("to", "Tanggal akhir");
  const limit = v.int("limit", "Jumlah baris", { min: 1, max: 50 });
  v.done();
  if (from && to && to < from) throw new AppError("INVALID_PERIOD", "Tanggal akhir tidak boleh sebelum tanggal awal");

  const { data, error } = await ctx.db.rpc("report_top_assets", {
    p_from: from ?? null,
    p_to: to ?? null,
    p_limit: limit ?? 10,
  });
  if (error) throw fromDb(error);
  return data;
}
