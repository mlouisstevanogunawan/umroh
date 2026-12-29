# Architecture Overview — UmrahQu Marketplace

> **Living document.** Panduan arsitektur *Feature-Based* (Bulletproof React pattern) untuk project **UmrahQu Marketplace** (`c:\Umroh\umroh`).
> **Prinsip utama:** Tetap ringan hanya dengan **3 pilar UI utama: Next.js (App Router) + Tailwind CSS v4 + shadcn/ui**.

---

## 1. Tech Stack

| Layer | Teknologi |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS v4 + shadcn/ui |
| State & Data | React Context (`src/lib/store.tsx`) + Supabase Realtime |
| Auth & DB | Supabase Auth (`@supabase/ssr`) + PostgreSQL (`shgbbwevvislnfqswutc`) |

---

## 2. Prinsip Arsitektur (Hard Boundaries)

Aliran data **unidirectional**:

```
shared (components/{ui,layout,shared} / lib)
    ↓
features (logika & UI per domain bisnis)
    ↓
app (routing tipis — hanya komposisi, layout, & metadata)
```

1. **Routing Tipis (`src/app/`)**: Setiap `page.tsx` hanya merender komponen `*PageView` dari `src/features/[domain]/components/`.
2. **Isolasi Fitur (`src/features/`)**: Satu feature **tidak boleh import langsung** dari feature lain. Komponen yang dipakai lintas fitur ditempatkan di `src/components/shared/`.
3. **Arah Ketergantungan**: `src/components/` dan `src/lib/` **dilarang import** dari `src/features/` atau `src/app/`.
4. **Direct Import**: Hindari barrel re-export berlebihan agar tree-shaking optimal dan mencegah circular dependency.
5. **Global Dialog Wrapper**: Gunakan `src/components/shared/dialog-provider.tsx` (`DialogProvider` & `useDialog`) bila menambahkan modal/konfirmasi global baru agar header, footer, backdrop, dan state konsisten.

---

## 3. Struktur Direktori Aktual

```
src/
├── app/                                # Routing layer (tipis)
│   ├── layout.tsx                      # Root layout & font Plus Jakarta Sans
│   ├── globals.css                     # Tailwind v4 + token DESIGN.md
│   ├── icon.svg                        # Favicon Q-Ka'bah
│   ├── page.tsx                        # → HomePageView
│   ├── compare/page.tsx                # → ComparePageView
│   ├── dashboard/page.tsx              # → DashboardPageView
│   ├── tracking/page.tsx               # → TrackingPageView
│   ├── packages/[id]/page.tsx          # → PackageDetailPageView
│   ├── booking/[id]/page.tsx           # → BookingPageView
│   ├── travel/page.tsx                 # Redirect → /travel/an-nahl
│   ├── travel/[id]/page.tsx            # → TravelProfilePageView
│   ├── travel/register/page.tsx        # → TravelRegisterPageView
│   ├── login/page.tsx                  # → LoginPageView
│   ├── register/page.tsx               # → RegisterPageView
│   └── reset-password/page.tsx         # → ResetPasswordPageView
│
├── features/                           # Domain modules (terisolasi)
│   ├── home/components/                # Landing page, smart filter, sorting, marquee
│   ├── auth/components/                # AuthShell, login, register, reset password
│   ├── packages/components/            # Detail paket, carousel, tabs, sidebar
│   ├── compare/components/             # Perbandingan maks. 3 paket
│   ├── booking/components/             # Checkout 3 langkah + kode voucher + bukti transfer
│   ├── dashboard/components/           # Dashboard jamaah, cashback, notif, mode siang/malam
│   ├── tracking/components/            # Lacak kode booking realtime Supabase
│   └── travel/components/              # Profil mitra travel & wizard registrasi 4 langkah
│
├── components/
│   ├── ui/                             # Primitif shadcn/ui
│   ├── layout/                         # Header (Brand + UmrahQMark), Footer, SiteChrome
│   └── shared/                         # PackageCard, ChatWidget, StoreNotice, DialogProvider
│
└── lib/                                # Supabase client, types, store context, utils
```

---

## 4. Referensi Arsitektur Admin Dashboard (Terpisah)

Untuk aplikasi internal terpisah (`admin.umrohq.com`, role `admin`, `operational`, `finance`), stack yang direkomendasikan bila nanti dibuat repositori khusus:
- Next.js App Router + Server Actions + TanStack Query v5 + TanStack Form v1 + Zod + TanStack Table v8 + Recharts v3 + Zustand v5.
- Route groups: `(auth)/` untuk login & `(dashboard)/` untuk halaman terproteksi dengan enforcement berlapis (Middleware → Server Action role check → PostgreSQL RLS).
