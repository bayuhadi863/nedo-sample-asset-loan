"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failure, formToObject, type ActionState } from "@/lib/actions";
import { LOAN_ACTION_LABEL, type LoanAction } from "@/lib/domain";
import { AppError } from "@/lib/errors";
import { pageContext } from "@/lib/page";
import { approveLoan, cancelLoan, createLoan, getLoan, handOverLoan, rejectLoan, returnLoan } from "@/lib/services/loans";

export async function createLoanAction(_: ActionState, form: FormData): Promise<ActionState> {
  let id: string;
  try {
    const loan = await createLoan(await pageContext(), formToObject(form, ["asset_ids"]));
    id = loan.id;
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/peminjaman");
  redirect(`/peminjaman/${id}?baru=1`);
}

const DONE: Record<LoanAction, string> = {
  approve: "Pengajuan disetujui.",
  reject: "Pengajuan ditolak.",
  cancel: "Pengajuan dibatalkan.",
  handover: "Aset sudah diserahkan ke peminjam.",
  return: "Pengembalian dicatat.",
};

/** One action for every workflow button; the pressed button sends its name in "decision". */
export async function loanWorkflowAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const decision = form.get("decision") as LoanAction | null;
  try {
    const ctx = await pageContext();
    const note = { note: form.get("note") };
    switch (decision) {
      case "approve":
        await approveLoan(ctx, id, note);
        break;
      case "reject":
        await rejectLoan(ctx, id, note);
        break;
      case "cancel":
        await cancelLoan(ctx, id, note);
        break;
      case "handover":
        await handOverLoan(ctx, id, note);
        break;
      case "return": {
        const loan = await getLoan(ctx, id);
        const items = loan.items.map((item) => ({ asset_id: item.asset_id, condition: form.get(`condition_${item.asset_id}`) }));
        try {
          await returnLoan(ctx, id, { items, note: form.get("note") });
        } catch (error) {
          // Point item errors at the matching select on the form.
          if (error instanceof AppError && error.fields) {
            const fields: Record<string, string> = {};
            for (const [key, message] of Object.entries(error.fields)) {
              const m = /^items\.(\d+)\.condition$/.exec(key);
              fields[m ? `condition_${loan.items[Number(m[1])].asset_id}` : key] = message;
            }
            throw new AppError(error.code, error.message, fields);
          }
          throw error;
        }
        break;
      }
      default:
        throw new AppError("VALIDATION", "Tindakan tidak dikenal");
    }
  } catch (error) {
    return failure(error, form);
  }
  revalidatePath("/peminjaman");
  revalidatePath(`/peminjaman/${id}`);
  return { ok: true, message: DONE[decision!] ?? `${LOAN_ACTION_LABEL[decision!]} berhasil.` };
}
