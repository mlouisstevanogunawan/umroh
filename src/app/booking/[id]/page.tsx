"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useId } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Info,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/packages";
import { useStore } from "@/lib/store";
import {
  loadSnapScript,
  formatPaymentType,
  type MidtransSnapResult,
} from "@/lib/midtrans";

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

export default function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const personalBookingId = useId();
  const {
    packages,
    packagesLoading,
    packagesError,
    bankAccounts,
    addBooking,
    updateBookingProof,
  } = useStore();

  const pkg = packages.find((item) => item.id === id);

  // Stepper state: 1 = Data Jamaah, 2 = Pembayaran, 3 = Selesai / Instruksi
  const [step, setStep] = useState(1);

  // Step 1: Traveler State
  const [travelers, setTravelers] = useState<Traveler[]>([emptyTraveler()]);
  const [isPersonalBooking, setIsPersonalBooking] = useState(true);
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({ 0: true });
  const [note, setNote] = useState("");

  // Step 2: Payment State
  const [paymentScheme, setPaymentScheme] = useState<"dp" | "full">("dp");
  const [downPayment, setDownPayment] = useState(20);
  const [selectedTenor, setSelectedTenor] = useState<12 | 24 | 36>(12);
  const [paymentMethodType, setPaymentMethodType] = useState<"midtrans" | "manual" | "cash">("midtrans");
  const [selectedBankIndex, setSelectedBankIndex] = useState(0);

  // Step 3 & Transaction State
  const [bookingId, setBookingId] = useState("");
  const [defaultBookingCode] = useState(
    () =>
      `MP-${new Date().getFullYear().toString().slice(-2)}${(new Date().getMonth() + 1).toString().padStart(2, "0")}${Math.random().toString(36).substring(2, 6).toUpperCase()}01`
  );
  const activeBookingId = bookingId || defaultBookingCode;
  const [file, setFile] = useState<File | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [snapReady, setSnapReady] = useState(false);
  const [midtransResult, setMidtransResult] = useState<MidtransSnapResult | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  // Redirect countdown state for "Pesanan Sedang Diproses" (image copy 29.png)
  const [showRedirectCountdown, setShowRedirectCountdown] = useState(false);
  const [redirectSeconds, setRedirectSeconds] = useState(5);

  // Transfer countdown timer (23h 59m 45s)
  const [timeLeft, setTimeLeft] = useState(86390);

  // Load Midtrans Snap SDK in background on mount
  useEffect(() => {
    loadSnapScript()
      .then(() => setSnapReady(true))
      .catch((err) => console.warn("Midtrans script loading warning:", err));
  }, []);

  // Autofill Jamaah 1 if user logged in
  useEffect(() => {
    try {
      const storedName = localStorage.getItem("umrahqu-name");
      const storedPhone = localStorage.getItem("umrahqu-phone");
      if (storedName && storedName !== "Jemaah" && isPersonalBooking) {
        setTravelers((prev) => {
          if (!prev[0] || prev[0].name) return prev;
          return [
            {
              ...prev[0],
              name: storedName,
              phone: storedPhone || prev[0].phone,
            },
            ...prev.slice(1),
          ];
        });
      }
    } catch {
      // ignore
    }
  }, [isPersonalBooking]);

  // Countdown timer effect for transfer deadline
  useEffect(() => {
    if (step !== 3 || paymentMethodType !== "manual") return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [step, paymentMethodType]);

  // Redirect countdown effect (image copy 29.png)
  useEffect(() => {
    if (!showRedirectCountdown) return;
    if (redirectSeconds <= 0) {
      router.push(`/tracking?code=${bookingId || activeBookingId}`);
      return;
    }
    const timer = setTimeout(() => {
      setRedirectSeconds((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [showRedirectCountdown, redirectSeconds, bookingId, activeBookingId, router]);

  if (!pkg) {
    return (
      <div className="page-width not-found">
        <h1>{packagesLoading ? "Memuat paket..." : "Paket tidak tersedia"}</h1>
        <p>{packagesError || "Paket ini tidak ditemukan atau sudah tidak aktif di database Supabase."}</p>
        <Link className="button button-primary" href="/#paket">
          Kembali ke Katalog Paket
        </Link>
      </div>
    );
  }

  // Live bank accounts from database or default
  const defaultBankAccounts = [
    {
      bank: "Bank Syariah Indonesia (BSI)",
      owner: "PT An Nahl Mandiri Berkah",
      number: "7637456cb3",
    },
    {
      bank: "Bank Rakyat Indonesia (BRI)",
      owner: "PT An Nahl Mandiri Berkah",
      number: "1212122124",
    },
    {
      bank: "Bank Mandiri",
      owner: "PT An Nahl Mandiri Berkah",
      number: "1420018899001",
    },
    {
      bank: "Bank Central Asia (BCA)",
      owner: "PT An Nahl Mandiri Berkah",
      number: "7310899123",
    },
  ];

  const banks = bankAccounts.length > 0 ? bankAccounts : defaultBankAccounts;
  const selectedBank = banks[selectedBankIndex] || banks[0];

  // Financial calculations
  const total = pkg.price * travelers.length;
  const cashbackTotal = (pkg.cashback || 0) * travelers.length;
  const dpAmount =
    paymentScheme === "full" ? total : Math.round((total * downPayment) / 100);
  const remainingInstallment = total - dpAmount;
  const monthlyInstallment = Math.ceil(remainingInstallment / selectedTenor);

  const toggleAccordion = (index: number) => {
    setExpandedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handlePassengerCountChange = (delta: number) => {
    const newCount = travelers.length + delta;
    if (newCount < 1 || newCount > 20) return;

    if (delta > 0) {
      setTravelers((prev) => [
        ...prev,
        emptyTraveler(prev.length === 0 ? "Diri Sendiri" : "Keluarga"),
      ]);
      setExpandedCards((prev) => ({
        ...prev,
        [newCount - 1]: true,
      }));
    } else {
      setTravelers((prev) => prev.slice(0, -1));
    }
  };

  const updateTraveler = (
    index: number,
    field: keyof Traveler,
    value: string
  ) => {
    setTravelers((current) =>
      current.map((traveler, i) =>
        i === index ? { ...traveler, [field]: value } : traveler
      )
    );
  };

  const isTravelerComplete = (person: Traveler) => {
    return person.name.trim().length >= 3 && person.phone.trim().length >= 8;
  };

  const proceedToPayment = () => {
    setError("");
    const invalidIndex = travelers.findIndex((p) => !isTravelerComplete(p));
    if (invalidIndex !== -1) {
      setError(
        `Mohon lengkapi nama lengkap (min. 3 karakter) dan nomor telepon (min. 8 angka) untuk Jamaah ${invalidIndex + 1}.`
      );
      setExpandedCards((prev) => ({ ...prev, [invalidIndex]: true }));
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * Save booking to database and initiate Midtrans Snap payment
   */
  const handleMidtransPayment = async () => {
    setBusy(true);
    setError("");
    setStatusMessage("Menghubungkan ke gateway pembayaran Midtrans Sandbox...");

    try {
      const currentBookingId = activeBookingId;
      setBookingId(currentBookingId);

      // 1. Register booking in database if not registered yet
      await addBooking({
        id: currentBookingId,
        packageId: pkg.id,
        packageName: pkg.name,
        price: total,
        createdAt: new Date().toISOString(),
        status: "Menunggu",
        travelers: travelers.map(({ name, phone, gender, relation }) => ({
          name,
          phone,
          gender,
          relation,
        })),
        paymentMethod: `Midtrans Sandbox (${paymentScheme === "full" ? "Bayar Penuh" : `Cicilan DP ${downPayment}%`})`,
      });

      // 2. Request Midtrans Snap Token
      const tokenRes = await fetch("/api/midtrans/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: currentBookingId,
          packageId: pkg.id,
          packageName: pkg.name,
          amount: dpAmount,
          paymentScheme,
          travelers,
          customer: {
            name: travelers[0]?.name || "Jemaah UmrahQu",
            phone: travelers[0]?.phone || "08123456789",
            email: "jemaah@annahl-travel.com",
          },
        }),
      });

      const tokenData = await tokenRes.json();

      if (!tokenRes.ok || !tokenData.token) {
        throw new Error(tokenData.error || "Gagal mendapatkan token pembayaran Midtrans.");
      }

      // 3. Ensure Snap Script is ready
      await loadSnapScript();

      if (!window.snap) {
        throw new Error("SDK Midtrans Snap gagal dimuat pada peramban.");
      }

      setStatusMessage("Menampilkan jendela pembayaran Midtrans...");

      // 4. Trigger Midtrans Snap popup
      window.snap.pay(tokenData.token, {
        onSuccess: async (result) => {
          setMidtransResult(result);
          setSuccess("Pembayaran berhasil diverifikasi secara instan oleh Midtrans!");
          setStep(3);
          setBusy(false);
          setShowRedirectCountdown(true);

          try {
            await fetch(`/api/midtrans/status?order_id=${result.order_id}`);
          } catch (syncErr) {
            console.warn("Status sync background:", syncErr);
          }
        },
        onPending: async (result) => {
          setMidtransResult(result);
          setSuccess("Pesanan dibuat. Selesaikan pembayaran sesuai Virtual Account / QRIS yang dipilih.");
          setStep(3);
          setBusy(false);

          try {
            await fetch(`/api/midtrans/status?order_id=${result.order_id}`);
          } catch (syncErr) {
            console.warn("Status sync background:", syncErr);
          }
        },
        onError: (result) => {
          setMidtransResult(result);
          setError("Pembayaran ditolak atau terjadi kendala pada Midtrans Sandbox.");
          setBusy(false);
        },
        onClose: () => {
          setStep(3);
          setBusy(false);
          setStatusMessage("");
        },
      });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Gagal memulai pembayaran Midtrans. Silakan coba lagi."
      );
      setBusy(false);
    }
  };

  /**
   * Manual Bank Transfer Booking
   */
  const handleManualBooking = async () => {
    setBusy(true);
    setError("");
    try {
      const newId = activeBookingId;
      await addBooking({
        id: newId,
        packageId: pkg.id,
        packageName: pkg.name,
        price: total,
        createdAt: new Date().toISOString(),
        status: "Menunggu",
        travelers: travelers.map(({ name, phone, gender, relation }) => ({
          name,
          phone,
          gender,
          relation,
        })),
        paymentMethod: `Transfer Bank ${selectedBank.bank} (${paymentScheme === "full" ? "Bayar Penuh" : `Cicilan DP ${downPayment}%`})`,
      });
      setBookingId(newId);
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Pemesanan gagal dibuat. Silakan coba lagi."
      );
    } finally {
      setBusy(false);
    }
  };

  /**
   * Cash at Office Booking
   */
  const handleCashBooking = async () => {
    setBusy(true);
    setError("");
    try {
      const newId = activeBookingId;
      await addBooking({
        id: newId,
        packageId: pkg.id,
        packageName: pkg.name,
        price: total,
        createdAt: new Date().toISOString(),
        status: "Menunggu",
        travelers: travelers.map(({ name, phone, gender, relation }) => ({
          name,
          phone,
          gender,
          relation,
        })),
        paymentMethod: `Tunai di Kantor Cabang (${paymentScheme === "full" ? "Bayar Penuh" : `Cicilan DP ${downPayment}%`})`,
      });
      setBookingId(newId);
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Pemesanan gagal dibuat. Silakan coba lagi."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = (text: string) => {
    if (navigator?.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const uploadProof = async () => {
    if (!file) {
      setError("Pilih berkas bukti transfer terlebih dahulu.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran file maksimal 5 MB.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updateBookingProof(bookingId || activeBookingId, file);
      setSuccess("Bukti transfer berhasil dikirim! Admin travel akan segera memverifikasi pesanan Anda.");
      setShowRedirectCountdown(true);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Bukti pembayaran gagal diunggah."
      );
    } finally {
      setBusy(false);
    }
  };

  const checkLiveStatus = async () => {
    const idToCheck = bookingId || activeBookingId;
    if (!idToCheck) return;
    setIsCheckingStatus(true);
    setError("");
    try {
      const res = await fetch(`/api/midtrans/status?order_id=${idToCheck}`);
      const data = await res.json();
      if (res.ok && data.transaction_status) {
        if (data.is_success) {
          setSuccess("Pembayaran telah berstatus Lunas! Data jemaah telah terkonfirmasi otomatis di database.");
          setShowRedirectCountdown(true);
        } else if (data.transaction_status === "pending") {
          setStatusMessage("Status Midtrans: Menunggu penyelesaian pembayaran oleh jemaah.");
        }
      } else {
        setStatusMessage(data.error || "Belum ada transaksi aktif untuk kode ini.");
      }
    } catch (err) {
      console.warn("Gagal cek status:", err);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const formatSecondsToTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="page-width booking-page">
      {/* Breadcrumb Navigation */}
      <nav className="breadcrumbs" aria-label="Jejak navigasi">
        <Link href="/">Beranda</Link>
        <span>/</span>
        <Link href={`/packages/${pkg.id}`}>{pkg.name}</Link>
        <span>/</span>
        <b>Pemesanan &amp; Pembayaran</b>
      </nav>

      {/* Stepper Progress Header */}
      <div className="booking-stepper-header card">
        <div className={`step-item ${step >= 1 ? "active" : ""}`}>
          <span className="step-circle">{step > 1 ? <Check size={16} /> : "1"}</span>
          <div className="step-text">
            <b>Data Jamaah</b>
            <small>Identitas &amp; Paspor</small>
          </div>
        </div>
        <div className={`step-divider ${step > 1 ? "active" : ""}`} />
        <div className={`step-item ${step >= 2 ? "active" : ""}`}>
          <span className="step-circle">{step > 2 ? <Check size={16} /> : "2"}</span>
          <div className="step-text">
            <b>Pembayaran</b>
            <small>Skema &amp; Metode</small>
          </div>
        </div>
        <div className={`step-divider ${step > 2 ? "active" : ""}`} />
        <div className={`step-item ${step >= 3 ? "active" : ""}`}>
          <span className="step-circle">3</span>
          <div className="step-text">
            <b>Selesai</b>
            <small>Instruksi &amp; Konfirmasi</small>
          </div>
        </div>
      </div>

      <div className="booking-layout">
        {/* Main Form Area */}
        <div className="booking-main">
          {/* ========================================================= */}
          {/* STEP 1: Data Jamaah (matching image copy 9.png)            */}
          {/* ========================================================= */}
          {step === 1 && (
            <div className="step-container tab-fade-in">
              {/* Jumlah Jamaah Counter Card */}
              <section className="card passenger-counter-card">
                <div className="passenger-counter-top">
                  <div>
                    <h3>
                      <Users size={20} className="text-gold" /> Jumlah Jamaah
                    </h3>
                    <p className="muted small">Maksimal 20 Jamaah dalam 1 kali pemesanan.</p>
                  </div>
                  <div className="stepper-counter-box">
                    <button
                      type="button"
                      aria-label="Kurangi jemaah"
                      disabled={travelers.length <= 1}
                      onClick={() => handlePassengerCountChange(-1)}
                      className="counter-btn"
                    >
                      −
                    </button>
                    <span className="counter-val">{travelers.length}</span>
                    <button
                      type="button"
                      aria-label="Tambah jemaah"
                      disabled={travelers.length >= 20}
                      onClick={() => handlePassengerCountChange(1)}
                      className="counter-btn"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Personal order toggle */}
                <div className="personal-order-toggle">
                  <label htmlFor={personalBookingId} className="toggle-label-wrap">
                    <input
                      id={personalBookingId}
                      type="checkbox"
                      checked={isPersonalBooking}
                      onChange={(e) => {
                        setIsPersonalBooking(e.target.checked);
                        if (e.target.checked && travelers[0]) {
                          updateTraveler(0, "relation", "Diri Sendiri");
                        }
                      }}
                    />
                    <span className="toggle-switch-ui" />
                    <span className="toggle-text">
                      <b>Saya memesan untuk diri sendiri</b>
                      <small className="muted">Data Jamaah 1 akan otomatis dicatat sebagai pemesan utama.</small>
                    </span>
                  </label>
                </div>
              </section>

              {/* Accordion Travelers Cards */}
              <div className="travelers-accordion-stack">
                {travelers.map((person, index) => {
                  const isComplete = isTravelerComplete(person);
                  const isExpanded = !!expandedCards[index];

                  return (
                    <section className="card traveler-accordion-card" key={index}>
                      <button
                        type="button"
                        className="accordion-header"
                        onClick={() => toggleAccordion(index)}
                        aria-expanded={isExpanded}
                      >
                        <div className="accordion-title-left">
                          <span className="traveler-index-badge">{index + 1}</span>
                          <div>
                            <b>
                              Jamaah {index + 1}
                              {person.name ? ` — ${person.name}` : ""}
                            </b>
                            <small className="muted">
                              {person.relation || "Diri Sendiri"} · {person.gender}
                            </small>
                          </div>
                        </div>

                        <div className="accordion-header-right">
                          {isComplete ? (
                            <span className="badge-lengkap">
                              <Check size={13} /> Lengkap
                            </span>
                          ) : (
                            <span className="badge-belum">
                              <AlertCircle size={13} /> Belum Lengkap
                            </span>
                          )}
                          <span className="accordion-arrow">
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="accordion-body tab-fade-in">
                          <div className="traveler-form-grid">
                            <label className="form-group">
                              <span>Nama Lengkap (sesuai Paspor / KTP) *</span>
                              <input
                                type="text"
                                value={person.name}
                                onChange={(e) => updateTraveler(index, "name", e.target.value)}
                                placeholder="Contoh: Muhammad Fauzi"
                                required
                              />
                            </label>

                            <label className="form-group">
                              <span>No. Telepon / WhatsApp Aktif *</span>
                              <input
                                type="tel"
                                value={person.phone}
                                onChange={(e) => updateTraveler(index, "phone", e.target.value)}
                                placeholder="Contoh: 08123456789"
                                required
                              />
                            </label>

                            <div className="form-group">
                              <span>Jenis Kelamin *</span>
                              <div className="gender-pills-row">
                                <button
                                  type="button"
                                  className={`gender-pill ${person.gender === "Laki-laki" ? "active" : ""}`}
                                  onClick={() => updateTraveler(index, "gender", "Laki-laki")}
                                >
                                  Laki-laki
                                </button>
                                <button
                                  type="button"
                                  className={`gender-pill ${person.gender === "Perempuan" ? "active" : ""}`}
                                  onClick={() => updateTraveler(index, "gender", "Perempuan")}
                                >
                                  Perempuan
                                </button>
                              </div>
                            </div>

                            <label className="form-group">
                              <span>Hubungan dengan Pemesan *</span>
                              <select
                                value={person.relation}
                                onChange={(e) => updateTraveler(index, "relation", e.target.value)}
                              >
                                <option value="Diri Sendiri">Diri Sendiri</option>
                                <option value="Pasangan (Suami / Istri)">Pasangan (Suami / Istri)</option>
                                <option value="Orang Tua (Ayah / Ibu)">Orang Tua (Ayah / Ibu)</option>
                                <option value="Anak">Anak</option>
                                <option value="Saudara Kandung">Saudara Kandung</option>
                                <option value="Lainnya">Lainnya / Kerabat</option>
                              </select>
                            </label>
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>

              {/* Catatan Khusus Card */}
              <section className="card note-card">
                <label>
                  <b>Catatan Khusus untuk Travel Penyelenggara</b>
                  <small className="muted"> (Opsional - kursi roda, diet khusus, sekamar bersama, dll)</small>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Permintaan kursi roda untuk orang tua dan kamar sekamar bersama keluarga."
                  />
                </label>
              </section>

              {error && (
                <div className="error-message" role="alert">
                  <XCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                className="button button-primary button-full button-lg"
                onClick={proceedToPayment}
              >
                <span>Lanjut ke Pembayaran</span>
                <ArrowRight size={18} />
              </button>
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 2: Pembayaran (matching image copy 25 & 26.png)       */}
          {/* ========================================================= */}
          {step === 2 && (
            <div className="step-container tab-fade-in">
              {/* Skema Pembayaran Section */}
              <section className="card scheme-selection-card">
                <div className="card-heading-clean">
                  <span className="eyebrow">SKEMA PEMBAYARAN FLEKSIBEL</span>
                  <h2>Pilih Skema Pembayaran</h2>
                  <p className="muted small">Tersedia skema cicilan syariah tanpa riba atau bayar lunas langsung.</p>
                </div>

                <div className="scheme-cards-row">
                  {/* Card 1: Cicilan Fleksibel */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`scheme-card-box ${paymentScheme === "dp" ? "selected" : ""}`}
                    onClick={() => setPaymentScheme("dp")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setPaymentScheme("dp");
                    }}
                  >
                    <div className="scheme-card-header">
                      <span className="scheme-badge-dp">DP MULAI 10%</span>
                      {paymentScheme === "dp" && <span className="selected-indicator"><Check size={14} /></span>}
                    </div>
                    <b>Cicilan Fleksibel</b>
                    <p className="muted small">
                      Bayar DP sekarang, cicil sisanya fleksibel tanpa bunga/riba hingga menjelang keberangkatan.
                    </p>
                  </div>

                  {/* Card 2: Bayar Penuh */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`scheme-card-box ${paymentScheme === "full" ? "selected" : ""}`}
                    onClick={() => setPaymentScheme("full")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setPaymentScheme("full");
                    }}
                  >
                    <div className="scheme-card-header">
                      <span className="scheme-badge-full">SEKALI BAYAR</span>
                      {paymentScheme === "full" && <span className="selected-indicator"><Check size={14} /></span>}
                    </div>
                    <b>Bayar Penuh</b>
                    <p className="muted small">
                      Selesaikan 100% biaya paket sekaligus dalam 1 kali transaksi untuk kepastian instan.
                    </p>
                  </div>
                </div>

                {/* Cicilan Details Controls if DP is selected */}
                {paymentScheme === "dp" && (
                  <div className="dp-controls-container tab-fade-in">
                    <div className="dp-slider-header">
                      <span>Tentukan Besaran Uang Muka (DP):</span>
                      <strong className="text-gold">
                        DP {downPayment}% · {formatRupiah(dpAmount)}
                      </strong>
                    </div>

                    <input
                      type="range"
                      min="10"
                      max="50"
                      step="10"
                      value={downPayment}
                      onChange={(e) => setDownPayment(Number(e.target.value))}
                      className="range-slider"
                      aria-label="Pilih persentase DP"
                    />

                    {/* Quick percentage buttons */}
                    <div className="dp-quick-buttons">
                      {[10, 20, 30, 40, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          className={`dp-quick-btn ${downPayment === pct ? "active" : ""}`}
                          onClick={() => setDownPayment(pct)}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>

                    {/* Tenor Options */}
                    <div className="tenor-selection-section">
                      <label className="tenor-label">Pilihan Tenor Cicilan Pelunasan:</label>
                      <div className="tenor-cards-grid">
                        {([12, 24, 36] as const).map((months) => {
                          const perMonth = Math.ceil(remainingInstallment / months);
                          const isSelected = selectedTenor === months;

                          return (
                            <button
                              key={months}
                              type="button"
                              className={`tenor-card ${isSelected ? "selected" : ""}`}
                              onClick={() => setSelectedTenor(months)}
                            >
                              <span className="tenor-months">{months} Bulan</span>
                              <strong className="tenor-amount">{formatRupiah(perMonth)}</strong>
                              <small className="muted">per bulan</small>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Metode Pembayaran Section */}
              <section className="card payment-method-card">
                <div className="card-heading-clean">
                  <span className="eyebrow">METODE PEMBAYARAN RESMI</span>
                  <h2>Pilih Cara Pembayaran</h2>
                  <p className="muted small">Pilih metode yang paling nyaman dan aman untuk Anda.</p>
                </div>

                <div className="method-options-list">
                  {/* Option 1: Midtrans Sandbox */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`method-option-card ${paymentMethodType === "midtrans" ? "selected" : ""}`}
                    onClick={() => setPaymentMethodType("midtrans")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setPaymentMethodType("midtrans");
                    }}
                  >
                    <div className="method-left">
                      <div className="method-icon-box midtrans">
                        <Sparkles size={20} />
                      </div>
                      <div className="method-info">
                        <div className="method-title-badge">
                          <b>Midtrans Payment Gateway</b>
                          <span className="badge-sandbox">Sandbox Active {snapReady ? "✓" : "..."}</span>
                        </div>
                        <p className="muted small">
                          Virtual Account (BCA, Mandiri, BNI, BRI, Permata), QRIS (GoPay/ShopeePay), Kartu Kredit
                        </p>
                        <div className="method-tags">
                          <span>BCA VA</span>
                          <span>Mandiri Bill</span>
                          <span>BRI VA</span>
                          <span>QRIS</span>
                          <span>Instant</span>
                        </div>
                      </div>
                    </div>
                    <div className="method-radio">
                      <span className={`custom-radio ${paymentMethodType === "midtrans" ? "checked" : ""}`} />
                    </div>
                  </div>

                  {/* Option 2: Transfer Bank Manual */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`method-option-card ${paymentMethodType === "manual" ? "selected" : ""}`}
                    onClick={() => setPaymentMethodType("manual")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setPaymentMethodType("manual");
                    }}
                  >
                    <div className="method-left">
                      <div className="method-icon-box manual">
                        <Banknote size={20} />
                      </div>
                      <div className="method-info">
                        <b>Transfer Rekening Bank Manual</b>
                        <p className="muted small">
                          Transfer langsung ke rekening korporat PT An Nahl Mandiri Berkah (BSI / BRI / Mandiri / BCA).
                        </p>
                        <div className="method-tags">
                          <span>BSI</span>
                          <span>BRI</span>
                          <span>Mandiri</span>
                          <span>BCA</span>
                        </div>
                      </div>
                    </div>
                    <div className="method-radio">
                      <span className={`custom-radio ${paymentMethodType === "manual" ? "checked" : ""}`} />
                    </div>
                  </div>

                  {/* Option 3: Tunai / Bayar di Kantor */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`method-option-card ${paymentMethodType === "cash" ? "selected" : ""}`}
                    onClick={() => setPaymentMethodType("cash")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setPaymentMethodType("cash");
                    }}
                  >
                    <div className="method-left">
                      <div className="method-icon-box cash">
                        <Building2 size={20} />
                      </div>
                      <div className="method-info">
                        <b>Tunai / Bayar di Kantor Cabang</b>
                        <p className="muted small">
                          Bayar langsung di kantor cabang resmi PT An Nahl Mandiri Berkah. Dapatkan kuitansi resmi bermaterai.
                        </p>
                        <div className="method-tags">
                          <span>Graha An Nahl Jakarta</span>
                          <span>Kuitansi Resmi</span>
                        </div>
                      </div>
                    </div>
                    <div className="method-radio">
                      <span className={`custom-radio ${paymentMethodType === "cash" ? "checked" : ""}`} />
                    </div>
                  </div>
                </div>

                {/* Sub-view if Manual Bank selected */}
                {paymentMethodType === "manual" && (
                  <div className="manual-bank-selector tab-fade-in">
                    <label className="subheading-label">Pilih Rekening Tujuan Transfer:</label>
                    <div className="bank-account-cards">
                      {banks.map((b, idx) => (
                        <div
                          key={b.number}
                          role="button"
                          tabIndex={0}
                          className={`bank-card-item ${selectedBankIndex === idx ? "selected" : ""}`}
                          onClick={() => setSelectedBankIndex(idx)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") setSelectedBankIndex(idx)}
                          }
                        >
                          <div className="bank-card-top">
                            <Banknote size={16} className="text-gold" />
                            <b>{b.bank}</b>
                          </div>
                          <div className="bank-card-num">{b.number}</div>
                          <small className="muted">a.n. {b.owner}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {error && (
                <div className="error-message" role="alert">
                  <XCircle size={16} />
                  <span>{error}</span>
                </div>
              )}
              {statusMessage && (
                <div className="status-notice">
                  <RefreshCw size={14} className="spin" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Navigation Action Buttons */}
              <div className="booking-nav-buttons">
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setStep(1)}
                  disabled={busy}
                >
                  <ArrowLeft size={16} />
                  <span>Kembali ke Data Jamaah</span>
                </button>

                {paymentMethodType === "midtrans" ? (
                  <button
                    type="button"
                    className="button button-primary button-midtrans"
                    onClick={handleMidtransPayment}
                    disabled={busy}
                  >
                    {busy ? "Menyiapkan Midtrans..." : `Bayar via Midtrans (${formatRupiah(dpAmount)})`}
                    <ArrowRight size={16} />
                  </button>
                ) : paymentMethodType === "manual" ? (
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={handleManualBooking}
                    disabled={busy}
                  >
                    {busy ? "Menyimpan Pesanan..." : "Lanjut ke Instruksi Transfer"}
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={handleCashBooking}
                    disabled={busy}
                  >
                    {busy ? "Memproses..." : "Konfirmasi Pembayaran di Kantor"}
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 3: Instruksi & Konfirmasi                            */}
          {/* ========================================================= */}
          {step === 3 && (
            <div className="step-container tab-fade-in">
              {/* Redirect Countdown Modal/Card (image copy 29.png) */}
              {showRedirectCountdown && (
                <section className="card redirect-countdown-card tab-fade-in">
                  <div className="countdown-icon-circle">
                    <RefreshCw size={32} className="spin text-gold" />
                  </div>
                  <h3>Pesanan Sedang Diproses</h3>
                  <p className="muted">
                    Sistem sedang memverifikasi pesanan Anda. Anda akan dialihkan ke halaman pemantauan pesanan dalam{" "}
                    <b>{redirectSeconds} detik</b>...
                  </p>
                  <Link
                    href={`/tracking?code=${bookingId || activeBookingId}`}
                    className="button button-primary button-small"
                  >
                    Lihat Pesanan Sekarang
                  </Link>
                </section>
              )}

              {/* SCENARIO A: Midtrans Gateway Result / Instructions */}
              {paymentMethodType === "midtrans" && (
                <div className="step3-flow-wrap tab-fade-in">
                  {midtransResult && (midtransResult.transaction_status === "settlement" || midtransResult.transaction_status === "capture") ? (
                    <section className="card receipt-card tab-fade-in">
                      <div className="receipt-success-badge">
                        <CheckCircle2 size={48} className="text-green" />
                        <h2>Pembayaran Berhasil!</h2>
                        <p className="muted">
                          Transaksi Anda telah diverifikasi otomatis oleh Midtrans Sandbox secara realtime.
                        </p>
                      </div>

                      <div className="receipt-box">
                        <div className="receipt-row">
                          <span>Nomor Pesanan</span>
                          <b>{midtransResult.order_id || bookingId}</b>
                        </div>
                        <div className="receipt-row">
                          <span>ID Transaksi Midtrans</span>
                          <code>{midtransResult.transaction_id}</code>
                        </div>
                        <div className="receipt-row">
                          <span>Metode Pembayaran</span>
                          <b>{formatPaymentType(midtransResult.payment_type)}</b>
                        </div>
                        <div className="receipt-row">
                          <span>Nominal Terbayar</span>
                          <strong className="text-green">{formatRupiah(Number(midtransResult.gross_amount))}</strong>
                        </div>
                        <div className="receipt-row">
                          <span>Waktu Transaksi</span>
                          <small>{midtransResult.transaction_time || new Date().toLocaleString("id-ID")}</small>
                        </div>
                        <div className="receipt-row">
                          <span>Status Pesanan</span>
                          <span className="badge-lunas">LUNAS / DIKONFIRMASI</span>
                        </div>
                      </div>

                      <div className="post-booking-links">
                        <Link
                          href={`/tracking?code=${bookingId || activeBookingId}`}
                          className="button button-primary button-full"
                        >
                          <FileText size={16} /> Pantau Progres di Halaman Tracking
                        </Link>
                        <Link href="/dashboard" className="button button-outline button-full">
                          Buka Dashboard Saya
                        </Link>
                      </div>
                    </section>
                  ) : (
                    <section className="card midtrans-pending-card tab-fade-in">
                      <div className="instruction-header">
                        <span className="eyebrow">KODE PESANAN: {bookingId || activeBookingId}</span>
                        <h2>
                          <Clock size={20} className="text-gold" /> Pembayaran via Midtrans Sandbox
                        </h2>
                        <p className="muted small">
                          Pesanan Anda telah tercatat di Supabase dengan status <b>Menunggu</b>.
                        </p>
                      </div>

                      {midtransResult && (
                        <div className="midtrans-result-summary">
                          <div className="receipt-row">
                            <span>Metode Terpilih</span>
                            <b>{formatPaymentType(midtransResult.payment_type)}</b>
                          </div>
                          {midtransResult.va_numbers && midtransResult.va_numbers[0] && (
                            <div className="account-number-box">
                              <div className="account-details">
                                <span>Nomor Virtual Account ({midtransResult.va_numbers[0].bank.toUpperCase()})</span>
                                <b>{midtransResult.va_numbers[0].va_number}</b>
                              </div>
                              <button
                                type="button"
                                className="copy-btn"
                                onClick={() => handleCopy(midtransResult.va_numbers![0].va_number)}
                              >
                                <Copy size={15} />
                                <span>{copied ? "Tersalin!" : "Salin VA"}</span>
                              </button>
                            </div>
                          )}
                          <div className="receipt-row">
                            <span>Tagihan Pembayaran</span>
                            <strong className="text-gold">{formatRupiah(dpAmount)}</strong>
                          </div>
                        </div>
                      )}

                      <div className="simulator-helper-card">
                        <div className="simulator-helper-header">
                          <Sparkles size={16} />
                          <b>Simulasi Pembayaran (Midtrans Simulator)</b>
                        </div>
                        <p className="small muted">
                          Karena menggunakan Midtrans Sandbox, Anda dapat menyelesaikan pembayaran di simulator resmi Midtrans untuk melihat status berubah menjadi <b>Lunas</b> secara otomatis:
                        </p>
                        <a
                          href="https://simulator.sandbox.midtrans.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="simulator-link-btn"
                        >
                          <span>Buka Midtrans Payment Simulator</span>
                          <ExternalLink size={14} />
                        </a>
                      </div>

                      {success && (
                        <div className="success-message">
                          <CheckCircle2 size={18} />
                          <p>{success}</p>
                        </div>
                      )}

                      {error && <div className="error-message">{error}</div>}

                      <div className="midtrans-action-buttons">
                        <button
                          type="button"
                          className="button button-primary button-full"
                          disabled={busy}
                          onClick={handleMidtransPayment}
                        >
                          <CreditCard size={16} /> Buka Ulang Jendela Pembayaran Midtrans
                        </button>

                        <button
                          type="button"
                          className="button button-outline button-full"
                          disabled={isCheckingStatus}
                          onClick={checkLiveStatus}
                        >
                          <RefreshCw size={15} className={isCheckingStatus ? "spin" : ""} />
                          {isCheckingStatus ? "Memeriksa Status..." : "Cek Status Pembayaran Realtime"}
                        </button>
                      </div>

                      <div className="post-booking-links">
                        <Link
                          href={`/tracking?code=${bookingId || activeBookingId}`}
                          className="button button-outline button-full"
                        >
                          <FileText size={15} /> Buka Halaman Tracking Pesanan
                        </Link>
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* SCENARIO B: Transfer Bank Manual (matching image copy 27.png) */}
              {paymentMethodType === "manual" && (
                <div className="manual-flow-stack tab-fade-in">
                  <section className="card bank-instructions-card">
                    <div className="instruction-header">
                      <span className="eyebrow">NOMOR PESANAN: {bookingId || activeBookingId}</span>
                      <h2>Instruksi Transfer Bank</h2>
                      <p className="muted small">Silakan transfer tepat sesuai nominal ke rekening resmi berikut:</p>
                    </div>

                    <div className="transfer-deadline-alert">
                      <Clock size={16} />
                      <span>
                        Selesaikan transfer dalam waktu <b>{formatSecondsToTime(timeLeft)}</b>
                      </span>
                    </div>

                    <div className="account-number-box">
                      <div className="account-details">
                        <span>{selectedBank.bank}</span>
                        <b>{selectedBank.number}</b>
                        <small className="muted">a.n. {selectedBank.owner}</small>
                      </div>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() => handleCopy(selectedBank.number)}
                      >
                        <Copy size={15} />
                        <span>{copied ? "Tersalin!" : "Salin No. Rek"}</span>
                      </button>
                    </div>

                    <div className="transfer-total-box">
                      <div className="total-label-wrap">
                        <span>Total Nominal Ditransfer:</span>
                        <strong className="total-val">{formatRupiah(dpAmount)}</strong>
                      </div>
                      <button
                        type="button"
                        className="copy-btn-outline"
                        onClick={() => handleCopy(dpAmount.toString())}
                      >
                        <Copy size={13} />
                        <span>Salin Nominal</span>
                      </button>
                    </div>

                    <div className="transfer-guide-steps">
                      <b>Panduan Pembayaran:</b>
                      <ol>
                        <li>Buka aplikasi Mobile Banking atau kunjungi ATM terdekat.</li>
                        <li>Pilih menu <b>Transfer Antar Bank</b> atau <b>Transfer Sesama Bank</b>.</li>
                        <li>Masukkan nomor rekening di atas dan nominal tepat <b>{formatRupiah(dpAmount)}</b>.</li>
                        <li>Simpan struk atau tangkapan layar bukti transfer untuk diunggah di bawah ini.</li>
                      </ol>
                    </div>
                  </section>

                  {/* Upload Bukti Transfer Card */}
                  <section className="card upload-proof-card">
                    <div className="card-heading-clean">
                      <h3>
                        <Upload size={18} className="text-gold" /> Unggah Bukti Transfer
                      </h3>
                      <p className="muted small">Format didukung: JPG, PNG, WEBP, atau PDF (maks. 5 MB).</p>
                    </div>

                    <label className="upload-dropzone">
                      <Upload size={32} className="dropzone-icon" />
                      <b>{file ? file.name : "Klik atau seret berkas bukti transfer ke sini"}</b>
                      <small className="muted">
                        {file ? `${(file.size / 1024).toFixed(1)} KB` : "File gambar struk transfer atau PDF"}
                      </small>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                      />
                    </label>

                    {error && (
                      <div className="error-message" role="alert">
                        <XCircle size={15} />
                        <span>{error}</span>
                      </div>
                    )}
                    {success && (
                      <div className="success-message">
                        <CheckCircle2 size={16} />
                        <span>{success}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      className="button button-primary button-full"
                      disabled={busy || !file}
                      onClick={uploadProof}
                    >
                      {busy ? "Mengirimkan Bukti..." : "Kirim Bukti Pembayaran"}
                    </button>

                    <div className="post-booking-links">
                      <Link
                        href={`/tracking?code=${bookingId || activeBookingId}`}
                        className="button button-outline button-full"
                      >
                        <FileText size={15} /> Pantau Progres di Halaman Tracking
                      </Link>
                      <Link href="/dashboard" className="text-link text-center">
                        Buka Dashboard Saya
                      </Link>
                    </div>
                  </section>
                </div>
              )}

              {/* SCENARIO C: Tunai / Bayar di Kantor (matching image copy 28.png) */}
              {paymentMethodType === "cash" && (
                <section className="card cash-office-card tab-fade-in">
                  <div className="instruction-header">
                    <span className="eyebrow">NOMOR PESANAN: {bookingId || activeBookingId}</span>
                    <h2>Instruksi Pembayaran Tunai di Kantor</h2>
                    <p className="muted small">Silakan kunjungi kantor cabang resmi kami untuk menyelesaikan transaksi.</p>
                  </div>

                  <div className="account-number-box">
                    <div className="account-details">
                      <span>Kode Booking Pemesanan:</span>
                      <b className="text-gold">{bookingId || activeBookingId}</b>
                      <small className="muted">Tunjukkan kode ini kepada petugas kasir kantor</small>
                    </div>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => handleCopy(bookingId || activeBookingId)}
                    >
                      <Copy size={15} />
                      <span>{copied ? "Tersalin!" : "Salin Kode"}</span>
                    </button>
                  </div>

                  <div className="office-info-box">
                    <div className="office-item">
                      <MapPin size={18} className="text-gold" />
                      <div>
                        <b>Alamat Kantor Pusat:</b>
                        <p>Graha An Nahl, Jl. TB Simatupang No. 18, Cilandak, Jakarta Selatan 12430</p>
                      </div>
                    </div>

                    <div className="office-item">
                      <Clock size={18} className="text-gold" />
                      <div>
                        <b>Jam Operasional Kasir:</b>
                        <p>Senin – Jumat: 08:30 – 17:00 WIB | Sabtu: 09:00 – 14:00 WIB</p>
                      </div>
                    </div>

                    <div className="office-item">
                      <Phone size={18} className="text-gold" />
                      <div>
                        <b>Kontak Konfirmasi Kedatangan:</b>
                        <p>WhatsApp / Call: +62 812-8888-9999 (Ibu Rahma / Customer Care)</p>
                      </div>
                    </div>
                  </div>

                  <div className="cash-notice">
                    <Info size={16} />
                    <span>
                      Harap membawa KTP asli pemesan dan melakukan pembayaran maksimal 3 hari kerja setelah pemesanan.
                      Petugas akan menyerahkan bukti kuitansi resmi bermaterai dan sertifikat kepesertaan.
                    </span>
                  </div>

                  <div className="post-booking-links">
                    <Link
                      href={`/tracking?code=${bookingId || activeBookingId}`}
                      className="button button-primary button-full"
                    >
                      <FileText size={15} /> Buka Halaman Tracking Pesanan
                    </Link>
                    <Link href="/dashboard" className="button button-outline button-full">
                      Buka Dashboard Saya
                    </Link>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Right Aside: Ringkasan Pemesanan */}
        <aside className="booking-summary-sidebar">
          <div className="card booking-summary">
            <h3>Ringkasan Pemesanan</h3>

            {/* Package snippet */}
            <div className="summary-package">
              <div
                className="summary-thumb"
                style={{ backgroundImage: `url("${pkg.image}")` }}
              />
              <div className="summary-details">
                <span className="summary-agency">{pkg.agency}</span>
                <b>{pkg.name}</b>
                <small className="muted">
                  {pkg.duration} Hari · {pkg.city}
                </small>
              </div>
            </div>

            <div className="summary-separator" />

            {/* Detailed price lines */}
            <div className="summary-lines">
              <div className="summary-line">
                <span>Harga per jemaah</span>
                <b>{formatRupiah(pkg.price)}</b>
              </div>

              <div className="summary-line">
                <span>Jumlah jemaah</span>
                <b>{travelers.length} orang</b>
              </div>

              {cashbackTotal > 0 && (
                <div className="summary-line cashback-line">
                  <span>Cashback ({travelers.length}x)</span>
                  <b className="text-green">−{formatRupiah(cashbackTotal)}</b>
                </div>
              )}

              <div className="summary-line">
                <span>Total Biaya Paket</span>
                <b>{formatRupiah(total)}</b>
              </div>

              {paymentScheme === "dp" && step >= 2 && (
                <>
                  <div className="summary-line dp-breakdown-line">
                    <span>Uang Muka (DP {downPayment}%)</span>
                    <strong className="text-gold">{formatRupiah(dpAmount)}</strong>
                  </div>
                  <div className="summary-line remaining-breakdown-line">
                    <span>Sisa Pelunasan</span>
                    <small className="muted">{formatRupiah(remainingInstallment)}</small>
                  </div>
                  <div className="summary-line tenor-breakdown-line">
                    <span>Estimasi Cicilan ({selectedTenor}x)</span>
                    <small className="muted">{formatRupiah(monthlyInstallment)}/bln</small>
                  </div>
                </>
              )}
            </div>

            <div className="summary-separator" />

            {/* Grand Total Box */}
            <div className="summary-total">
              <small>
                {step === 1
                  ? "TOTAL BIAYA PAKET"
                  : paymentScheme === "full"
                  ? "TAGIHAN PEMBAYARAN PENUH"
                  : `TAGIHAN UANG MUKA (DP ${downPayment}%)`}
              </small>
              <b className="total-highlight">
                {formatRupiah(step === 1 ? total : dpAmount)}
              </b>
            </div>

            <p className="summary-secure">
              <ShieldCheck size={16} /> Pembayaran aman berizin resmi melalui Midtrans Gateway &amp; Supabase Realtime
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
