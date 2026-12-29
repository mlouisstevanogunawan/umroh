-- Opsional: simpan daftar kode voucher (kupon) promo pada tabel app_settings
-- Jalankan di Supabase SQL Editor bila ingin mengelola voucher langsung dari database.
-- Catatan PRD: Diskon hanya berlaku menggunakan kode voucher (tidak ada diskon otomatis).

INSERT INTO public.app_settings (key, value, updated_at)
VALUES (
  'promotions',
  '[
    {
      "code": "UMRAHBAROKAH",
      "title": "Potongan Rp 1.000.000",
      "description": "Berlaku untuk semua paket umrah dengan minimum transaksi Rp 25.000.000.",
      "discountType": "fixed",
      "discountValue": 1000000,
      "minBooking": 25000000,
      "maxUsage": 500,
      "usageCount": 42,
      "validUntil": "2027-12-31",
      "active": true
    },
    {
      "code": "EARLYBIRD500",
      "title": "Early Bird Rp 500.000",
      "description": "Khusus pendaftaran awal dengan minimum transaksi Rp 20.000.000.",
      "discountType": "fixed",
      "discountValue": 500000,
      "minBooking": 20000000,
      "maxUsage": 1000,
      "usageCount": 118,
      "validUntil": "2027-12-31",
      "active": true
    },
    {
      "code": "ROMBONGAN5",
      "title": "Diskon Rombongan 5%",
      "description": "Potongan 5% untuk pemesanan keluarga/grup minimum Rp 60.000.000.",
      "discountType": "percent",
      "discountValue": 5,
      "minBooking": 60000000,
      "maxUsage": 200,
      "usageCount": 19,
      "validUntil": "2027-12-31",
      "active": true
    }
  ]'::jsonb,
  now()
)
ON CONFLICT (key)
DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = now();
