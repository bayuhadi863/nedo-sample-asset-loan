import type { Metadata } from "next";
import { ActionForm, ConfirmButton, Field, SubmitButton, TextArea } from "@/components/form";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { orNotFound, pageContextFor } from "@/lib/page";
import { getLocation } from "@/lib/services/locations";
import { deleteLocationAction, updateLocationAction } from "../../actions";

export const metadata: Metadata = { title: "Ubah lokasi" };

export default async function EditLocationPage({ params }: PageProps<"/master/lokasi/[id]">) {
  const { id } = await params;
  const ctx = await pageContextFor(["asset_admin"]);
  const l = await orNotFound(getLocation(ctx, id));
  return (
    <>
      <PageHeader title={`Lokasi ${l.code}`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Ubah lokasi" className="lg:col-span-2">
          <ActionForm action={updateLocationAction.bind(null, id)}>
            <Field name="code" label="Kode" defaultValue={l.code} required />
            <Field name="name" label="Nama" defaultValue={l.name} required />
            <TextArea name="description" label="Deskripsi" defaultValue={l.description} rows={2} />
            <div className="flex gap-2">
              <SubmitButton>Simpan</SubmitButton>
              <LinkButton href="/master/lokasi" variant="secondary">
                Batal
              </LinkButton>
            </div>
          </ActionForm>
        </Card>
        <Card title="Hapus lokasi">
          <p className="mb-3 text-sm text-slate-600">Lokasi yang masih dipakai aset tidak bisa dihapus.</p>
          <ActionForm action={deleteLocationAction.bind(null, id)}>
            <ConfirmButton message={`Hapus lokasi ${l.code}?`}>Hapus lokasi</ConfirmButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
