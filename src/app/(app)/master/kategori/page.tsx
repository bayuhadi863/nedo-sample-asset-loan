import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, SubmitButton, TextArea } from "@/components/form";
import { Card, FilterBar, FilterText, PageHeader, Table, Td } from "@/components/ui";
import { pageContextFor, toQuery } from "@/lib/page";
import { listCategories } from "@/lib/services/categories";
import { createCategoryAction } from "../actions";

export const metadata: Metadata = { title: "Kategori aset" };

export default async function CategoriesPage({ searchParams }: PageProps<"/master/kategori">) {
  const ctx = await pageContextFor(["asset_admin"]);
  const q = toQuery(await searchParams);
  const categories = await listCategories(ctx, { search: q.get("search") });
  return (
    <>
      <PageHeader title="Kategori aset" description="Kategori menentukan lama pinjam maksimal untuk setiap aset di dalamnya." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FilterBar resetHref="/master/kategori">
            <FilterText name="search" label="Cari" defaultValue={q.get("search") ?? ""} placeholder="Kode atau nama" />
          </FilterBar>
          <Table head={["Kode", "Nama", "Maks. hari", "Jumlah aset"]} empty={categories.length === 0 && "Belum ada kategori."}>
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/master/kategori/${c.id}`} className="font-medium text-teal-700 hover:underline">
                    {c.code}
                  </Link>
                </Td>
                <Td>
                  {c.name}
                  {c.description && <p className="text-xs text-slate-500">{c.description}</p>}
                </Td>
                <Td className="tabular-nums">{c.max_loan_days}</Td>
                <Td className="tabular-nums">{c.asset_count}</Td>
              </tr>
            ))}
          </Table>
        </div>
        <Card title="Tambah kategori">
          <ActionForm action={createCategoryAction} resetOnSuccess>
            <Field name="code" label="Kode" hint="2-10 huruf besar/angka, contoh: TAB" required />
            <Field name="name" label="Nama" required />
            <Field name="max_loan_days" label="Lama pinjam maksimal (hari)" type="number" min={1} max={90} defaultValue={7} required />
            <TextArea name="description" label="Deskripsi" rows={2} />
            <SubmitButton>Tambah</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
