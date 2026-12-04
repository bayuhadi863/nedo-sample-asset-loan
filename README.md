# Pinjam Aset

Aplikasi peminjaman aset kantor: laptop, proyektor, kamera, dan perlengkapan audio. Karyawan mengajukan, atasan
menyetujui atau menolak, admin aset menyerahkan barang lalu mencatat pengembaliannya.

Aplikasi ini sengaja dibuat kecil. Gunanya sebagai bahan uji pembuatan blueprint, kontrak API, panduan pengguna,
dan skenario UAT. Isinya empat modul dengan alur persetujuan dan aturan bisnis yang nyata, tanpa ukuran aplikasi
produksi.

Stack: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Supabase (Postgres, Auth, RLS). Deploy ke Vercel.

## Modul

| Modul | Layar | API |
|---|---|---|
| Pengguna & peran | `/login`, `/daftar`, `/profil`, `/pengguna` | `/api/v1/auth/token`, `/api/v1/me`, `/api/v1/users` |
| Master aset | `/aset`, `/master/kategori`, `/master/lokasi` | `/api/v1/assets`, `/api/v1/categories`, `/api/v1/locations` |
| Peminjaman | `/peminjaman`, `/peminjaman/baru`, `/peminjaman/[id]` | `/api/v1/loans` dan aksi `approve`, `reject`, `cancel`, `handover`, `return` |
| Dasbor & laporan | `/`, `/laporan` | `/api/v1/reports/summary`, `/overdue`, `/top-assets` |

## Peran

| Peran | Kode | Boleh |
|---|---|---|
| Karyawan | `employee` | mengajukan dan membatalkan pengajuan sendiri, melihat aset dan pinjaman sendiri |
| Atasan | `approver` | menyetujui atau menolak pengajuan orang lain, melihat semua pinjaman dan laporan |
| Admin aset | `asset_admin` | mengelola aset, kategori, lokasi, dan pengguna; menyerahkan aset dan menerima pengembalian; melihat laporan |

Akun yang mendaftar sendiri selalu berperan karyawan. Admin aset yang mengubah perannya.

## Alur dan aturan peminjaman

```
pending ──setujui──> approved ──serahkan──> handed_over ──kembalikan──> returned
   │                    │
   ├──tolak──> rejected │
   └──batal──> cancelled <──batal──┘
```

Aturan ini dicek di fungsi Postgres (`supabase/migrations/20261204090000_init_schema.sql`). Karena itu aturan yang
sama berlaku untuk layar web, REST API, maupun klien Supabase langsung.

| Kode galat | Aturan |
|---|---|
| `START_IN_PAST` | Tanggal mulai tidak boleh sebelum hari ini (waktu Jakarta). |
| `INVALID_PERIOD` | Tanggal kembali tidak boleh sebelum tanggal mulai. |
| `TOO_MANY_ITEMS` | Satu pengajuan paling banyak 5 aset. |
| `PERIOD_TOO_LONG` | Lama pinjam tidak boleh melebihi batas kategori aset (Laptop 7 hari, Proyektor 3, Kamera 5, Audio 3). |
| `ASSET_UNAVAILABLE` | Aset berstatus perbaikan atau tidak dipakai tidak bisa diajukan. |
| `ASSET_BOOKED` | Aset sudah disetujui atau sedang dipinjam orang lain pada tanggal yang bertabrakan. |
| `BORROWER_HAS_OVERDUE` | Karyawan yang punya pinjaman terlambat tidak bisa mengajukan lagi. |
| `SELF_APPROVAL` | Atasan tidak boleh memutuskan pengajuannya sendiri. |
| `VALIDATION` | Penolakan wajib disertai alasan; pengembalian wajib mencatat kondisi setiap aset. |
| `INVALID_STATE` | Aksi tidak cocok dengan status pengajuan saat ini. |
| `ASSET_NOT_READY` | Serah terima ditolak bila ada aset yang belum kembali ke gudang. |
| `PERIOD_PASSED` | Serah terima ditolak bila tanggal kembali sudah lewat. |
| `ASSET_ON_LOAN` | Status "dipinjam" hanya berubah lewat serah terima dan pengembalian, tidak bisa diubah manual. |
| `IN_USE` | Kategori, lokasi, atau aset yang sudah dipakai data lain tidak bisa dihapus. |
| `SELF_CHANGE` | Admin tidak bisa menonaktifkan atau mengubah peran akunnya sendiri. |

Aset yang dikembalikan dalam kondisi rusak otomatis berstatus perbaikan. Pinjaman berstatus dipinjam yang melewati
tanggal kembali ditandai terlambat (`is_overdue`) beserta jumlah harinya (`days_late`).

## REST API

Semua endpoint ada di `src/app/api/v1/`. Autentikasinya `Authorization: Bearer <access_token>`, atau cookie sesi
browser bila dipanggil dari aplikasi.

```bash
# ambil token
curl -X POST http://localhost:3000/api/v1/auth/token \
  -H "Content-Type: application/json" \
  -d '{"email":"karyawan1@contoh.test","password":"Demo12345!"}'

# pakai token
curl http://localhost:3000/api/v1/loans?status=pending -H "Authorization: Bearer <access_token>"
```

Bentuk respons:

- satu data: `{ "data": { ... } }`
- daftar ber-halaman: `{ "data": [ ... ], "meta": { "page": 1, "pageSize": 20, "total": 42 } }`
- galat: `{ "error": { "code": "ASSET_BOOKED", "message": "...", "fields": { "start_date": "..." } } }`

Status HTTP: `401` belum masuk, `403` peran tidak boleh, `404` tidak ditemukan atau bukan milik Anda, `409` bentrok
dengan keadaan data, `422` isian tidak valid. Pemetaan lengkapnya ada di `src/lib/errors.ts`.

## Struktur kode

```
supabase/migrations/   skema, RLS, fungsi alur peminjaman (sumber model data)
supabase/seed.sql      data contoh sintetis
src/lib/services/      logika per modul, dipakai bersama oleh API dan layar
src/lib/domain.ts      nilai status, peran, label Indonesia, aksi yang diizinkan
src/app/api/v1/        REST API
src/app/(app)/         layar aplikasi (server component + server action)
src/app/(auth)/        masuk, daftar, keluar
src/proxy.ts           penyegar sesi dan pengalih ke halaman masuk
```

Layar dan API memanggil service yang sama, jadi setiap fitur di layar juga tersedia lewat API.

## Menjalankan lokal

1. Buat `.env.local` berisi URL project Supabase dan publishable key (Supabase dashboard → Project Settings → API Keys):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

2. `npm install`, lalu `npm run dev` dan buka http://localhost:3000.

Database project bersama sudah berisi skema dan data contoh. Untuk project Supabase baru, jalankan file di
`supabase/migrations/` sesuai urutan nama, lalu `supabase/seed.sql`, lewat SQL editor atau `supabase db reset`.

## Akun demo

Kata sandi semua akun: `Demo12345!`

| Email | Peran | Keadaan awal |
|---|---|---|
| `admin@contoh.test` | Admin aset | |
| `atasan@contoh.test` | Atasan | ada satu pengajuan menunggu keputusan |
| `karyawan1@contoh.test` | Karyawan | punya pinjaman berjalan, disetujui, dan menunggu |
| `karyawan2@contoh.test` | Karyawan | punya pinjaman terlambat, jadi tidak bisa mengajukan lagi |

Tanggal di data contoh relatif terhadap hari seed dijalankan.

## Deploy ke Vercel

1. Import repo GitHub ini di Vercel (framework Next.js terdeteksi otomatis).
2. Isi environment variable `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Di Supabase → Authentication → URL Configuration, isi Site URL dengan domain Vercel dan tambahkan
   `https://<domain>/auth/callback` ke Redirect URLs. Tanpa ini, tautan konfirmasi email pendaftaran mengarah ke
   localhost.
