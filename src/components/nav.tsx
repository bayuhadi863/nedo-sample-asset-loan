"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; group?: string };

export function Nav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (pathname === href) return true;
    // "/peminjaman/baru" has its own menu entry, so it must not light up "/peminjaman".
    const more = items.some((i) => i.href !== href && i.href.startsWith(href) && pathname.startsWith(i.href));
    return !more && pathname.startsWith(`${href}/`);
  };
  return (
    <nav className="space-y-0.5">
      {items.map((item, i) => {
        const header = item.group && item.group !== items[i - 1]?.group ? item.group : null;
        return (
          <div key={item.href}>
            {header && <p className="mb-1 mt-4 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{header}</p>}
            <Link
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="block rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-teal-50 aria-[current=page]:font-medium aria-[current=page]:text-teal-800"
            >
              {item.label}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
