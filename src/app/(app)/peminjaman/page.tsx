import type { Metadata } from "next";
import Link from "next/link";
import {
  FilterBar,
  FilterSelect,
  FilterText,
  formatDate,
  LinkButton,
  LoanStatusBadge,
  options,
  PageHeader,
  Pagination,
  Table,
  Td,
} from "@/components/ui";
import { hasRole } from "@/lib/context";
import { LOAN_STATUS_LABEL } from "@/lib/domain";
import { orNotFound, pageContext, toQuery } from "@/lib/page";
import { listLoans } from "@/lib/services/loans";
import { paging } from "@/lib/validation";

export const metadata: Metadata = { title: "Peminjaman" };

export default async function LoansPage({ searchParams }: PageProps<"/peminjaman">) {
  const ctx = await pageContext();
  const q = toQuery(await searchParams);
  const page = paging(q);
  const isStaff = hasRole(ctx, "approver", "asset_admin");
  const result = await orNotFound(
    listLoans(
      ctx,
      { status: q.get("status"), scope: q.get("scope"), overdue: q.get("overdue") === "true", search: q.get("search") },
      page,
    ),
  );

  return (
    <>
      <PageHeader
        title={isStaff ? "Peminjaman" : "Peminjaman saya"}
        description={isStaff ? "Semua pengajuan peminjaman di kantor." : "Pengajuan yang pernah Anda buat."}
        actions={<LinkButton href="/peminjaman/baru">Ajukan peminjaman</LinkButton>}
      />
      <FilterBar resetHref="/peminjaman">
        <FilterText name="search" label="Cari" defaultValue={q.get("search") ?? ""} placeholder={isStaff ? "Kode, keperluan, peminjam" : "Kode atau keperluan"} />
        <FilterSelect name="status" label="Status" defaultValue={q.get("status") ?? ""} options={options(LOAN_STATUS_LABEL)} />
        <FilterSelect name="overdue" label="Keterlambatan" defaultValue={q.get("overdue") ?? ""} options={[{ value: "true", label: "Hanya yang terlambat" }]} />
        {isStaff && <FilterSelect name="scope" label="Pengaju" defaultValue={q.get("scope") ?? ""} options={[{ value: "mine", label: "Hanya milik saya" }]} />}
      </FilterBar>
      <Table
        head={["Kode", ...(isStaff ? ["Peminjam"] : []), "Keperluan", "Aset", "Periode", "Status"]}
        empty={result.data.length === 0 && "Belum ada pengajuan yang cocok."}
      >
        {result.data.map((loan) => (
          <tr key={loan.id} className="hover:bg-slate-50">
            <Td>
              <Link href={`/peminjaman/${loan.id}`} className="font-medium text-teal-700 hover:underline">
                {loan.code}
              </Link>
            </Td>
            {isStaff && (
              <Td>
                {loan.borrower_name}
                {loan.borrower_department && <p className="text-xs text-slate-500">{loan.borrower_department}</p>}
              </Td>
            )}
            <Td className="max-w-xs">{loan.purpose}</Td>
            <Td className="tabular-nums">{loan.item_count}</Td>
            <Td className="whitespace-nowrap">
              {formatDate(loan.start_date)} – {formatDate(loan.due_date)}
              {loan.days_late > 0 && <p className="text-xs text-red-700">terlambat {loan.days_late} hari</p>}
            </Td>
            <Td>
              <LoanStatusBadge status={loan.status} overdue={loan.is_overdue} />
            </Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page.page} pageSize={page.pageSize} total={result.total} basePath="/peminjaman" params={Object.fromEntries(q)} />
    </>
  );
}
