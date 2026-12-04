"use client";

import { useActionState, useMemo, useState } from "react";
import { submitWithoutReset } from "@/components/form";
import type { ActionState } from "@/lib/actions";
import { ASSET_STATUS_LABEL, MAX_ITEMS_PER_LOAN, type AssetStatus } from "@/lib/domain";

type Asset = {
  id: string;
  code: string;
  name: string;
  status: string;
  category: { name: string; max_loan_days: number } | null;
};

const input =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 aria-invalid:border-red-400";

function Submit({ pending }: { pending: boolean }) {
  return (
    <button type="submit" disabled={pending} className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
      {pending ? "Mengirim..." : "Kirim pengajuan"}
    </button>
  );
}

export function LoanForm({
  action,
  assets,
  today,
  preselect,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  assets: Asset[];
  today: string;
  preselect?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [selected, setSelected] = useState<string[]>(preselect ? [preselect] : []);
  const [purpose, setPurpose] = useState("");
  const [start, setStart] = useState(today);
  const [due, setDue] = useState(today);
  const [filter, setFilter] = useState("");

  const days = start && due && due >= start ? Math.round((Date.parse(due) - Date.parse(start)) / 86_400_000) + 1 : null;
  const limit = useMemo(() => {
    const picked = assets.filter((a) => selected.includes(a.id) && a.category);
    return picked.length ? Math.min(...picked.map((a) => a.category!.max_loan_days)) : null;
  }, [assets, selected]);
  const shown = assets.filter((a) => `${a.code} ${a.name} ${a.category?.name}`.toLowerCase().includes(filter.toLowerCase()));
  const err = state.fields ?? {};

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= MAX_ITEMS_PER_LOAN ? s : [...s, id]));

  return (
    <form onSubmit={(e) => submitWithoutReset(e, formAction)} className="space-y-5" noValidate>
      {state.error && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.error}
        </div>
      )}
      <div className="space-y-1">
        <label htmlFor="purpose" className="block text-sm font-medium text-slate-700">
          Keperluan *
        </label>
        <textarea id="purpose" name="purpose" rows={2} value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-invalid={err.purpose ? true : undefined} className={input} placeholder="Contoh: presentasi ke klien di Bandung" />
        {err.purpose && <p className="text-xs text-red-700">{err.purpose}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor="start_date" className="block text-sm font-medium text-slate-700">
            Tanggal mulai *
          </label>
          <input id="start_date" name="start_date" type="date" min={today} value={start} onChange={(e) => setStart(e.target.value)} aria-invalid={err.start_date ? true : undefined} className={input} />
          {err.start_date && <p className="text-xs text-red-700">{err.start_date}</p>}
        </div>
        <div className="space-y-1">
          <label htmlFor="due_date" className="block text-sm font-medium text-slate-700">
            Tanggal kembali *
          </label>
          <input id="due_date" name="due_date" type="date" min={start || today} value={due} onChange={(e) => setDue(e.target.value)} aria-invalid={err.due_date ? true : undefined} className={input} />
          {err.due_date && <p className="text-xs text-red-700">{err.due_date}</p>}
        </div>
        <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <p>
            Lama pinjam: <strong>{days ?? "-"} hari</strong>
          </p>
          {limit && (
            <p className={days && days > limit ? "text-red-700" : "text-slate-500"}>Batas untuk aset terpilih: {limit} hari</p>
          )}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-700">
          Aset yang dipinjam * <span className="font-normal text-slate-500">({selected.length}/{MAX_ITEMS_PER_LOAN} dipilih)</span>
        </legend>
        {err.asset_ids && <p className="text-xs text-red-700">{err.asset_ids}</p>}
        <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Saring aset..." className={`${input} max-w-xs`} aria-label="Saring aset" />
        <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 bg-white">
          {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-500">Tidak ada aset yang cocok.</p>}
          {shown.map((a) => {
            const checked = selected.includes(a.id);
            const full = !checked && selected.length >= MAX_ITEMS_PER_LOAN;
            return (
              <label key={a.id} className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50 ${full ? "opacity-50" : ""}`}>
                <input type="checkbox" name="asset_ids" value={a.id} checked={checked} disabled={full} onChange={() => toggle(a.id)} className="size-4 accent-teal-700" />
                <span className="w-20 font-mono text-xs text-slate-800">{a.code}</span>
                <span className="flex-1">{a.name}</span>
                <span className="text-xs text-slate-500">
                  {a.category?.name} · maks. {a.category?.max_loan_days} hari
                </span>
                {a.status !== "available" && (
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">{ASSET_STATUS_LABEL[a.status as AssetStatus]} saat ini</span>
                )}
              </label>
            );
          })}
        </div>
        <p className="text-xs text-slate-500">
          Aset yang sedang dipinjam tetap bisa diajukan untuk tanggal setelah jadwalnya selesai. Bentrok jadwal diperiksa saat pengajuan dikirim.
        </p>
      </fieldset>
      <Submit pending={pending} />
    </form>
  );
}
