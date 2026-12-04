import type { Metadata } from "next";
import Link from "next/link";
import { Card, FilterBar, FilterSelect, FilterText, formatDate, LoanStatusBadge, PageHeader, Table, Td } from "@/components/ui";
import { orNotFound, pageContextFor, toQuery } from "@/lib/page";
import { listLoans } from "@/lib/services/loans";
import { getOverdueLoans, getTopAssets } from "@/lib/services/reports";
import { listPeople } from "@/lib/services/users";

export const metadata: Metadata = { title: "Laporan" };

export default async function ReportsPage({ searchParams }: PageProps<"/laporan">) {
  const ctx = await pageContextFor(["approver", "asset_admin"]);
  const q = toQuery(await searchParams);
  const borrower = q.get("borrower_id");
  const [overdue, top, people, history] = await Promise.all([
    getOverdueLoans(ctx),
    orNotFound(getTopAssets(ctx, { from: q.get("from"), to: q.get("to"), limit: 10 })),
    listPeople(ctx),
    borrower ? orNotFound(listLoans(ctx, { borrowerId: borrower }, { page: 1, pageSize: 50, from: 0, to: 49 })) : null,
  ]);

  return (
    <>
      <PageHeader title="Laporan" description="Keterlambatan, aset yang paling sering dipinjam, dan riwayat per karyawan." />

      <Card title={`Terlambat dikembalikan (${overdue.length})`}>
        <Table head={["Kode", "Peminjam", "Tanggal kembali", "Terlambat"]} empty={overdue.length === 0 && "Tidak ada pinjaman yang terlambat."}>
          {overdue.map((l) => (
            <tr key={l.id}>
              <Td>
                <Link href={`/peminjaman/${l.id}`} className="font-medium text-teal-700 hover:underline">
                  {l.code}
                </Link>
              </Td>
              <Td>{l.borrower_name}</Td>
              <Td>{formatDate(l.due_date)}</Td>
              <Td className="font-medium text-red-700">{l.days_late} hari</Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Aset paling sering dipinjam" className="mt-6">
        <FilterBar resetHref="/laporan">
          <FilterText name="from" label="Mulai dari" type="date" defaultValue={q.get("from") ?? ""} />
          <FilterText name="to" label="Sampai" type="date" defaultValue={q.get("to") ?? ""} />
          {borrower && <input type="hidden" name="borrower_id" value={borrower} />}
        </FilterBar>
        <Table head={["Kode", "Nama", "Kategori", "Jumlah dipinjam"]} empty={top.length === 0 && "Belum ada peminjaman pada periode ini."}>
          {top.map((a) => (
            <tr key={a.asset_id}>
              <Td>
                <Link href={`/aset/${a.asset_id}`} className="font-medium text-teal-700 hover:underline">
                  {a.code}
                </Link>
              </Td>
              <Td>{a.name}</Td>
              <Td>{a.category_name}</Td>
              <Td className="tabular-nums">{a.loan_count}</Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Riwayat per karyawan" className="mt-6">
        <FilterBar resetHref="/laporan">
          <FilterSelect
            name="borrower_id"
            label="Karyawan"
            defaultValue={borrower ?? ""}
            options={people.map((p) => ({ value: p.id, label: p.department ? `${p.full_name} · ${p.department}` : p.full_name }))}
          />
        </FilterBar>
        {history ? (
          <Table head={["Kode", "Keperluan", "Periode", "Status"]} empty={history.data.length === 0 && "Karyawan ini belum pernah meminjam."}>
            {history.data.map((l) => (
              <tr key={l.id}>
                <Td>
                  <Link href={`/peminjaman/${l.id}`} className="font-medium text-teal-700 hover:underline">
                    {l.code}
                  </Link>
                </Td>
                <Td>{l.purpose}</Td>
                <Td className="whitespace-nowrap">
                  {formatDate(l.start_date)} – {formatDate(l.due_date)}
                </Td>
                <Td>
                  <LoanStatusBadge status={l.status} overdue={l.is_overdue} />
                  {l.returned_late && <p className="text-xs text-red-700">kembali terlambat {l.days_late} hari</p>}
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className="text-sm text-slate-600">Pilih karyawan untuk melihat riwayatnya.</p>
        )}
      </Card>
    </>
  );
}
