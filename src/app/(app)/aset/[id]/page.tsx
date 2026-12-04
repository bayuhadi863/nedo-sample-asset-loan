import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, ConfirmButton } from "@/components/form";
import {
  AssetStatusBadge,
  Card,
  ConditionBadge,
  DescriptionList,
  formatDate,
  LinkButton,
  LoanStatusBadge,
  PageHeader,
  Table,
  Td,
} from "@/components/ui";
import { hasRole } from "@/lib/context";
import { orNotFound, pageContext } from "@/lib/page";
import { getAsset, getAssetBookings, getAssetLoanHistory } from "@/lib/services/assets";
import { deleteAssetAction } from "../actions";

export const metadata: Metadata = { title: "Detail aset" };

export default async function AssetDetailPage({ params }: PageProps<"/aset/[id]">) {
  const { id } = await params;
  const ctx = await pageContext();
  const [asset, bookings, history] = await Promise.all([
    orNotFound(getAsset(ctx, id)),
    orNotFound(getAssetBookings(ctx, id)),
    orNotFound(getAssetLoanHistory(ctx, id)),
  ]);
  const isAdmin = hasRole(ctx, "asset_admin");

  return (
    <>
      <PageHeader
        title={`${asset.code} · ${asset.name}`}
        actions={
          isAdmin ? (
            <>
              <LinkButton href={`/aset/${id}/ubah`} variant="secondary">
                Ubah
              </LinkButton>
              <ActionForm action={deleteAssetAction.bind(null, id)} className="contents">
                <ConfirmButton message={`Hapus aset ${asset.code}? Tindakan ini tidak bisa dibatalkan.`}>Hapus</ConfirmButton>
              </ActionForm>
            </>
          ) : undefined
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Data aset" className="lg:col-span-2">
          <DescriptionList
            items={[
              ["Kode", asset.code],
              ["Nama", asset.name],
              ["Kategori", asset.category ? `${asset.category.name} (maks. ${asset.category.max_loan_days} hari)` : "-"],
              ["Lokasi", asset.location?.name],
              ["Nomor seri", asset.serial_number ?? "-"],
              ["Kondisi", <ConditionBadge key="c" condition={asset.condition} />],
              ["Status", <AssetStatusBadge key="s" status={asset.status} />],
              ["Catatan", asset.notes ?? "-"],
            ]}
          />
        </Card>
        <Card title="Jadwal terpakai">
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada jadwal. Aset bisa diajukan untuk tanggal berapa pun.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {bookings.map((b) => (
                <li key={b.loan_code} className="flex items-center justify-between gap-2">
                  <span>
                    {formatDate(b.start_date)} – {formatDate(b.due_date)}
                  </span>
                  <LoanStatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title={isAdmin || hasRole(ctx, "approver") ? "Riwayat peminjaman" : "Riwayat peminjaman Anda"} className="mt-6">
        <Table head={["Kode", "Peminjam", "Periode", "Kondisi keluar", "Kondisi kembali", "Status"]} empty={history.length === 0 && "Belum pernah dipinjam."}>
          {history.map((h) => (
            <tr key={h.loan!.id}>
              <Td>
                <Link href={`/peminjaman/${h.loan!.id}`} className="font-medium text-teal-700 hover:underline">
                  {h.loan!.code}
                </Link>
              </Td>
              <Td>{h.loan!.borrower?.full_name}</Td>
              <Td className="whitespace-nowrap">
                {formatDate(h.loan!.start_date)} – {formatDate(h.loan!.due_date)}
              </Td>
              <Td>
                <ConditionBadge condition={h.condition_out} />
              </Td>
              <Td>
                <ConditionBadge condition={h.condition_in} />
              </Td>
              <Td>
                <LoanStatusBadge status={h.loan!.status} />
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
