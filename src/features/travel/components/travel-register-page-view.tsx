"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  MapPin,
  Shield,
  Upload,
  UserRound,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { Brand } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Profil Agensi", icon: Building2 },
  { label: "Legalitas", icon: Shield },
  { label: "Penanggung Jawab (PIC)", icon: UserRound },
  { label: "Alamat Kantor", icon: MapPin },
];

function slugifySubdomain(name: string) {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 26);
  return cleaned.length >= 3 ? cleaned : `travel-${Date.now().toString(36).slice(-4)}`;
}

export default function TravelRegistrationPage() {
  const [step, setStep] = useState(0);
  const [userId, setUserId] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [biography, setBiography] = useState("");
  const [operatingSince, setOperatingSince] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const user = data.session?.user;
        if (user) {
          setUserId(user.id);
          setContactEmail(user.email ?? "");
          if (typeof user.user_metadata.full_name === "string") {
            setContactName(user.user_metadata.full_name);
          }
        }
      })
      .catch(() => {
        // Ignore session prefill errors
      });
    return () => {
      active = false;
    };
  }, []);

  const next = () => {
    setError("");
    if (step === 0) {
      if (!agencyName.trim() || !operatingSince.trim()) {
        setError("Lengkapi nama travel/brand agensi dan tahun mulai beroperasi.");
        return;
      }
      const year = Number(operatingSince);
      if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) {
        setError("Masukkan tahun beroperasi yang valid (contoh: 2015).");
        return;
      }
    }
    if (step === 1 && !licenseNumber.trim()) {
      setError("Lengkapi nomor izin PPIU atau legalitas travel.");
      return;
    }
    if (step === 2 && (!contactName.trim() || !contactEmail.trim())) {
      setError("Lengkapi nama dan email penanggung jawab (PIC).");
      return;
    }
    if (step < 3) setStep((c) => c + 1);
  };

  const selectLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0] ?? null;
    setError("");
    if (!chosen) {
      setLogo(null);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(chosen.type)) {
      setError("Logo harus berupa berkas JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }
    if (chosen.size > 2 * 1024 * 1024) {
      setError("Ukuran logo maksimal 2 MB.");
      event.target.value = "";
      return;
    }
    setLogo(chosen);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!city.trim() || !address.trim()) {
      setError("Lengkapi kota dan alamat lengkap kantor travel.");
      return;
    }
    if (!userId) {
      setError("Silakan masuk ke akun Anda terlebih dahulu untuk mengirim pendaftaran travel.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase belum dikonfigurasi pada file .env.");
      return;
    }
    setBusy(true);
    let uploadedPath: string | null = null;
    try {
      if (logo) {
        uploadedPath = `${userId}/logos/${Date.now()}-${logo.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
        const { error: uploadError } = await supabase.storage
          .from("travel-assets")
          .upload(uploadedPath, logo, { contentType: logo.type, upsert: false });
        if (uploadError) throw new Error(`Logo gagal diunggah: ${uploadError.message}`);
      }

      const generatedSubdomain = slugifySubdomain(agencyName);
      const { error: insertError } = await supabase.from("travel_applications").insert({
        agency_name: agencyName.trim(),
        subdomain: generatedSubdomain,
        biography: biography.trim() || `${agencyName.trim()} — Biro perjalanan ibadah umrah.`,
        operating_since: Number(operatingSince),
        quota: 100,
        license_number: licenseNumber.trim(),
        logo_path: uploadedPath,
        contact_name: contactName.trim(),
        contact_email: contactEmail.trim(),
        phone: phone.trim() ? `+62 ${phone.trim().replace(/^\+?62\s*/, "")}` : "-",
        city: city.trim(),
        address: address.trim(),
      });
      if (insertError) throw new Error(insertError.message);
      setComplete(true);
    } catch (reason) {
      if (uploadedPath) {
        await supabase.storage.from("travel-assets").remove([uploadedPath]);
      }
      setError(reason instanceof Error ? reason.message : "Pendaftaran gagal dikirim.");
    } finally {
      setBusy(false);
    }
  };

  const ActiveIcon = STEPS[step].icon;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-[#061b13] px-4 py-10 text-white">
      {/* Subtle deep emerald ambient radial glows matching reference */}
      <div className="pointer-events-none absolute -top-24 left-1/4 size-[420px] rounded-full bg-[#0f4c36]/35 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 size-[420px] rounded-full bg-[#0d3f2c]/40 blur-[120px]" />

      <div className="relative z-10 w-full max-w-[540px]">
        {/* Top brand & heading */}
        <div className="text-center">
          <Brand light className="justify-center text-xl tracking-wider" />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#1f5e45] bg-[#0c2d20]/80 px-3.5 py-1 text-[11px] font-medium text-[#6ce0ad]">
            <CheckCircle2 className="size-3.5" />
            Portal Pendaftaran Kemitraan Biro Umrah
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-[34px]">
            Daftarkan Agensi <span className="text-[#e7ca63]">Travel Anda</span>
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-white/65 sm:text-[13px]">
            Kirimkan profil dan berkas legalitas travel Anda untuk diverifikasi oleh tim kemitraan
            kami.
          </p>
        </div>

        {/* Main White Wizard Card */}
        <Card className="mt-7 overflow-hidden rounded-2xl border-white/10 bg-white p-6 text-[#14241e] shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-7">
          {complete ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#e5f6ee] text-emerald-brand">
                <CheckCircle2 className="size-9" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold">Pendaftaran Berhasil Dikirim!</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#5c6a64]">
                Pengajuan agensi <strong>{agencyName}</strong> sedang diverifikasi oleh tim
                kemitraan UmrahQu.
              </p>
              <Button asChild className="mt-6">
                <Link href="/">Kembali ke Beranda</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit}>
              {/* 4-Step Stepper */}
              <div className="mb-6 grid grid-cols-4 gap-2 border-b border-[#ece7da] pb-5">
                {STEPS.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === step;
                  const done = idx < step;
                  return (
                    <button
                      type="button"
                      key={item.label}
                      onClick={() => idx < step && setStep(idx)}
                      disabled={idx > step}
                      className="flex flex-col items-center gap-1.5 cursor-pointer disabled:cursor-default"
                    >
                      <span
                        className={cn(
                          "flex size-9 items-center justify-center rounded-full transition-colors",
                          active
                            ? "bg-[#0d9468] text-white shadow-sm ring-4 ring-[#0d9468]/15"
                            : done
                            ? "bg-[#e3f5ec] text-[#0d9468]"
                            : "bg-[#f3f4f2] text-[#98a29d]"
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span
                        className={cn(
                          "text-center text-[10px] font-semibold leading-tight",
                          active ? "text-[#0d9468]" : "text-[#8a948f]"
                        )}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Step Heading */}
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#0d9468] uppercase">
                    Langkah {step + 1} dari 4
                  </p>
                  <h2 className="mt-0.5 text-[17px] font-extrabold text-[#14241e]">
                    {STEPS[step].label}
                  </h2>
                </div>
                <span className="flex size-9 items-center justify-center rounded-lg bg-[#e6f6ef] text-[#0d9468]">
                  <ActiveIcon className="size-4" />
                </span>
              </div>

              {/* Step 1: Profil Agensi */}
              {step === 0 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="agencyName"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Nama Travel / Brand Agensi *
                    </Label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#94a09b]" />
                      <Input
                        id="agencyName"
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        placeholder="Contoh: Al-Haramain Tour & Travel"
                        className="h-10 border-[#e4e1d8] bg-[#fafaf8] pl-9 text-xs text-[#14241e] placeholder:text-[#9ea8a3]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="biography"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Biografi / Profil Singkat Travel
                    </Label>
                    <Textarea
                      id="biography"
                      value={biography}
                      onChange={(e) => setBiography(e.target.value)}
                      placeholder="Ceritakan sejarah singkat, keunggulan, dan pengalaman travel Anda..."
                      className="min-h-[82px] border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e] placeholder:text-[#9ea8a3]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="operatingSince"
                        className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                      >
                        Beroperasi Sejak (Tahun) *
                      </Label>
                      <Input
                        id="operatingSince"
                        type="number"
                        value={operatingSince}
                        onChange={(e) => setOperatingSince(e.target.value)}
                        placeholder="Contoh: 2015"
                        className="h-10 border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e] placeholder:text-[#9ea8a3]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="officePhone"
                        className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                      >
                        Nomor Telepon Kantor Travel
                      </Label>
                      <div className="flex h-10 overflow-hidden rounded-lg border border-[#e4e1d8] bg-[#fafaf8] focus-within:border-[#0d9468] focus-within:ring-2 focus-within:ring-[#0d9468]/15">
                        <span className="flex items-center border-r border-[#e4e1d8] bg-[#f4f1ea] px-2.5 text-[11px] font-bold text-[#37423d] shrink-0">
                          ID +62
                        </span>
                        <input
                          id="officePhone"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="812-3456-7890"
                          className="w-full bg-transparent px-3 text-xs text-[#14241e] outline-none placeholder:text-[#9ea8a3]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase">
                      Logo Resmi Travel
                    </Label>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#dfd6c0] bg-[#f2eee3] px-4 py-7 text-center transition-colors hover:border-[#0d9468] hover:bg-[#ecf5f0]">
                      <Upload className="size-5 text-[#68756f]" />
                      <span className="mt-2 text-xs font-semibold text-[#3f4b46]">
                        {logo ? logo.name : "Klik atau seret file ke sini"}
                      </span>
                      <span className="mt-0.5 text-[10.5px] text-[#838f89]">
                        JPG, PNG, WebP (maks. 2MB)
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={selectLogo}
                      />
                    </label>
                    <p className="text-[10.5px] text-[#88948e]">
                      PNG, JPG, atau WebP (Maksimal 2MB)
                    </p>
                  </div>
                </div>
              )}

              {/* Step 2: Legalitas */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="licenseNumber"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Nomor Izin PPIU / Kemenag RI *
                    </Label>
                    <Input
                      id="licenseNumber"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="Contoh: U.123/2020"
                      className="h-10 border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e]"
                    />
                  </div>
                  <Alert variant="gold" className="text-xs">
                    <BadgeCheck className="size-4 shrink-0 mt-0.5" />
                    <span>
                      Pastikan nomor izin PPIU aktif dan terdaftar resmi di sistem Kementerian
                      Agama RI untuk mempercepat proses verifikasi.
                    </span>
                  </Alert>
                </div>
              )}

              {/* Step 3: Penanggung Jawab (PIC) */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="picName"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Nama Lengkap Penanggung Jawab (PIC) *
                    </Label>
                    <Input
                      id="picName"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Masukkan nama lengkap PIC"
                      className="h-10 border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="picEmail"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Email Resmi PIC / Portal *
                    </Label>
                    <Input
                      id="picEmail"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="admin@travelanda.id"
                      className="h-10 border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e]"
                    />
                  </div>
                  {!userId && (
                    <Alert variant="gold" className="text-xs">
                      <span>
                        Anda perlu{" "}
                        <Link href="/login" className="font-bold underline">
                          masuk ke akun
                        </Link>{" "}
                        terlebih dahulu sebelum mengirim pengajuan akhir.
                      </span>
                    </Alert>
                  )}
                </div>
              )}

              {/* Step 4: Alamat Kantor */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="officeCity"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Kota / Kabupaten *
                    </Label>
                    <Input
                      id="officeCity"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Jakarta Selatan"
                      className="h-10 border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="officeAddress"
                      className="text-[10.5px] font-bold tracking-wide text-[#42504a] uppercase"
                    >
                      Alamat Lengkap Kantor *
                    </Label>
                    <Textarea
                      id="officeAddress"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Nama jalan, nomor gedung, kelurahan, kecamatan, kode pos..."
                      className="border-[#e4e1d8] bg-[#fafaf8] text-xs text-[#14241e]"
                    />
                  </div>
                </div>
              )}

              {error && (
                <Alert variant="danger" className="mt-4 py-2.5 text-xs">
                  {error}
                </Alert>
              )}

              {/* Footer Navigation Buttons */}
              <div className="mt-6 flex items-center justify-between border-t border-[#ece7da] pt-5">
                {step === 0 ? (
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a6761] hover:text-[#14241e]"
                  >
                    <ArrowLeft className="size-3.5" /> Batal
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep((c) => Math.max(0, c - 1))}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a6761] hover:text-[#14241e] cursor-pointer"
                  >
                    <ArrowLeft className="size-3.5" /> Kembali
                  </button>
                )}

                {step < 3 ? (
                  <Button
                    type="button"
                    onClick={next}
                    className="h-9 rounded-lg bg-[#0d9468] px-5 text-xs font-bold text-white hover:bg-[#0a7a56]"
                  >
                    Lanjut <ArrowRight className="size-3.5" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={busy}
                    className="h-9 rounded-lg bg-[#0d9468] px-5 text-xs font-bold text-white hover:bg-[#0a7a56]"
                  >
                    {busy ? "Mengirim..." : "Kirim Pendaftaran"}
                    <ArrowRight className="size-3.5" />
                  </Button>
                )}
              </div>
            </form>
          )}
        </Card>

        {/* Bottom Links */}
        <div className="mt-5 space-y-1.5 text-center text-[11.5px] text-white/60">
          <p>
            Sudah terdaftar sebagai mitra aktif?{" "}
            <Link href="/login" className="font-bold text-[#38c994] hover:underline">
              Masuk ke portal
            </Link>
          </p>
          <p>
            <Link href="/register" className="hover:text-white/90">
              ← Daftar sebagai jemaah
            </Link>
          </p>
        </div>
      </div>

      <p className="relative z-10 mt-8 text-[11px] text-white/35">
        © 2026 UmrahQu. Seluruh hak cipta.
      </p>
    </div>
  );
}
