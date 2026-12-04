import { ActionForm, Field, Select, SubmitButton, TextArea } from "@/components/form";
import { LinkButton, options } from "@/components/ui";
import type { ActionState } from "@/lib/actions";
import { ASSET_MANUAL_STATUSES, ASSET_STATUS_LABEL, CONDITION_LABEL } from "@/lib/domain";

type Option = { id: string; code: string; name: string };

export function AssetForm({
  action,
  categories,
  locations,
  asset,
  cancelHref,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  categories: Option[];
  locations: Option[];
  asset?: {
    code: string;
    name: string;
    category_id: string;
    location_id: string;
    serial_number: string | null;
    condition: string;
    status: string;
    notes: string | null;
  };
  cancelHref: string;
}) {
  const onLoan = asset?.status === "on_loan";
  return (
    <ActionForm action={action}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="code" label="Kode aset" defaultValue={asset?.code} hint="Contoh: LAP-005" required />
        <Field name="name" label="Nama aset" defaultValue={asset?.name} required />
        <Select
          name="category_id"
          label="Kategori"
          defaultValue={asset?.category_id}
          placeholder="Pilih kategori"
          options={categories.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }))}
          required
        />
        <Select
          name="location_id"
          label="Lokasi penyimpanan"
          defaultValue={asset?.location_id}
          placeholder="Pilih lokasi"
          options={locations.map((l) => ({ value: l.id, label: `${l.code} · ${l.name}` }))}
          required
        />
        <Field name="serial_number" label="Nomor seri" defaultValue={asset?.serial_number} />
        <Select name="condition" label="Kondisi" defaultValue={asset?.condition ?? "good"} options={options(CONDITION_LABEL)} required />
        {onLoan ? (
          <p className="text-sm text-slate-600 sm:col-span-2">
            Status aset ini <strong>dipinjam</strong>. Status akan berubah otomatis saat aset dikembalikan.
          </p>
        ) : (
          <Select
            name="status"
            label="Status"
            defaultValue={asset?.status ?? "available"}
            options={options(ASSET_STATUS_LABEL, ASSET_MANUAL_STATUSES)}
            hint="Status dipinjam diatur otomatis lewat serah terima"
            required
          />
        )}
      </div>
      <TextArea name="notes" label="Catatan" defaultValue={asset?.notes} />
      <div className="flex gap-2">
        <SubmitButton>Simpan</SubmitButton>
        <LinkButton href={cancelHref} variant="secondary">
          Batal
        </LinkButton>
      </div>
    </ActionForm>
  );
}
