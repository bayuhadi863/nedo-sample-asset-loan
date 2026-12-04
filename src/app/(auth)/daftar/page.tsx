import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { register } from "../actions";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="mb-1 text-xl font-semibold">Daftar akun</h1>
      <p className="mb-4 text-sm text-slate-600">Akun baru berperan sebagai karyawan. Admin aset bisa mengubah peran setelahnya.</p>
      <ActionForm action={register}>
        <Field name="full_name" label="Nama lengkap" autoComplete="name" required />
        <Field name="email" label="Email" type="email" autoComplete="email" required />
        <Field name="password" label="Kata sandi" type="password" autoComplete="new-password" hint="Minimal 8 karakter" required />
        <Field name="password_confirm" label="Ulangi kata sandi" type="password" autoComplete="new-password" required />
        <SubmitButton pendingText="Mendaftarkan...">Daftar</SubmitButton>
      </ActionForm>
      <p className="mt-4 text-sm text-slate-600">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-teal-700 hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
