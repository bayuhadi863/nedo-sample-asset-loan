import type { Metadata } from "next";
import { ActionForm, Field, Select, SubmitButton } from "@/components/form";
import { Card, LinkButton, options, PageHeader } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/domain";
import { orNotFound, pageContextFor } from "@/lib/page";
import { getUser } from "@/lib/services/users";
import { updateUserAction } from "../actions";

export const metadata: Metadata = { title: "Ubah pengguna" };

export default async function EditUserPage({ params }: PageProps<"/pengguna/[id]">) {
  const { id } = await params;
  const ctx = await pageContextFor(["asset_admin"]);
  const user = await orNotFound(getUser(ctx, id));
  const self = user.id === ctx.profile.id;
  return (
    <>
      <PageHeader title={user.full_name} description={user.email} />
      <Card>
        <ActionForm action={updateUserAction.bind(null, id)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="full_name" label="Nama lengkap" defaultValue={user.full_name} required />
            <Field name="employee_no" label="Nomor karyawan" defaultValue={user.employee_no} />
            <Field name="department" label="Departemen" defaultValue={user.department} />
            <Select name="role" label="Peran" defaultValue={user.role} options={options(ROLE_LABEL)} hint={self ? "Anda tidak bisa mengubah peran sendiri" : undefined} required />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="is_active" defaultChecked={user.is_active} className="size-4 accent-teal-700" />
            Akun aktif (akun nonaktif tidak bisa masuk)
          </label>
          <div className="flex gap-2">
            <SubmitButton>Simpan</SubmitButton>
            <LinkButton href="/pengguna" variant="secondary">
              Batal
            </LinkButton>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
