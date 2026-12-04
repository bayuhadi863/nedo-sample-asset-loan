import { hasRole, type Ctx } from "../context";
import { allowedLoanActions, CONDITIONS, LOAN_STATUSES, MAX_ITEMS_PER_LOAN } from "../domain";
import { AppError, fromDb, notFound } from "../errors";
import { requireUuid, searchTerm, validator, type Paging } from "../validation";

const LABEL = "Pengajuan peminjaman";

export type LoanQuery = {
  status?: string | null;
  /** "mine" limits approvers and admins to their own requests; employees always see only their own. */
  scope?: string | null;
  overdue?: boolean;
  borrowerId?: string | null;
  search?: string | null;
};

export async function listLoans(ctx: Ctx, query: LoanQuery, page: Paging) {
  let q = ctx.db
    .from("loans_overview")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(page.from, page.to);

  const seesAll = hasRole(ctx, "approver", "asset_admin");
  if (!seesAll || query.scope === "mine") q = q.eq("borrower_id", ctx.profile.id);
  if (seesAll && query.borrowerId) q = q.eq("borrower_id", requireUuid(query.borrowerId, "Peminjam"));
  if (query.status) {
    const statuses = query.status.split(",");
    if (!statuses.every((s) => (LOAN_STATUSES as readonly string[]).includes(s))) {
      throw new AppError("VALIDATION", `Status harus salah satu dari: ${LOAN_STATUSES.join(", ")}`);
    }
    q = q.in("status", statuses);
  }
  if (query.overdue) q = q.eq("is_overdue", true);
  const term = searchTerm(query.search);
  if (term) q = q.or(`code.ilike.%${term}%,purpose.ilike.%${term}%,borrower_name.ilike.%${term}%`);

  const { data, error, count } = await q;
  if (error) throw fromDb(error);
  return { data, total: count ?? 0 };
}

export async function getLoan(ctx: Ctx, id: string) {
  requireUuid(id, LABEL);
  const { data: loan, error } = await ctx.db.from("loans_overview").select("*").eq("id", id).maybeSingle();
  if (error) throw fromDb(error, LABEL);
  if (!loan) throw notFound(LABEL);

  const [items, events, people] = await Promise.all([
    ctx.db
      .from("loan_items")
      .select("id, asset_id, condition_out, condition_in, asset:assets(id, code, name, status, condition, category:asset_categories(name))")
      .eq("loan_id", id),
    ctx.db
      .from("loan_events")
      .select("id, from_status, to_status, note, created_at, actor:profiles(id, full_name)")
      .eq("loan_id", id)
      .order("created_at"),
    ctx.db
      .from("profiles")
      .select("id, full_name")
      .in("id", [loan.decided_by, loan.handed_over_by, loan.received_by].filter((x): x is string => !!x)),
  ]);
  if (items.error) throw fromDb(items.error);
  if (events.error) throw fromDb(events.error);
  if (people.error) throw fromDb(people.error);

  const nameOf = (pid: string | null) => people.data.find((p) => p.id === pid)?.full_name ?? null;
  return {
    ...loan,
    decided_by_name: nameOf(loan.decided_by),
    handed_over_by_name: nameOf(loan.handed_over_by),
    received_by_name: nameOf(loan.received_by),
    items: [...items.data].sort((a, b) => (a.asset?.code ?? "").localeCompare(b.asset?.code ?? "")),
    events: events.data,
    allowed_actions: allowedLoanActions(loan, ctx.profile),
  };
}

export type LoanDetail = Awaited<ReturnType<typeof getLoan>>;

export async function createLoan(ctx: Ctx, raw: Record<string, unknown>) {
  const v = validator(raw);
  const purpose = v.text("purpose", "Keperluan", { required: true, max: 300 });
  const start = v.date("start_date", "Tanggal mulai", { required: true });
  const due = v.date("due_date", "Tanggal kembali", { required: true });
  const assetIds = v.uuidList("asset_ids", "aset", { required: true, max: MAX_ITEMS_PER_LOAN });
  v.done();

  const { data: id, error } = await ctx.db.rpc("create_loan", {
    p_purpose: purpose!,
    p_start_date: start!,
    p_due_date: due!,
    p_asset_ids: assetIds!,
  });
  if (error) throw fromDb(error, LABEL);
  return getLoan(ctx, id);
}

function readNote(raw: Record<string, unknown>, required: boolean, label: string) {
  const v = validator(raw);
  const note = v.text("note", label, { required, max: 500 });
  v.done();
  return note ?? undefined;
}

export async function approveLoan(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireUuid(id, LABEL);
  const note = readNote(raw, false, "Catatan");
  const { error } = await ctx.db.rpc("approve_loan", { p_loan_id: id, p_note: note });
  if (error) throw fromDb(error, LABEL);
  return getLoan(ctx, id);
}

export async function rejectLoan(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireUuid(id, LABEL);
  const note = readNote(raw, true, "Alasan penolakan");
  const { error } = await ctx.db.rpc("reject_loan", { p_loan_id: id, p_note: note! });
  if (error) throw fromDb(error, LABEL);
  return getLoan(ctx, id);
}

export async function cancelLoan(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireUuid(id, LABEL);
  const note = readNote(raw, false, "Alasan pembatalan");
  const { error } = await ctx.db.rpc("cancel_loan", { p_loan_id: id, p_note: note });
  if (error) throw fromDb(error, LABEL);
  return getLoan(ctx, id);
}

export async function handOverLoan(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireUuid(id, LABEL);
  const note = readNote(raw, false, "Catatan");
  const { error } = await ctx.db.rpc("hand_over_loan", { p_loan_id: id, p_note: note });
  if (error) throw fromDb(error, LABEL);
  return getLoan(ctx, id);
}

/** raw.items: [{ asset_id, condition }] with one entry per borrowed asset. */
export async function returnLoan(ctx: Ctx, id: string, raw: Record<string, unknown>) {
  requireUuid(id, LABEL);
  const note = readNote(raw, false, "Catatan");
  const items = raw.items;
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("VALIDATION", "Kondisi setiap aset yang dikembalikan wajib diisi", {
      items: "Isi kondisi untuk setiap aset",
    });
  }
  const fields: Record<string, string> = {};
  const cleaned = items.map((item, i) => {
    const row = (item ?? {}) as Record<string, unknown>;
    if (typeof row.asset_id !== "string") fields[`items.${i}.asset_id`] = "ID aset wajib diisi";
    if (row.condition === undefined || row.condition === null || row.condition === "") {
      fields[`items.${i}.condition`] = "Kondisi wajib dipilih";
    } else if (!(CONDITIONS as readonly unknown[]).includes(row.condition)) {
      fields[`items.${i}.condition`] = `Kondisi harus salah satu dari: ${CONDITIONS.join(", ")}`;
    }
    return { asset_id: row.asset_id, condition: row.condition };
  });
  if (Object.keys(fields).length > 0) throw new AppError("VALIDATION", "Periksa kembali isian yang ditandai", fields);

  const { error } = await ctx.db.rpc("return_loan", { p_loan_id: id, p_items: cleaned as never, p_note: note });
  if (error) throw fromDb(error, LABEL);
  return getLoan(ctx, id);
}
