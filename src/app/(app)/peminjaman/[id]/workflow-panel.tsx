import { ActionForm, Select, SubmitButton, TextArea } from "@/components/form";
import { Card, options } from "@/components/ui";
import { CONDITION_LABEL, type LoanAction } from "@/lib/domain";
import type { LoanDetail } from "@/lib/services/loans";
import { loanWorkflowAction } from "../actions";

/** Buttons for the next workflow step. Only the actions the user may take right now are shown. */
export function WorkflowPanel({ loan }: { loan: LoanDetail }) {
  const can = (a: LoanAction) => loan.allowed_actions.includes(a);
  const action = loanWorkflowAction.bind(null, loan.id);

  if (can("approve") || can("reject")) {
    return (
      <Card title="Keputusan atasan">
        <ActionForm action={action}>
          <TextArea name="note" label="Catatan" hint="Wajib diisi bila menolak" rows={2} />
          <div className="flex gap-2">
            <SubmitButton name="decision" value="approve" pendingText="Memproses...">
              Setujui
            </SubmitButton>
            <SubmitButton name="decision" value="reject" variant="danger" pendingText="Memproses...">
              Tolak
            </SubmitButton>
          </div>
        </ActionForm>
      </Card>
    );
  }
  if (can("handover")) {
    return (
      <Card title="Serah terima">
        <p className="mb-3 text-sm text-slate-600">Serahkan aset setelah peminjam datang. Kondisi aset saat keluar dicatat otomatis.</p>
        <ActionForm action={action}>
          <TextArea name="note" label="Catatan serah terima" rows={2} />
          <SubmitButton name="decision" value="handover" pendingText="Memproses...">
            Serahkan aset
          </SubmitButton>
        </ActionForm>
        {loan.allowed_actions.includes("cancel") && <CancelForm loanId={loan.id} />}
      </Card>
    );
  }
  if (can("return")) {
    return (
      <Card title="Terima pengembalian">
        <ActionForm action={action}>
          {loan.items.map((item) => (
            <Select
              key={item.id}
              name={`condition_${item.asset_id}`}
              label={`Kondisi ${item.asset?.code ?? ""} saat kembali`}
              placeholder="Pilih kondisi"
              options={options(CONDITION_LABEL)}
              hint="Aset rusak otomatis masuk status perbaikan"
              required
            />
          ))}
          <TextArea name="note" label="Catatan pengembalian" rows={2} />
          <SubmitButton name="decision" value="return" pendingText="Memproses...">
            Terima pengembalian
          </SubmitButton>
        </ActionForm>
      </Card>
    );
  }
  if (can("cancel")) {
    return (
      <Card title="Batalkan pengajuan">
        <CancelForm loanId={loan.id} />
      </Card>
    );
  }
  return null;
}

function CancelForm({ loanId }: { loanId: string }) {
  return (
    <ActionForm action={loanWorkflowAction.bind(null, loanId)} className="mt-4 space-y-3">
      <TextArea name="note" label="Alasan pembatalan" rows={2} />
      <SubmitButton name="decision" value="cancel" variant="secondary" pendingText="Membatalkan...">
        Batalkan pengajuan
      </SubmitButton>
    </ActionForm>
  );
}
