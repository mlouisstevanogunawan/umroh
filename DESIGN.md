# DESIGN.md — HalalTour / UmrahQu Marketplace

> Design contract untuk storefront publik marketplace umrah.
> Perbarui dokumen ini setiap ada keputusan visual yang berubah.

## 1. Product Feel
- Hangat, tenang, terpercaya secara religius — bukan dashboard internal.
- Keputusan cepat: cari paket → bandingkan → pesan.
- Angka harga, tanggal, dan status selalu dominan dibanding dekorasi.

## 2. Color Tokens (`src/app/globals.css`)
- `--color-emerald-deep`: `#0A1F16`
- `--color-emerald-dark`: `#0D3D2B`
- `--color-emerald-glow`: `#1BA784`
- `--color-gold`: `#D4A843`
- `--color-gold-light`: `#F5E6B8`
- `--color-gold-dark`: `#B8922E`
- `--color-ivory`: `#F5F0E6`
- `--color-ivory-soft`: `#FCFAF5`
- `--color-ivory-card`: `#FDFBF6`
- `--color-ivory-border`: `#E5DBC4`
- `--color-ivory-ink`: `#1A241E`
- Auth tokens: `--color-auth-bg`, `--color-auth-card`, `--color-auth-primary`, `--color-auth-border`, `--color-auth-error`, `--color-auth-error-light`, `--color-auth-input-bg`.

## 3. Logo Wordmark (`src/components/header.tsx` & `src/app/icon.svg`)
- Menggunakan komponen `<Brand />` sebagai satu-satunya sumber kebenaran di Header, Mobile Drawer, Footer, Auth, dan Pendaftaran Travel.
- Huruf **`Q`** pada `UMRAHQU` diganti dengan ikon vektor **`UmrahQMark`** (huruf Q bergelombang dengan siluet Ka'bah di dalamnya).

## 4. Typography & Accessibility
- Display/body: Plus Jakarta Sans (`next/font/google`).
- Satu `<h1>` per halaman, landmark `header/nav/main/footer`, `lang="id"`, dan `prefers-reduced-motion` dihormati di `globals.css`.
