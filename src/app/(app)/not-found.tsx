import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold">Data tidak ditemukan</h1>
      <p className="mt-2 text-sm text-slate-600">Data yang Anda cari tidak ada, sudah dihapus, atau bukan milik Anda.</p>
      <div className="mt-6">
        <LinkButton href="/">Kembali ke dasbor</LinkButton>
      </div>
    </div>
  );
}
