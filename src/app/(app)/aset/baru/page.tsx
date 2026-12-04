import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { pageContextFor } from "@/lib/page";
import { listCategories } from "@/lib/services/categories";
import { listLocations } from "@/lib/services/locations";
import { createAssetAction } from "../actions";
import { AssetForm } from "../asset-form";

export const metadata: Metadata = { title: "Tambah aset" };

export default async function NewAssetPage() {
  const ctx = await pageContextFor(["asset_admin"]);
  const [categories, locations] = await Promise.all([listCategories(ctx), listLocations(ctx)]);
  return (
    <>
      <PageHeader title="Tambah aset" description="Aset baru langsung bisa dipilih karyawan saat mengajukan peminjaman bila statusnya tersedia." />
      <Card>
        <AssetForm action={createAssetAction} categories={categories} locations={locations} cancelHref="/aset" />
      </Card>
    </>
  );
}
