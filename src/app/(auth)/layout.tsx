export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Pinjam Aset</p>
          <p className="mt-1 text-sm text-slate-600">Peminjaman laptop, proyektor, kamera, dan perlengkapan kantor</p>
        </div>
        {children}
      </div>
    </main>
  );
}
