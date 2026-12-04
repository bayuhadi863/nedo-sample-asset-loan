import type { Metadata } from "next";
import { ActionForm, ConfirmButton, Field, SubmitButton, TextArea } from "@/components/form";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { orNotFound, pageContextFor } from "@/lib/page";
import { getCategory } from "@/lib/services/categories";
import { deleteCategoryAction, updateCategoryAction } from "../../actions";

export const metadata: Metadata = { title: "Ubah kategori" };

export default async function EditCategoryPage({ params }: PageProps<"/master/kategori/[id]">) {
  const { id } = await params;
  const ctx = await pageContextFor(["asset_admin"]);
  const c = await orNotFound(getCategory(ctx, id));
  return (
    <>
      <PageHeader title={`Kategori ${c.code}`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Ubah kategori" className="lg:col-span-2">
          <ActionForm action={updateCategoryAction.bind(null, id)}>
            <Field name="code" label="Kode" defaultValue={c.code} required />
            <Field name="name" label="Nama" defaultValue={c.name} required />
            <Field name="max_loan_days" label="Lama pinjam maksimal (hari)" type="number" min={1} max={90} defaultValue={c.max_loan_days} required />
            <TextArea name="description" label="Deskripsi" defaultValue={c.description} rows={2} />
            <div className="flex gap-2">
              <SubmitButton>Simpan</SubmitButton>
              <LinkButton href="/master/kategori" variant="secondary">
                Batal
              </LinkButton>
            </div>
          </ActionForm>
        </Card>
        <Card title="Hapus kategori">
          <p className="mb-3 text-sm text-slate-600">Kategori yang masih dipakai aset tidak bisa dihapus.</p>
          <ActionForm action={deleteCategoryAction.bind(null, id)}>
            <ConfirmButton message={`Hapus kategori ${c.code}?`}>Hapus kategori</ConfirmButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
