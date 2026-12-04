import type { Metadata } from "next";
import Link from "next/link";
import { Badge, FilterBar, FilterSelect, FilterText, options, PageHeader, Pagination, RoleBadge, Table, Td } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/domain";
import { orNotFound, pageContextFor, toQuery } from "@/lib/page";
import { listUsers } from "@/lib/services/users";
import { paging } from "@/lib/validation";

export const metadata: Metadata = { title: "Pengguna" };

export default async function UsersPage({ searchParams }: PageProps<"/pengguna">) {
  const ctx = await pageContextFor(["asset_admin"]);
  const q = toQuery(await searchParams);
  const page = paging(q);
  const active = q.get("active");
  const result = await orNotFound(
    listUsers(ctx, { search: q.get("search"), role: q.get("role"), active: active === null ? null : active === "true" }, page),
  );
  return (
    <>
      <PageHeader title="Pengguna" description="Atur peran dan status aktif akun. Akun baru mendaftar sendiri lewat halaman daftar." />
      <FilterBar resetHref="/pengguna">
        <FilterText name="search" label="Cari" defaultValue={q.get("search") ?? ""} placeholder="Nama, email, nomor karyawan" />
        <FilterSelect name="role" label="Peran" defaultValue={q.get("role") ?? ""} options={options(ROLE_LABEL)} />
        <FilterSelect
          name="active"
          label="Status"
          defaultValue={active ?? ""}
          options={[
            { value: "true", label: "Aktif" },
            { value: "false", label: "Nonaktif" },
          ]}
        />
      </FilterBar>
      <Table head={["Nama", "Email", "No. karyawan", "Departemen", "Peran", "Status"]} empty={result.data.length === 0 && "Tidak ada pengguna yang cocok."}>
        {result.data.map((u) => (
          <tr key={u.id} className="hover:bg-slate-50">
            <Td>
              <Link href={`/pengguna/${u.id}`} className="font-medium text-teal-700 hover:underline">
                {u.full_name}
              </Link>
            </Td>
            <Td>{u.email}</Td>
            <Td>{u.employee_no ?? "-"}</Td>
            <Td>{u.department ?? "-"}</Td>
            <Td>
              <RoleBadge role={u.role} />
            </Td>
            <Td>{u.is_active ? <Badge tone="green">Aktif</Badge> : <Badge tone="gray">Nonaktif</Badge>}</Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page.page} pageSize={page.pageSize} total={result.total} basePath="/pengguna" params={Object.fromEntries(q)} />
    </>
  );
}
