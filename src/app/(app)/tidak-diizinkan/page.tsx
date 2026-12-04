import { LinkButton } from "@/components/ui";

export default function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold">Halaman ini bukan untuk peran Anda</h1>
      <p className="mt-2 text-sm text-slate-600">Kalau Anda merasa perlu akses, minta admin aset mengubah peran akun Anda.</p>
      <div className="mt-6">
        <LinkButton href="/">Kembali ke dasbor</LinkButton>
      </div>
    </div>
  );
}
