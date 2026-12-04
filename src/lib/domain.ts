// Domain values and their Indonesian labels. The database enforces the same values with CHECK constraints.

export const ROLES = ["employee", "approver", "asset_admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  employee: "Karyawan",
  approver: "Atasan (penyetuju)",
  asset_admin: "Admin aset",
};

export const LOAN_STATUSES = ["pending", "approved", "rejected", "cancelled", "handed_over", "returned"] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export const LOAN_STATUS_LABEL: Record<LoanStatus, string> = {
  pending: "Menunggu persetujuan",
  approved: "Disetujui",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  handed_over: "Dipinjam",
  returned: "Dikembalikan",
};

export const ASSET_STATUSES = ["available", "on_loan", "maintenance", "retired"] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];
/** Statuses an admin may set by hand. on_loan is set only by hand-over and return. */
export const ASSET_MANUAL_STATUSES = ["available", "maintenance", "retired"] as const;

export const ASSET_STATUS_LABEL: Record<AssetStatus, string> = {
  available: "Tersedia",
  on_loan: "Dipinjam",
  maintenance: "Perbaikan",
  retired: "Tidak dipakai",
};

export const CONDITIONS = ["good", "fair", "damaged"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const CONDITION_LABEL: Record<Condition, string> = {
  good: "Baik",
  fair: "Cukup",
  damaged: "Rusak",
};

export const MAX_ITEMS_PER_LOAN = 5;

export type LoanAction = "approve" | "reject" | "cancel" | "handover" | "return";

export const LOAN_ACTION_LABEL: Record<LoanAction, string> = {
  approve: "Setujui",
  reject: "Tolak",
  cancel: "Batalkan",
  handover: "Serahkan aset",
  return: "Terima pengembalian",
};

/**
 * Which workflow actions the given user may take on a loan right now.
 * Mirrors the checks in the database workflow functions so the UI and API can show them up front.
 */
export function allowedLoanActions(
  loan: { status: string; borrower_id: string },
  user: { id: string; role: string },
): LoanAction[] {
  const actions: LoanAction[] = [];
  const isBorrower = loan.borrower_id === user.id;
  if (loan.status === "pending" && user.role === "approver" && !isBorrower) actions.push("approve", "reject");
  if ((loan.status === "pending" || loan.status === "approved") && isBorrower) actions.push("cancel");
  if (loan.status === "approved" && user.role === "asset_admin") actions.push("handover");
  if (loan.status === "handed_over" && user.role === "asset_admin") actions.push("return");
  return actions;
}

export function label<T extends string>(map: Record<T, string>, value: string | null | undefined): string {
  if (!value) return "-";
  return (map as Record<string, string>)[value] ?? value;
}
