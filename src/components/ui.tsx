import Link from "next/link";
import type { ReactNode } from "react";
import {
  ASSET_STATUS_LABEL,
  CONDITION_LABEL,
  LOAN_STATUS_LABEL,
  ROLE_LABEL,
  label,
} from "@/lib/domain";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white p-5 shadow-xs ${className ?? ""}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  const styles =
    variant === "primary"
      ? "bg-teal-700 text-white hover:bg-teal-800"
      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50";
  return (
    <Link href={href} className={`inline-flex items-center rounded-md px-4 py-2 text-sm font-medium shadow-xs ${styles}`}>
      {children}
    </Link>
  );
}

const TONES = {
  gray: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-800 ring-red-200",
  teal: "bg-teal-50 text-teal-800 ring-teal-200",
} as const;

export function Badge({ tone = "gray", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}>{children}</span>;
}

const LOAN_TONE: Record<string, keyof typeof TONES> = {
  pending: "amber",
  approved: "blue",
  rejected: "red",
  cancelled: "gray",
  handed_over: "teal",
  returned: "green",
};

export function LoanStatusBadge({ status, overdue }: { status: string; overdue?: boolean | null }) {
  return (
    <span className="inline-flex gap-1">
      <Badge tone={LOAN_TONE[status] ?? "gray"}>{label(LOAN_STATUS_LABEL, status)}</Badge>
      {overdue && <Badge tone="red">Terlambat</Badge>}
    </span>
  );
}

const ASSET_TONE: Record<string, keyof typeof TONES> = {
  available: "green",
  on_loan: "teal",
  maintenance: "amber",
  retired: "gray",
};

export function AssetStatusBadge({ status }: { status: string }) {
  return <Badge tone={ASSET_TONE[status] ?? "gray"}>{label(ASSET_STATUS_LABEL, status)}</Badge>;
}

export function ConditionBadge({ condition }: { condition: string | null }) {
  if (!condition) return <span className="text-slate-400">-</span>;
  const tone = condition === "good" ? "green" : condition === "fair" ? "amber" : "red";
  return <Badge tone={tone}>{label(CONDITION_LABEL, condition)}</Badge>;
}

export function RoleBadge({ role }: { role: string }) {
  return <Badge tone={role === "asset_admin" ? "teal" : role === "approver" ? "blue" : "gray"}>{label(ROLE_LABEL, role)}</Badge>;
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: string | false }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {empty ? (
            <tr>
              <td colSpan={head.length} className="px-4 py-10 text-center text-slate-500">
                {empty}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-2.5 align-top text-slate-700 ${className ?? ""}`}>{children}</td>;
}

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && k !== "page" && sp.set(k, v));
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
      <span>
        {total} data · halaman {Math.min(page, pages)} dari {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link className="rounded-md border border-slate-300 bg-white px-3 py-1 hover:bg-slate-50" href={href(page - 1)}>
            Sebelumnya
          </Link>
        )}
        {page < pages && (
          <Link className="rounded-md border border-slate-300 bg-white px-3 py-1 hover:bg-slate-50" href={href(page + 1)}>
            Berikutnya
          </Link>
        )}
      </div>
    </div>
  );
}

export function DescriptionList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</dt>
          <dd className="mt-0.5 text-sm text-slate-900">{v ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FilterBar({ children, resetHref }: { children: ReactNode; resetHref: string }) {
  return (
    <form method="get" className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-xs">
      {children}
      <button type="submit" className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-900">
        Terapkan
      </button>
      <Link href={resetHref} className="px-2 py-2 text-sm text-slate-600 hover:text-slate-900">
        Atur ulang
      </Link>
    </form>
  );
}

const filterInput =
  "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";

export function FilterText({ name, label: text, defaultValue, placeholder, type = "text" }: { name: string; label: string; defaultValue?: string; placeholder?: string; type?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      {text}
      <input name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} className={filterInput} />
    </label>
  );
}

export function FilterSelect({ name, label: text, defaultValue, options }: { name: string; label: string; defaultValue?: string; options: { value: string; label: string }[] }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      {text}
      <select name={name} defaultValue={defaultValue ?? ""} className={filterInput}>
        <option value="">Semua</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

export function options<T extends string>(map: Record<T, string>, keys?: readonly T[]) {
  return (keys ?? (Object.keys(map) as T[])).map((k) => ({ value: k, label: map[k] }));
}
