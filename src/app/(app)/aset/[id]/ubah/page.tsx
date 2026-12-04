import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { orNotFound, pageContextFor } from "@/lib/page";
import { getAsset } from "@/lib/services/assets";
import { listCategories } from "@/lib/services/categories";
import { listLocations } from "@/lib/services/locations";
import { updateAssetAction } from "../../actions";
import { AssetForm } from "../../asset-form";

export const metadata: Metadata = { title: "Ubah aset" };

export default async function EditAssetPage({ params }: PageProps<"/aset/[id]/ubah">) {
  const { id } = await params;
  const ctx = await pageContextFor(["asset_admin"]);
  const [asset, categories, locations] = await Promise.all([orNotFound(getAsset(ctx, id)), listCategories(ctx), listLocations(ctx)]);
  return (
    <>
      <PageHeader title={`Ubah ${asset.code}`} />
      <Card>
        <AssetForm action={updateAssetAction.bind(null, id)} categories={categories} locations={locations} asset={asset} cancelHref={`/aset/${id}`} />
      </Card>
    </>
  );
}
