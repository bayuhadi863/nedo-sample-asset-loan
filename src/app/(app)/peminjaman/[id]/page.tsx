import type { Metadata } from "next";
import Link from "next/link";
import {
  AssetStatusBadge,
  Card,
  ConditionBadge,
  DescriptionList,
  formatDate,
  formatDateTime,
  LoanStatusBadge,
  PageHeader,
  Table,
  Td,
} from "@/components/ui";
import { LOAN_STATUS_LABEL, label } from "@/lib/domain";
import { orNotFound, pageContext, toQuery } from "@/lib/page";
import { getLoan } from "@/lib/services/loans";
import { WorkflowPanel } from "./workflow-panel";

export const metadata: Metadata = { title: "Detail peminjaman" };

export default async function LoanDetailPage({ params, searchParams }: PageProps<"/peminjaman/[id]">) {
  const { id } = await params;
  const q = toQuery(await searchParams);
  const ctx = await pageContext();
  const loan = await orNotFound(getLoan(ctx, id));

  return (
    <>
      <PageHeader title={`Peminjaman ${loan.code}`} description={loan.purpose} actions={<LoanStatusBadge status={loan.status} overdue={loan.is_overdue} />} />
      {q.get("baru") && (
        <p className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          Pengajuan terkirim dan menunggu persetujuan atasan.
        </p>
      )}
      {loan.is_overdue && (
        <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          Pinjaman ini terlambat {loan.days_late} hari dari tanggal kembali.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Data pengajuan">
            <DescriptionList
              items={[
                ["Peminjam", `${loan.borrower_name}${loan.borrower_department ? ` · ${loan.borrower_department}` : ""}`],
                ["Diajukan", formatDateTime(loan.created_at)],
                ["Tanggal mulai", formatDate(loan.start_date)],
                ["Tanggal kembali", formatDate(loan.due_date)],
                ["Diputuskan oleh", loan.decided_by_name ? `${loan.decided_by_name}, ${formatDateTime(loan.decided_at)}` : "-"],
                ["Catatan keputusan", loan.decision_note ?? "-"],
                ["Diserahkan oleh", loan.handed_over_by_name ? `${loan.handed_over_by_name}, ${formatDateTime(loan.handed_over_at)}` : "-"],
                ["Diterima kembali oleh", loan.received_by_name ? `${loan.received_by_name}, ${formatDateTime(loan.returned_at)}` : "-"],
                ...(loan.returned_late ? ([["Keterlambatan", `${loan.days_late} hari`]] as [string, string][]) : []),
                ...(loan.return_note ? ([["Catatan pengembalian", loan.return_note]] as [string, string][]) : []),
              ]}
            />
          </Card>
          <Card title="Aset">
            <Table head={["Kode", "Nama", "Kategori", "Status sekarang", "Kondisi keluar", "Kondisi kembali"]}>
              {loan.items.map((item) => (
                <tr key={item.id}>
                  <Td>
                    <Link href={`/aset/${item.asset_id}`} className="font-medium text-teal-700 hover:underline">
                      {item.asset?.code}
                    </Link>
                  </Td>
                  <Td>{item.asset?.name}</Td>
                  <Td>{item.asset?.category?.name}</Td>
                  <Td>{item.asset && <AssetStatusBadge status={item.asset.status} />}</Td>
                  <Td>
                    <ConditionBadge condition={item.condition_out} />
                  </Td>
                  <Td>
                    <ConditionBadge condition={item.condition_in} />
                  </Td>
                </tr>
              ))}
            </Table>
          </Card>
        </div>
        <div className="space-y-6">
          <WorkflowPanel loan={loan} />
          <Card title="Riwayat">
            <ol className="relative space-y-4 border-l border-slate-200 pl-4">
              {loan.events.map((e) => (
                <li key={e.id} className="text-sm">
                  <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-white bg-teal-600" />
                  <p className="font-medium text-slate-900">{label(LOAN_STATUS_LABEL, e.to_status)}</p>
                  <p className="text-xs text-slate-500">
                    {e.actor?.full_name ?? "Sistem"} · {formatDateTime(e.created_at)}
                  </p>
                  {e.note && <p className="mt-1 text-slate-700">{e.note}</p>}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
