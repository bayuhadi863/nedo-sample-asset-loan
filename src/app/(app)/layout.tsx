import Link from "next/link";
import { Nav, type NavItem } from "@/components/nav";
import { RoleBadge } from "@/components/ui";
import type { Role } from "@/lib/domain";
import { pageContext } from "@/lib/page";
import { logout } from "../(auth)/actions";

const MENU: (NavItem & { roles?: Role[] })[] = [
  { href: "/", label: "Dasbor" },
  { href: "/peminjaman", label: "Peminjaman", group: "Peminjaman" },
  { href: "/peminjaman/baru", label: "Ajukan peminjaman", group: "Peminjaman" },
  { href: "/aset", label: "Daftar aset", group: "Aset" },
  { href: "/master/kategori", label: "Kategori aset", group: "Aset", roles: ["asset_admin"] },
  { href: "/master/lokasi", label: "Lokasi", group: "Aset", roles: ["asset_admin"] },
  { href: "/laporan", label: "Laporan", group: "Lainnya", roles: ["approver", "asset_admin"] },
  { href: "/pengguna", label: "Pengguna", group: "Lainnya", roles: ["asset_admin"] },
  { href: "/profil", label: "Profil saya", group: "Lainnya" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await pageContext();
  const items = MENU.filter((m) => !m.roles || m.roles.includes(profile.role)).map(({ href, label, group }) => ({ href, label, group }));
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex h-full flex-col p-4">
          <Link href="/" className="mb-4 block px-3 text-base font-semibold tracking-tight text-teal-800">
            Pinjam Aset
          </Link>
          <Nav items={items} />
          <div className="mt-auto border-t border-slate-200 pt-4">
            <div className="px-3">
              <p className="truncate text-sm font-medium text-slate-900">{profile.full_name}</p>
              <p className="truncate text-xs text-slate-500">{profile.email}</p>
              <div className="mt-1.5">
                <RoleBadge role={profile.role} />
              </div>
            </div>
            <form action={logout} className="mt-3">
              <button type="submit" className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
