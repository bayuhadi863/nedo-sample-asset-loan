import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { login } from "../actions";

export const metadata: Metadata = { title: "Masuk" };

const DEMO = [
  ["admin@contoh.test", "Admin aset"],
  ["atasan@contoh.test", "Atasan (penyetuju)"],
  ["karyawan1@contoh.test", "Karyawan"],
  ["karyawan2@contoh.test", "Karyawan, punya pinjaman terlambat"],
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/";
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="mb-4 text-xl font-semibold">Masuk</h1>
        {sp.inactive && (
          <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Akun Anda dinonaktifkan. Hubungi admin aset.
          </p>
        )}
        <ActionForm action={login}>
          <input type="hidden" name="next" value={next} />
          <Field name="email" label="Email" type="email" autoComplete="email" required />
          <Field name="password" label="Kata sandi" type="password" autoComplete="current-password" required />
          <SubmitButton pendingText="Memeriksa...">Masuk</SubmitButton>
        </ActionForm>
        <p className="mt-4 text-sm text-slate-600">
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-medium text-teal-700 hover:underline">
            Daftar
          </Link>
        </p>
      </div>
      <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 p-4 text-sm text-slate-600">
        <p className="mb-2 font-medium text-slate-700">Akun demo (kata sandi semua: Demo12345!)</p>
        <ul className="space-y-1">
          {DEMO.map(([email, role]) => (
            <li key={email}>
              <span className="font-mono text-xs text-slate-800">{email}</span> · {role}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
