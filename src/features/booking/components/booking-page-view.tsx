"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  Info,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  TicketPercent,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/packages";
import { useStore, type PromoVoucher } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Alert } from "@/components/ui/alert";

type Traveler = {
  name: string;
  phone: string;
  gender: "Laki-laki" | "Perempuan";
  relation: string;
};

const emptyTraveler = (relation = "Diri Sendiri"): Traveler => ({
  name: "",
  phone: "",
  gender: "Laki-laki",
  relation,
});

const RELATIONS = ["Diri Sendiri", "Suami / Istri", "Orang Tua", "Anak", "Saudara", "Lainnya"];

export default function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const {
    packages,
    packagesLoading,
    packagesError,
    bankAccounts,
    promotions,
    addBooking,
    updateBookingProof,
  } = useStore();

  const pkg = packages.find((item) => item.id === id);

  // Stepper: 1 = Data Jamaah, 2 = Pembayaran, 3 = Instruksi
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 state
  const [travelers, setTravelers] = useState<Traveler[]>([emptyTraveler()]);
  const [isPersonal, setIsPersonal] = useState(true);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 0: true });
  const [note, setNote] = useState("");

  // Step 2 state
  const [scheme, setScheme] = useState<"dp" | "full">("dp");
  const [dpPercent, setDpPercent] = useState(10);
  const [tenor, setTenor] = useState<12 | 24 | 36>(24);
  const [methodType, setMethodType] = useState<"manual" | "cash">("manual");
  const [selectedBankIdx, setSelectedBankIdx] = useState(0);

  // Promo Voucher state (PRD: diskon hanya berlaku melalui kode voucher / kupon)
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<PromoVoucher | null>(null);
  const [voucherError, setVoucherError] = useState("");
  const [voucherSuccess, setVoucherSuccess] = useState("");

  // Step 3 state
  const [bookingCode, setBookingCode] = useState(
    () =>
      `MP-${new Date().getFullYear().toString().slice(-2)}${String(
        new Date().getMonth() + 1
      ).padStart(2, "0")}${Math.random().toString(36).substring(2, 6).toUpperCase()}01`
  );
  const [createdInDb, setCreatedInDb] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Redirect screen (image copy 29.png)
  const [showProcessing, setShowProcessing] = useState(false);
  const [redirectSec, setRedirectSec] = useState(4);

  useEffect(() => {
    try {
      const savedName = localStorage.getItem("umrahqu-name");
      const savedPhone = localStorage.getItem("umrahqu-phone");
      if (isPersonal && savedName && savedName !== "Jemaah") {
        setTravelers((prev) =>
          prev.map((t, idx) =>
            idx === 0
              ? {
                  ...t,
                  name: t.name || savedName,
                  phone: t.phone || savedPhone || "",
                }
              : t
          )
        );
      }
    } catch {
      // ignore
    }
  }, [isPersonal]);

  useEffect(() => {
    if (!showProcessing) return;
    if (redirectSec <= 0) {
      router.push("/dashboard?tab=orders");
      return;
    }
    const timer = setTimeout(() => setRedirectSec((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [showProcessing, redirectSec, router]);

  if (packagesLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-sm font-medium text-muted-foreground">Memuat detail pemesanan...</p>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Card className="p-8">
          <h1 className="text-lg font-extrabold">Paket tidak ditemukan</h1>
          <p className="mt-2 text-xs text-muted-foreground">
            {packagesError || "Paket sudah tidak tersedia atau telah dihapus."}
          </p>
          <Button asChild className="mt-5">
            <Link href="/">Kembali ke Beranda</Link>
          </Button>
        </Card>
      </div>
    );
  }

  // Computed prices (with voucher discount applied only when a valid coupon code is entered)
  const qty = travelers.length;
  const grossAmount = pkg.price * qty;
  const totalCashback = pkg.cashback * qty;

  const isVoucherStillEligible =
    appliedVoucher !== null &&
    appliedVoucher.active &&
    grossAmount >= appliedVoucher.minBooking;

  const activeVoucher = isVoucherStillEligible ? appliedVoucher : null;
  const voucherDiscount = activeVoucher
    ? Math.min(
        grossAmount,
        activeVoucher.discountType === "percent"
          ? Math.round((grossAmount * activeVoucher.discountValue) / 100)
          : activeVoucher.discountValue
      )
    : 0;

  const totalAmount = Math.max(0, grossAmount - voucherDiscount);
  const dpAmount = scheme === "full" ? totalAmount : Math.round((totalAmount * dpPercent) / 100);
  const remainingAmount = Math.max(0, totalAmount - dpAmount);
  const monthlyEstimate = scheme === "full" ? 0 : Math.round(remainingAmount / tenor);
  const activeBank = bankAccounts[selectedBankIdx] || bankAccounts[0];

  const applyVoucherCode = (rawCode?: string) => {
    const code = (rawCode ?? voucherInput).trim().toUpperCase();
    setVoucherError("");
    setVoucherSuccess("");
    if (!code) {
      setVoucherError("Masukkan kode voucher terlebih dahulu.");
      return;
    }
    const found = promotions.find((p) => p.code.toUpperCase() === code);
    if (!found || !found.active) {
      setAppliedVoucher(null);
      setVoucherError(`Kode voucher "${code}" tidak ditemukan atau sudah tidak aktif.`);
      return;
    }
    if (found.validUntil && new Date(found.validUntil).getTime() < Date.now()) {
      setAppliedVoucher(null);
      setVoucherError(`Kode voucher "${code}" sudah kedaluwarsa.`);
      return;
    }
    if (found.maxUsage !== undefined && found.usageCount >= found.maxUsage) {
      setAppliedVoucher(null);
      setVoucherError(`Kuota penggunaan voucher "${code}" sudah habis.`);
      return;
    }
    if (grossAmount < found.minBooking) {
      setAppliedVoucher(null);
      setVoucherError(
        `Minimum transaksi untuk voucher "${code}" adalah ${formatRupiah(found.minBooking)}.`
      );
      return;
    }
    const estDiscount = Math.min(
      grossAmount,
      found.discountType === "percent"
        ? Math.round((grossAmount * found.discountValue) / 100)
        : found.discountValue
    );
    setVoucherInput(found.code);
    setAppliedVoucher(found);
    setVoucherSuccess(`Voucher ${found.code} berhasil diterapkan (hemat ${formatRupiah(estDiscount)}).`);
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput("");
    setVoucherError("");
    setVoucherSuccess("");
  };

  const isTravelerValid = (t: Traveler) =>
    t.name.trim().length >= 2 && t.phone.trim().length >= 8 && Boolean(t.gender);
  const allTravelersValid = travelers.every(isTravelerValid);

  const changeQty = (delta: number) => {
    setTravelers((prev) => {
      const nextLen = Math.max(1, Math.min(20, prev.length + delta));
      if (nextLen > prev.length) {
        const added = [...prev, emptyTraveler("Saudara")];
        setExpanded((e) => ({ ...e, [nextLen - 1]: true }));
        return added;
      }
      return prev.slice(0, nextLen);
    });
  };

  const updateTraveler = (idx: number, patch: Partial<Traveler>) => {
    setTravelers((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      // ignore
    }
  };

  const paymentLabel =
    methodType === "cash"
      ? "Tunai / Bayar di Kantor"
      : activeBank
      ? `Transfer ${activeBank.bank}`
      : "Transfer Bank";

  const proceedToStep3 = async () => {
    setError("");
    setBusy(true);
    try {
      const code = bookingCode;
      if (!createdInDb) {
        await addBooking({
          id: code,
          packageId: pkg.id,
          packageName: pkg.name,
          price: totalAmount,
          createdAt: new Date().toISOString(),
          status: "Menunggu",
          travelers: travelers.map((t) => ({
            name: t.name.trim(),
            phone: t.phone.trim(),
            gender: t.gender,
            relation: t.relation,
          })),
          paymentMethod: `${paymentLabel} (${
            scheme === "full" ? "Bayar Penuh" : `DP ${dpPercent}% · ${tenor} Bln`
          })${activeVoucher ? ` · Voucher ${activeVoucher.code}` : ""}`,
        });
        setBookingCode(code);
        setCreatedInDb(true);
      }
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gagal membuat pesanan.");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadProof = async () => {
    if (!file) {
      setError("Pilih file bukti transfer terlebih dahulu.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updateBookingProof(bookingCode, file);
      setShowProcessing(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gagal mengunggah bukti pembayaran.");
    } finally {
      setBusy(false);
    }
  };

  // Processing Redirect View (image copy 29.png)
  if (showProcessing) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4 py-14">
        <Card className="w-full p-8 text-center shadow-sm">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-muted text-primary">
            <Clock className="size-8" />
          </div>
          <h1 className="mt-5 text-xl font-extrabold">Pesanan Sedang Diproses</h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Bukti pembayaran Anda telah kami terima dan sedang diproses verifikasinya oleh pihak
            travel.
          </p>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 text-left">
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Kode Pesanan
              </p>
              <p className="font-mono text-sm font-extrabold">{bookingCode}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyText(bookingCode, "redirect")}
            >
              <Copy className="size-3.5" />
              {copiedKey === "redirect" ? "Disalin" : "Salin"}
            </Button>
          </div>

          <div className="mt-6">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Mengarahkan ke detail pesanan...</span>
              <strong className="text-foreground">{redirectSec} detik</strong>
            </div>
            <Progress value={((4 - redirectSec) / 4) * 100} className="h-1.5" />
          </div>

          <p className="mt-4 text-[11px] text-muted-foreground">
            Jika tidak berpindah otomatis,{" "}
            <Link href="/dashboard?tab=orders" className="font-bold text-foreground underline">
              klik di sini
            </Link>
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Beranda
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href="/#paket" className="hover:text-foreground">
          Cari Paket
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/packages/${pkg.id}`} className="hover:text-foreground">
          {pkg.name}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="font-semibold text-foreground">Pembayaran</span>
      </nav>

      {/* Centered 3-step Stepper Card matching image copy 9, 21, 23 */}
      <Card className="mb-6 p-5">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          {[
            { num: 1, label: "Data Jamaah" },
            { num: 2, label: "Pembayaran" },
            { num: 3, label: "Instruksi" },
          ].map((item, idx) => {
            const done = step > item.num;
            const active = step === item.num;
            return (
              <div key={item.num} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-colors",
                      done
                        ? "border-primary bg-primary text-white"
                        : active
                        ? "border-gold bg-primary text-white ring-4 ring-gold/20"
                        : "border-border bg-muted text-muted-foreground"
                    )}
                  >
                    {done ? <Check className="size-4" /> : item.num}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-semibold whitespace-nowrap",
                      active || done ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {item.label}
                  </span>
                </div>
                {idx < 2 && (
                  <div
                    className={cn(
                      "mx-3 -mt-5 h-0.5 flex-1",
                      step > item.num ? "bg-primary" : "bg-border"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {error && (
        <Alert variant="danger" className="mb-5 text-xs">
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="space-y-4 lg:col-span-8">
          {/* STEP 1: DATA JAMAAH */}
          {step === 1 && (
            <>
              <Card className="p-5">
                <p className="text-xs font-bold">Jumlah Jamaah</p>
                <div className="mt-3 flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-full"
                    onClick={() => changeQty(-1)}
                    disabled={qty <= 1}
                  >
                    <Minus className="size-3.5" />
                  </Button>
                  <span className="w-8 text-center text-base font-extrabold">{qty}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-full"
                    onClick={() => changeQty(1)}
                    disabled={qty >= 20}
                  >
                    <Plus className="size-3.5" />
                  </Button>
                  <span className="text-xs text-muted-foreground">Maksimal 20 Jamaah</span>
                </div>
              </Card>

              {travelers.map((t, idx) => {
                const valid = isTravelerValid(t);
                const open = expanded[idx] ?? idx === 0;
                return (
                  <Card key={idx} className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpanded((e) => ({ ...e, [idx]: !open }))}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-muted/30 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-extrabold">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold leading-tight">
                            {t.name.trim() || `Jamaah ${idx + 1}`}
                          </p>
                          <p className="text-[11px] text-muted-foreground">{t.gender}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={valid ? "success" : "warning"} className="text-[10px]">
                          {valid ? "Lengkap" : "Belum Lengkap"}
                        </Badge>
                        {open ? (
                          <ChevronUp className="size-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-4 text-muted-foreground" />
                        )}
                      </div>
                    </button>

                    {open && (
                      <div className="space-y-4 border-t border-border px-5 py-5">
                        {idx === 0 && (
                          <div className="flex items-center gap-3 rounded-xl border border-emerald-brand/30 bg-accent/40 px-4 py-3">
                            <Switch checked={isPersonal} onCheckedChange={setIsPersonal} />
                            <div>
                              <p className="text-xs font-bold">Pesanan Pribadi</p>
                              <p className="text-[11px] text-muted-foreground">
                                Isi data jamaah otomatis dari akun Anda
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <Label>Nama Lengkap (sesuai KTP) *</Label>
                          <Input
                            value={t.name}
                            onChange={(e) => updateTraveler(idx, { name: e.target.value })}
                            placeholder="Masukkan nama lengkap sesuai identitas"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>No. Telepon / WhatsApp *</Label>
                          <Input
                            value={t.phone}
                            onChange={(e) => updateTraveler(idx, { phone: e.target.value })}
                            placeholder="08xxxxxxxxxx"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>Jenis Kelamin *</Label>
                          <div className="grid grid-cols-2 gap-3">
                            {(["Laki-laki", "Perempuan"] as const).map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() => updateTraveler(idx, { gender: g })}
                                className={cn(
                                  "flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer",
                                  t.gender === g
                                    ? "border-primary bg-accent/60 text-primary"
                                    : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                                )}
                              >
                                <UserRound className="size-3.5" /> {g}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label>Hubungan dengan Pemesan</Label>
                          <select
                            value={t.relation}
                            onChange={(e) => updateTraveler(idx, { relation: e.target.value })}
                            className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-ring"
                          >
                            {RELATIONS.map((rel) => (
                              <option key={rel} value={rel}>
                                {rel}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}

              <Card className="p-5 space-y-2">
                <Label>
                  Catatan Tambahan untuk Travel{" "}
                  <span className="font-normal text-muted-foreground">(opsional)</span>
                </Label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tuliskan permintaan khusus atau catatan jamaah kepada pihak travel..."
                />
                <p className="text-[11px] text-muted-foreground">
                  Catatan ini akan tersimpan dan dapat dibaca oleh staf operasional travel.
                </p>
              </Card>
            </>
          )}

          {/* STEP 2: PEMBAYARAN */}
          {step === 2 && (
            <>
              {/* Skema Pembayaran */}
              <Card className="p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-extrabold">Skema Pembayaran</h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      id: "dp" as const,
                      title: "Cicilan Fleksibel",
                      badge: "DP MULAI 10%",
                      desc: "Bayar uang muka terlebih dahulu, sisa pembayaran dicicil tiap bulan.",
                      icon: CreditCard,
                    },
                    {
                      id: "full" as const,
                      title: "Bayar Penuh",
                      badge: "SEKALI BAYAR",
                      desc: "Satu kali pembayaran langsung lunas tanpa kewajiban cicilan bulanan.",
                      icon: CheckCircle2,
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = scheme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScheme(opt.id)}
                        className={cn(
                          "rounded-xl border-2 p-4 text-left transition-all cursor-pointer",
                          active
                            ? "border-primary bg-accent/40"
                            : "border-border bg-card hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Icon className="size-4 text-primary" />
                            <div>
                              <p className="text-xs font-extrabold">{opt.title}</p>
                              <p className="text-[10px] font-bold text-emerald-brand">
                                {opt.badge}
                              </p>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "mt-0.5 size-4 rounded-full border-2 flex items-center justify-center",
                              active ? "border-primary" : "border-border"
                            )}
                          >
                            {active && <span className="size-2 rounded-full bg-primary" />}
                          </span>
                        </div>
                        <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </Card>

              {/* DP & Tenor when Cicilan */}
              {scheme === "dp" && (
                <>
                  <Card className="p-5 space-y-4">
                    <div>
                      <h2 className="text-sm font-extrabold">Nominal Uang Muka (DP)</h2>
                      <p className="text-[11px] text-muted-foreground">
                        Tentukan besaran uang muka untuk mengamankan kursi Anda.
                      </p>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/35 px-4 py-3">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Rp{" "}
                        <strong className="ml-1 text-lg font-extrabold text-foreground">
                          {dpAmount.toLocaleString("id-ID")}
                        </strong>
                      </span>
                      <Badge variant="default">{dpPercent}%</Badge>
                    </div>
                    <div>
                      <p className="mb-2 text-[11px] font-medium text-muted-foreground">
                        Pilihan Cepat DP:
                      </p>
                      <div className="grid grid-cols-5 gap-2">
                        {[10, 20, 30, 40, 50].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDpPercent(pct)}
                            className={cn(
                              "rounded-lg border py-2 text-xs font-bold transition-colors cursor-pointer",
                              dpPercent === pct
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card hover:bg-muted"
                            )}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        Sisa pelunasan{" "}
                        <strong className="text-foreground">{formatRupiah(remainingAmount)}</strong>
                      </span>
                      <span>Dicicil {tenor} bulan</span>
                    </div>
                  </Card>

                  <Card className="p-5 space-y-3">
                    <div>
                      <h2 className="text-sm font-extrabold">Pilihan Tenor Cicilan</h2>
                      <p className="text-[11px] text-muted-foreground">
                        Pilih jangka waktu pelunasan sisa biaya paket.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {([12, 24, 36] as const).map((m) => {
                        const est = Math.round(remainingAmount / m);
                        const active = tenor === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setTenor(m)}
                            className={cn(
                              "rounded-xl border-2 p-3.5 text-left transition-all cursor-pointer",
                              active
                                ? "border-primary bg-accent/40"
                                : "border-border bg-card hover:bg-muted/40"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold">{m} Bulan</span>
                              <span
                                className={cn(
                                  "size-4 rounded-full border-2 flex items-center justify-center",
                                  active ? "border-primary" : "border-border"
                                )}
                              >
                                {active && <span className="size-2 rounded-full bg-primary" />}
                              </span>
                            </div>
                            <p className="mt-2 text-[10px] text-muted-foreground">
                              Estimasi angsuran:
                            </p>
                            <p className="text-xs font-bold text-foreground">
                              {formatRupiah(est)}/bln
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </Card>
                </>
              )}

              {/* Kode Voucher Promo (PRD: diskon hanya melalui kode voucher) */}
              <Card className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-extrabold">
                      <TicketPercent className="size-4 text-emerald-brand" /> Kode Voucher / Promo
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Potongan harga hanya berlaku jika memasukkan kode kupon yang valid.
                    </p>
                  </div>
                </div>

                {activeVoucher ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#b7e4cc] bg-[#eaf8f0] px-4 py-3 text-[#0f5e41] dark:border-[#1e523d] dark:bg-[#103023] dark:text-[#6fd9ac]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Tag className="size-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-extrabold">{activeVoucher.code}</p>
                        <p className="truncate text-[11px]">
                          {activeVoucher.title} · Hemat {formatRupiah(voucherDiscount)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={removeVoucher}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold hover:bg-black/5 cursor-pointer"
                    >
                      <X className="size-3.5" /> Hapus
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                      placeholder="Masukkan kode voucher (mis. UMRAHBAROKAH)"
                      className="font-mono text-xs uppercase"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          applyVoucherCode();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0 h-10 px-4 text-xs font-bold"
                      onClick={() => applyVoucherCode()}
                    >
                      Terapkan
                    </Button>
                  </div>
                )}

                {voucherError && (
                  <p className="text-[11px] font-medium text-destructive">{voucherError}</p>
                )}
                {voucherSuccess && !voucherError && (
                  <p className="text-[11px] font-medium text-emerald-brand">{voucherSuccess}</p>
                )}

                {!activeVoucher && promotions.filter((p) => p.active).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10.5px] text-muted-foreground">Voucher tersedia:</span>
                    {promotions
                      .filter((p) => p.active)
                      .slice(0, 3)
                      .map((promo) => (
                        <button
                          key={promo.code}
                          type="button"
                          onClick={() => applyVoucherCode(promo.code)}
                          className="rounded-md border border-dashed border-emerald-brand/50 bg-accent/40 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-brand transition-colors hover:bg-accent cursor-pointer"
                          title={`Min. ${formatRupiah(promo.minBooking)} — ${promo.title}`}
                        >
                          {promo.code}
                        </button>
                      ))}
                  </div>
                )}
              </Card>

              {/* Metode Pembayaran */}
              <Card className="p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-extrabold">Metode Pembayaran</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Pilih jalur transaksi pembayaran yang Anda kehendaki.
                  </p>
                </div>

                {/* Transfer Bank (Manual) */}
                <div
                  className={cn(
                    "rounded-xl border-2 p-4 transition-colors",
                    methodType === "manual" ? "border-primary bg-accent/25" : "border-border"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setMethodType("manual")}
                    className="flex w-full items-center justify-between text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <Building2 className="size-4" />
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-extrabold">
                          Transfer Bank (Verifikasi Manual)
                          <Badge variant="gold" className="text-[9px]">
                            REKOMENDASI
                          </Badge>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Transfer ke rekening bank resmi travel, lalu unggah bukti transaksi
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "size-4 rounded-full border-2 flex items-center justify-center shrink-0",
                        methodType === "manual" ? "border-primary" : "border-border"
                      )}
                    >
                      {methodType === "manual" && <span className="size-2 rounded-full bg-primary" />}
                    </span>
                  </button>

                  {methodType === "manual" && (
                    <div className="mt-4 space-y-2 border-t border-border/60 pt-3">
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        Pilih Rekening Tujuan:
                      </p>
                      {bankAccounts.map((acc, idx) => {
                        const chosen = idx === selectedBankIdx;
                        return (
                          <div
                            key={`${acc.bank}-${acc.number}`}
                            onClick={() => setSelectedBankIdx(idx)}
                            className={cn(
                              "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                              chosen
                                ? "border-primary bg-card shadow-2xs"
                                : "border-border bg-card/60 hover:bg-card"
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[10px] font-extrabold text-primary">
                                {acc.bank.split("(")[1]?.replace(")", "") || acc.bank.slice(0, 3)}
                              </span>
                              <div className="min-w-0">
                                <p className="flex items-center gap-1.5 text-xs font-extrabold">
                                  <span className="truncate">{acc.bank}</span>
                                  {idx === 0 && (
                                    <Badge variant="gold" className="text-[9px]">
                                      UTAMA
                                    </Badge>
                                  )}
                                </p>
                                <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-foreground">
                                  <span>{acc.number}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void copyText(acc.number, `bank-${idx}`);
                                    }}
                                    className="inline-flex items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                                  >
                                    <Copy className="size-2.5" />
                                    {copiedKey === `bank-${idx}` ? "Disalin" : "Salin"}
                                  </button>
                                </div>
                                <p className="text-[10px] text-muted-foreground">a.n. {acc.owner}</p>
                              </div>
                            </div>
                            <span
                              className={cn(
                                "size-4 shrink-0 rounded-full border-2 flex items-center justify-center",
                                chosen ? "border-primary" : "border-border"
                              )}
                            >
                              {chosen && <span className="size-2 rounded-full bg-primary" />}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Tunai / Bayar di Kantor */}
                <button
                  type="button"
                  onClick={() => setMethodType("cash")}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border-2 p-4 text-left transition-colors cursor-pointer",
                    methodType === "cash"
                      ? "border-primary bg-accent/25"
                      : "border-border hover:bg-muted/30"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                      <Banknote className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold">Tunai / Bayar di Kantor</p>
                      <p className="text-[11px] text-muted-foreground">
                        Pembayaran langsung secara tunai ke kantor operasional travel
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "size-4 shrink-0 rounded-full border-2 flex items-center justify-center",
                      methodType === "cash" ? "border-primary" : "border-border"
                    )}
                  >
                    {methodType === "cash" && <span className="size-2 rounded-full bg-primary" />}
                  </span>
                </button>
              </Card>

              <Card className="p-5 space-y-2">
                <Label>
                  Catatan Tambahan untuk Travel{" "}
                  <span className="font-normal text-muted-foreground">(opsional)</span>
                </Label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Misalnya: permintaan kamar bersebelahan, kursi roda, atau kebutuhan khusus jamaah..."
                />
              </Card>
            </>
          )}

          {/* STEP 3: INSTRUKSI */}
          {step === 3 && (
            <>
              {methodType === "manual" && activeBank && (
                <>
                  <Card className="p-6 space-y-4">
                    <p className="text-[10.5px] font-bold tracking-wider text-muted-foreground uppercase">
                      Rekening Tujuan
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Building2 className="size-5" />
                      </span>
                      <div>
                        <p className="text-sm font-extrabold">{activeBank.bank}</p>
                        <p className="text-xs text-muted-foreground">a.n. {activeBank.owner}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3.5">
                      <div>
                        <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                          Nomor Rekening
                        </p>
                        <p className="font-mono text-xl font-extrabold tracking-wide">
                          {activeBank.number}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyText(activeBank.number, "rek")}
                      >
                        <Copy className="size-3.5" />
                        {copiedKey === "rek" ? "Disalin" : "Salin"}
                      </Button>
                    </div>

                    <div className="umrah-gradient islamic-pattern flex items-center justify-between rounded-xl px-5 py-4 text-white">
                      <div>
                        <p className="text-[10px] font-bold tracking-wider text-white/70 uppercase">
                          Nominal Transfer
                        </p>
                        <p className="text-2xl font-extrabold">{formatRupiah(dpAmount)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(String(dpAmount), "nom")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                      >
                        <Copy className="size-3.5" />
                        {copiedKey === "nom" ? "Disalin" : "Salin"}
                      </button>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      Silakan transfer tepat sesuai nominal yang tertera agar verifikasi dapat
                      diproses dengan cepat.
                    </p>
                  </Card>

                  {/* Upload Bukti Transfer matching image copy 23 & 24 */}
                  <Card className="p-6 space-y-4">
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-extrabold">
                        <Upload className="size-4" /> Unggah Bukti Transfer
                      </h2>
                      <p className="text-[11px] text-muted-foreground">
                        Format file: JPG, PNG, WEBP, atau PDF (maksimal 5MB).
                      </p>
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/25 px-4 py-10 text-center transition-colors hover:border-emerald-brand hover:bg-accent/30">
                      <Upload className="size-7 text-emerald-brand" />
                      <span className="mt-2.5 text-sm font-bold text-foreground">
                        {file ? file.name : "Pilih File Bukti Transfer"}
                      </span>
                      <span className="mt-0.5 text-xs text-muted-foreground">
                        Klik untuk memilih gambar atau dokumen struk bukti transfer
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="sr-only"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                      />
                    </label>

                    <Button
                      type="button"
                      className="w-full h-11"
                      disabled={!file || busy}
                      onClick={handleUploadProof}
                    >
                      {busy ? "Mengunggah..." : "Unggah Bukti Pembayaran"}
                    </Button>
                    <p className="text-center text-[11px] text-muted-foreground">
                      Bukti pembayaran wajib diunggah agar travel dapat segera memverifikasi pesanan
                      Anda.
                    </p>
                  </Card>
                </>
              )}

              {methodType === "cash" && (
                <Card className="p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
                      <Banknote className="size-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold">Bayar Tunai di Kantor Travel</h2>
                      <p className="text-xs text-muted-foreground">
                        Datang ke kantor {pkg.agency} dan bayar langsung sebesar:
                      </p>
                    </div>
                  </div>
                  <p className="text-3xl font-extrabold text-foreground">
                    {formatRupiah(dpAmount)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tunjukkan kode pesanan{" "}
                    <strong className="font-mono text-foreground">{bookingCode}</strong> ke petugas
                    kasir. Pihak travel akan segera mengonfirmasi pembayaran Anda.
                  </p>
                  <Button className="w-full h-11" onClick={() => setShowProcessing(true)}>
                    Selesai, Lihat Status Pesanan
                  </Button>
                </Card>
              )}
            </>
          )}
        </div>

        {/* RIGHT STICKY SUMMARY COLUMN matching image copy 9, 21, 23 */}
        <aside className="lg:col-span-4">
          <Card className="sticky top-20 p-5 space-y-4">
            <h2 className="text-sm font-extrabold">
              {step === 1 ? "Ringkasan Pesanan" : "Ringkasan Pembayaran"}
            </h2>

            {step < 3 && (
              <div className="flex items-center gap-3">
                <img
                  src={pkg.image}
                  alt={pkg.name}
                  className="size-12 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold text-gold">{pkg.agency}</p>
                  <p className="truncate text-xs font-extrabold">{pkg.name}</p>
                </div>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-3 text-xs">
              {step < 3 ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Harga paket</span>
                    <span className="font-bold">{formatRupiah(pkg.price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Jumlah jamaah</span>
                    <span className="font-bold">x{qty} orang</span>
                  </div>
                  {step === 2 && (
                    <>
                      <div className="flex justify-between border-t border-border pt-2">
                        <span className="font-semibold">Total biaya paket</span>
                        <span className="font-extrabold">{formatRupiah(grossAmount)}</span>
                      </div>
                      {activeVoucher && voucherDiscount > 0 && (
                        <div className="flex justify-between text-emerald-brand">
                          <span className="inline-flex items-center gap-1">
                            Voucher <strong className="font-mono text-[10px]">{activeVoucher.code}</strong>
                          </span>
                          <span className="font-bold">-{formatRupiah(voucherDiscount)}</span>
                        </div>
                      )}
                      {activeVoucher && (
                        <div className="flex justify-between border-t border-dashed border-border pt-1.5">
                          <span className="font-bold">Total setelah voucher</span>
                          <span className="font-extrabold">{formatRupiah(totalAmount)}</span>
                        </div>
                      )}
                      {totalCashback > 0 && (
                        <div className="flex justify-between text-gold">
                          <span>Cashback (saat berangkat)</span>
                          <span className="font-bold">+{formatRupiah(totalCashback)}</span>
                        </div>
                      )}
                      {scheme === "dp" && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Uang muka ({dpPercent}%)</span>
                            <span className="font-bold">{formatRupiah(dpAmount)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Sisa dicicil ({tenor} bln)</span>
                            <span className="font-bold">{formatRupiah(remainingAmount)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Angsuran per bulan</span>
                            <span className="font-bold">{formatRupiah(monthlyEstimate)}/bln</span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Metode</span>
                        <span className="font-bold">
                          {methodType === "cash" ? "Tunai" : "Transfer bank"}
                        </span>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Metode</span>
                    <span className="font-bold">
                      {methodType === "cash" ? "Tunai" : "Transfer bank"}
                    </span>
                  </div>
                  {activeVoucher && voucherDiscount > 0 && (
                    <div className="flex justify-between text-emerald-brand">
                      <span>Voucher ({activeVoucher.code})</span>
                      <span className="font-bold">-{formatRupiah(voucherDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tipe</span>
                    <span className="font-bold">{scheme === "full" ? "Bayar Penuh" : "Cicilan"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Uang muka</span>
                    <span className="font-bold">{formatRupiah(dpAmount)}</span>
                  </div>
                  {scheme === "dp" && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tenor</span>
                        <span className="font-bold">{tenor} bulan</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Sisa dicicil</span>
                        <span className="font-bold">{formatRupiah(remainingAmount)}</span>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {step === 1 ? (
              <>
                <div className="flex items-center justify-between rounded-xl bg-muted px-4 py-3">
                  <span className="text-xs font-semibold">Total Pembayaran</span>
                  <span className="text-base font-extrabold">{formatRupiah(totalAmount)}</span>
                </div>
                <Button
                  className="w-full h-11"
                  disabled={!allTravelersValid}
                  onClick={() => {
                    setStep(2);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Lanjutkan ke Pembayaran <ChevronRight className="size-4" />
                </Button>
                {!allTravelersValid && (
                  <p className="text-center text-[11px] text-[#c05621]">
                    Lengkapi nama, no. telepon, dan jenis kelamin seluruh jamaah untuk melanjutkan.
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="umrah-gradient islamic-pattern rounded-xl p-4 text-white">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-white/70 uppercase">
                    <span>
                      {step === 3
                        ? methodType === "cash"
                          ? "Bayar Tunai"
                          : "Transfer Sekarang"
                        : scheme === "full"
                        ? "Total Tagihan"
                        : "Tagihan Uang Muka"}
                    </span>
                    {step === 2 && <span>Hari ini</span>}
                  </div>
                  <p className="mt-1 text-2xl font-extrabold">{formatRupiah(dpAmount)}</p>
                  {step === 2 && (
                    <p className="mt-0.5 text-[10.5px] text-white/70">
                      Dibayar pertama untuk mengonfirmasi pesanan
                    </p>
                  )}
                </div>

                {step === 2 ? (
                  <>
                    <Button className="w-full h-11" disabled={busy} onClick={proceedToStep3}>
                      {busy ? "Memproses..." : "Lanjutkan ke Pembayaran"}
                    </Button>
                    <p className="flex items-center justify-center gap-1 text-[10.5px] text-muted-foreground">
                      <ShieldCheck className="size-3.5 text-emerald-brand" /> Pemesanan resmi langsung
                      ke pihak travel
                    </p>
                  </>
                ) : (
                  <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                    <Info className="size-3.5 shrink-0 mt-0.5" />
                    Pesanan berstatus menunggu pembayaran sampai travel memverifikasi.
                  </p>
                )}
              </>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
