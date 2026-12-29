# AGENTS.md — UmrahQu Marketplace

Panduan kerja untuk agen/developer pada repositori **`c:\Umroh\umroh`**.

## Stack & Arsitektur Aktual
- **Framework**: Next.js 15 App Router (`15.5.29`), React 19, TypeScript 5 (`strict: true`).
- **UI**: Tailwind CSS v4 + shadcn/ui (token warna & aturan aksesibilitas lihat [DESIGN.md](./DESIGN.md)).
- **Struktur**: Feature-Based Architecture (`src/features/`, routing tipis di `src/app/`, `src/components/{ui,layout,shared}`) — lihat [ARCHITECTURE.md](./ARCHITECTURE.md).
- **Backend / DB**: Supabase (`shgbbwevvislnfqswutc`) dengan `@supabase/ssr`. Pembayaran memakai **Transfer Bank (verifikasi manual + bukti bayar)** dan **Tunai / Bayar di Kantor** (tanpa Midtrans).

## Aturan Wajib
1. Jangan menambah library berat tanpa persetujuan (pertahankan 3 pilar UI: Next.js, Tailwind CSS, shadcn/ui).
2. Jangan melanggar batas layer: `src/components/` & `src/lib/` dilarang import dari `src/features/` atau `src/app/`; fitur tidak boleh import langsung antar fitur.
3. Jangan jalankan `npm run build` saat `npm run dev` masih aktif agar cache `.next` tidak rusak (`vendor-chunks ENOENT`).
4. Pada Node.js lokal dengan sertifikat TLS internal, gunakan `$env:NODE_OPTIONS = "--use-system-ca"` sebelum `npm run build`.

## API Routes Checkout & Manual Payment
- `POST /api/booking/create` — autentikasi via cookie sesi Supabase SSR (`sb-<project-ref>-auth-token`).
  - `paymentMethod: "cash" | "transfer"` (`transfer` tanpa `bankId` → HTTP `400` `"Pilih rekening bank tujuan transfer"`).
  - `paymentType: "dp" | "full"` (`dp` tanpa `dpPercentage` → default `10%` dari `total`).
  - Idempotent: pengulangan request yang sama dalam 10 menit (termasuk `packageDepartureId: null`) mengembalikan `is_duplicate: true` dengan `booking_id` yang sama.
  - Voucher diskon hanya berlaku bila `voucherCode` valid sesuai `app_settings` (`key = 'promotions'`).
- `POST /api/booking/detail` — menerima `{ bookingId }` milik user login, mengembalikan detail pesanan beserta `data.active_payment.payment_channel` (`"cash" | "transfer"`).

## Smoke Test Manual
Jalankan terhadap dev server `http://localhost:3000`:
1. Request tanpa sesi ke `POST /api/booking/create` & `POST /api/booking/detail` harus mengembalikan `401`.
2. `POST /api/booking/create` dengan `paymentMethod: "transfer"` tanpa `bankId` harus mengembalikan `400` dengan `"Pilih rekening bank tujuan transfer"`.
3. Dengan cookie sesi login:
   - `POST /api/booking/create` (`paymentMethod: "cash"`, `paymentType: "dp"`, tanpa `dpPercentage`) → `201`, `dp_amount` = 10% total, `payment.channel = "cash"`.
   - Ulangi request yang sama → `200`, `is_duplicate: true`, `booking_id` sama.
   - `POST /api/booking/detail` dengan `{ bookingId }` → `200`, `data.active_payment.payment_channel = "cash"`.
4. Bersihkan semua data uji (`bookings` test) setelah pengujian selesai.
