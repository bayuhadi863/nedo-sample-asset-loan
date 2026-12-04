import type { Metadata } from "next";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Card, DescriptionList, PageHeader, RoleBadge } from "@/components/ui";
import { pageContext } from "@/lib/page";
import { updateMeAction } from "../pengguna/actions";

export const metadata: Metadata = { title: "Profil saya" };

export default async function ProfilePage() {
  const { profile } = await pageContext();
  return (
    <>
      <PageHeader title="Profil saya" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Data akun">
          <DescriptionList
            items={[
              ["Email", profile.email],
              ["Nomor karyawan", profile.employee_no ?? "-"],
              ["Peran", <RoleBadge key="r" role={profile.role} />],
            ]}
          />
          <p className="mt-4 text-xs text-slate-500">Email, nomor karyawan, dan peran hanya bisa diubah admin aset.</p>
        </Card>
        <Card title="Ubah profil">
          <ActionForm action={updateMeAction}>
            <Field name="full_name" label="Nama lengkap" defaultValue={profile.full_name} required />
            <Field name="department" label="Departemen" defaultValue={profile.department} />
            <SubmitButton>Simpan</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
