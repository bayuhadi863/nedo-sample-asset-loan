import type { Metadata } from "next";
import Link from "next/link";
import {
  AssetStatusBadge,
  ConditionBadge,
  FilterBar,
  FilterSelect,
  FilterText,
  LinkButton,
  options,
  PageHeader,
  Pagination,
  Table,
  Td,
} from "@/components/ui";
import { hasRole } from "@/lib/context";
import { ASSET_STATUS_LABEL } from "@/lib/domain";
import { orNotFound, pageContext, toQuery } from "@/lib/page";
import { listAssets } from "@/lib/services/assets";
import { listCategories } from "@/lib/services/categories";
import { listLocations } from "@/lib/services/locations";
import { paging } from "@/lib/validation";

export const metadata: Metadata = { title: "Daftar aset" };

export default async function AssetsPage({ searchParams }: PageProps<"/aset">) {
  const ctx = await pageContext();
  const q = toQuery(await searchParams);
  const page = paging(q);
  const [result, categories, locations] = await Promise.all([
    orNotFound(
      listAssets(
        ctx,
        { search: q.get("search"), categoryId: q.get("category_id"), locationId: q.get("location_id"), status: q.get("status") },
        page,
      ),
    ),
    listCategories(ctx),
    listLocations(ctx),
  ]);
  const isAdmin = hasRole(ctx, "asset_admin");

  return (
    <>
      <PageHeader
        title="Daftar aset"
        description="Semua aset kantor yang bisa dipinjam beserta status dan lokasinya."
        actions={isAdmin ? <LinkButton href="/aset/baru">Tambah aset</LinkButton> : undefined}
      />
      <FilterBar resetHref="/aset">
        <FilterText name="search" label="Cari" defaultValue={q.get("search") ?? ""} placeholder="Kode, nama, nomor seri" />
        <FilterSelect name="category_id" label="Kategori" defaultValue={q.get("category_id") ?? ""} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <FilterSelect name="location_id" label="Lokasi" defaultValue={q.get("location_id") ?? ""} options={locations.map((l) => ({ value: l.id, label: l.name }))} />
        <FilterSelect name="status" label="Status" defaultValue={q.get("status") ?? ""} options={options(ASSET_STATUS_LABEL)} />
      </FilterBar>
      <Table head={["Kode", "Nama", "Kategori", "Lokasi", "Kondisi", "Status"]} empty={result.data.length === 0 && "Tidak ada aset yang cocok dengan filter."}>
        {result.data.map((a) => (
          <tr key={a.id} className="hover:bg-slate-50">
            <Td>
              <Link href={`/aset/${a.id}`} className="font-medium text-teal-700 hover:underline">
                {a.code}
              </Link>
            </Td>
            <Td>{a.name}</Td>
            <Td>{a.category?.name}</Td>
            <Td>{a.location?.name}</Td>
            <Td>
              <ConditionBadge condition={a.condition} />
            </Td>
            <Td>
              <AssetStatusBadge status={a.status} />
            </Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page.page} pageSize={page.pageSize} total={result.total} basePath="/aset" params={Object.fromEntries(q)} />
    </>
  );
}
