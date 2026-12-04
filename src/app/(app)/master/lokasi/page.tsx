import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, SubmitButton, TextArea } from "@/components/form";
import { Card, FilterBar, FilterText, PageHeader, Table, Td } from "@/components/ui";
import { pageContextFor, toQuery } from "@/lib/page";
import { listLocations } from "@/lib/services/locations";
import { createLocationAction } from "../actions";

export const metadata: Metadata = { title: "Lokasi" };

export default async function LocationsPage({ searchParams }: PageProps<"/master/lokasi">) {
  const ctx = await pageContextFor(["asset_admin"]);
  const q = toQuery(await searchParams);
  const locations = await listLocations(ctx, { search: q.get("search") });
  return (
    <>
      <PageHeader title="Lokasi" description="Tempat aset disimpan saat tidak dipinjam." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FilterBar resetHref="/master/lokasi">
            <FilterText name="search" label="Cari" defaultValue={q.get("search") ?? ""} placeholder="Kode atau nama" />
          </FilterBar>
          <Table head={["Kode", "Nama", "Jumlah aset"]} empty={locations.length === 0 && "Belum ada lokasi."}>
            {locations.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/master/lokasi/${l.id}`} className="font-medium text-teal-700 hover:underline">
                    {l.code}
                  </Link>
                </Td>
                <Td>
                  {l.name}
                  {l.description && <p className="text-xs text-slate-500">{l.description}</p>}
                </Td>
                <Td className="tabular-nums">{l.asset_count}</Td>
              </tr>
            ))}
          </Table>
        </div>
        <Card title="Tambah lokasi">
          <ActionForm action={createLocationAction} resetOnSuccess>
            <Field name="code" label="Kode" hint="2-10 huruf besar/angka, contoh: GDG-2" required />
            <Field name="name" label="Nama" required />
            <TextArea name="description" label="Deskripsi" rows={2} />
            <SubmitButton>Tambah</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
