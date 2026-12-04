import type { Metadata } from "next";
import Link from "next/link";
import { Card, formatDate, LinkButton, LoanStatusBadge, PageHeader, Table, Td } from "@/components/ui";
import { hasRole } from "@/lib/context";
import { ASSET_STATUS_LABEL, LOAN_STATUS_LABEL } from "@/lib/domain";
import { pageContext } from "@/lib/page";
import { listLoans } from "@/lib/services/loans";
import { getSummary } from "@/lib/services/reports";

export const metadata: Metadata = { title: "Dasbor" };

function Stat({ label, value, tone = "slate", href }: { label: string; value: number; tone?: "slate" | "red" | "amber" | "teal"; href?: string }) {
  const color = { slate: "text-slate-900", red: "text-red-700", amber: "text-amber-700", teal: "text-teal-700" }[tone];
  const body = (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function DashboardPage() {
  const ctx = await pageContext();
  const isStaff = hasRole(ctx, "approver", "asset_admin");
  const [summary, recent] = await Promise.all([
    getSummary(ctx),
    listLoans(
      ctx,
      {
        status: ctx.profile.role === "approver" ? "pending" : ctx.profile.role === "asset_admin" ? "approved,handed_over" : null,
        scope: isStaff ? null : "mine",
      },
      { page: 1, pageSize: 6, from: 0, to: 5 },
    ),
  ]);
  const l = summary.loans_by_status;

  const queueTitle =
    ctx.profile.role === "approver"
      ? "Menunggu keputusan Anda"
      : ctx.profile.role === "asset_admin"
        ? "Perlu serah terima atau pengembalian"
        : "Pengajuan terbaru Anda";

  return (
    <>
      <PageHeader
        title={`Halo, ${ctx.profile.full_name.split(" ")[0]}`}
        description={isStaff ? "Ringkasan peminjaman aset seluruh kantor." : "Ringkasan peminjaman Anda."}
        actions={<LinkButton href="/peminjaman/baru">Ajukan peminjaman</LinkButton>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={LOAN_STATUS_LABEL.pending} value={l.pending} tone="amber" href="/peminjaman?status=pending" />
        <Stat label={LOAN_STATUS_LABEL.approved} value={l.approved} href="/peminjaman?status=approved" />
        <Stat label="Sedang dipinjam" value={l.handed_over} tone="teal" href="/peminjaman?status=handed_over" />
        <Stat label="Terlambat dikembalikan" value={summary.overdue} tone="red" href="/peminjaman?overdue=true" />
      </div>

      {isStaff && (
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          {(Object.keys(summary.assets_by_status) as (keyof typeof summary.assets_by_status)[]).map((s) => (
            <Stat key={s} label={`Aset ${ASSET_STATUS_LABEL[s].toLowerCase()}`} value={summary.assets_by_status[s]} href={`/aset?status=${s}`} />
          ))}
        </div>
      )}

      {summary.due_soon > 0 && (
        <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          {summary.due_soon} pinjaman jatuh tempo dalam 2 hari ke depan.
        </p>
      )}

      <Card title={queueTitle} className="mt-6" actions={<Link href="/peminjaman" className="text-sm text-teal-700 hover:underline">Lihat semua</Link>}>
        <Table head={["Kode", "Peminjam", "Keperluan", "Periode", "Status"]} empty={recent.data.length === 0 && "Tidak ada yang perlu ditindaklanjuti."}>
          {recent.data.map((loan) => (
            <tr key={loan.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`/peminjaman/${loan.id}`} className="font-medium text-teal-700 hover:underline">
                  {loan.code}
                </Link>
              </Td>
              <Td>{loan.borrower_name}</Td>
              <Td className="max-w-xs truncate">{loan.purpose}</Td>
              <Td className="whitespace-nowrap">
                {formatDate(loan.start_date)} – {formatDate(loan.due_date)}
              </Td>
              <Td>
                <LoanStatusBadge status={loan.status} overdue={loan.is_overdue} />
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
