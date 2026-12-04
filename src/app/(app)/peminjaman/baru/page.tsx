import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { pageContext, toQuery } from "@/lib/page";
import { listBookableAssets } from "@/lib/services/assets";
import { createLoanAction } from "../actions";
import { LoanForm } from "./loan-form";

export const metadata: Metadata = { title: "Ajukan peminjaman" };

export default async function NewLoanPage({ searchParams }: PageProps<"/peminjaman/baru">) {
  const ctx = await pageContext();
  const q = toQuery(await searchParams);
  const assets = await listBookableAssets(ctx);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  return (
    <>
      <PageHeader
        title="Ajukan peminjaman"
        description="Pilih aset dan tanggalnya. Atasan akan menyetujui atau menolak, lalu admin aset menyerahkan barangnya."
      />
      <Card>
        <LoanForm action={createLoanAction} assets={assets} today={today} preselect={q.get("asset") ?? undefined} />
      </Card>
    </>
  );
}
