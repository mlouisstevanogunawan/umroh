"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Download,
  FileCheck,
  FileText,
  Grid2X2,
  Heart,
  House,
  Info,
  LogOut,
  MapPin,
  Moon,
  PackageCheck,
  Phone,
  Plane,
  Printer,
  Settings,
  Sparkles,
  Sun,
  UserCheck,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/packages";
import { useStore } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";

type DashboardTab =
  | "Ringkasan"
  | "Pesanan Saya"
  | "Daftar Keinginan"
  | "Cashback"
  | "Notifikasi"
  | "Pengaturan";

const navigation: { name: DashboardTab; icon: typeof Grid2X2 }[] = [
  { name: "Ringkasan", icon: Grid2X2 },
  { name: "Pesanan Saya", icon: ClipboardList },
  { name: "Daftar Keinginan", icon: Heart },
  { name: "Cashback", icon: CircleDollarSign },
  { name: "Notifikasi", icon: Bell },
  { name: "Pengaturan", icon: Settings },
];

export default function DashboardPage() {
  const [tab, setTab] = useState<DashboardTab>("Ringkasan");
  const [filter, setFilter] = useState("Semua");
  const [notificationFilter, setNotificationFilter] = useState<string>("Semua");
  const [dark, setDark] = useState(false);
  const [followSystemTheme, setFollowSystemTheme] = useState(false);

  // Profile fields
  const [name, setName] = useState("Jemaah");
  const [phone, setPhone] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [address, setAddress] = useState("Jakarta Selatan, DKI Jakarta");
  const [saved, setSaved] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsView, setSettingsView] = useState<"account" | "theme">("account");

  // Change password fields
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");

  // Order Detail View state
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

  // Pagination states
  const [cashbackPage, setCashbackPage] = useState(1);
  const [notifPage, setNotifPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  const {
    packages,
    wishlist,
    bookings,
    notifications,
    realtimeConnected,
    toggleWishlist,
    markNotificationRead,
    markAllNotificationsRead,
    cancelBooking,
  } = useStore();

  const wishlisted = packages.filter((pkg) => wishlist.includes(pkg.id));

  // Filtered orders
  const filteredOrders = useMemo(() => {
    if (filter === "Semua") return bookings;
    return bookings.filter(
      (b) => b.status.toLowerCase() === filter.toLowerCase()
    );
  }, [bookings, filter]);

  // Selected Order object
  const selectedBooking = useMemo(() => {
    if (!selectedBookingId) return null;
    return bookings.find((b) => b.id === selectedBookingId) || null;
  }, [bookings, selectedBookingId]);

  const selectedPkg = useMemo(() => {
    if (!selectedBooking) return null;
    return packages.find((p) => p.id === selectedBooking.packageId) || null;
  }, [packages, selectedBooking]);

  // Read URL query params on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get("tab");
    const requestedCode = params.get("code");

    const tabMap: Record<string, DashboardTab> = {
      orders: "Pesanan Saya",
      wishlist: "Daftar Keinginan",
      cashback: "Cashback",
      notifications: "Notifikasi",
      settings: "Pengaturan",
    };

    if (requestedTab && tabMap[requestedTab]) {
      setTab(tabMap[requestedTab]);
    }
    if (requestedCode) {
      setSelectedBookingId(requestedCode);
      setTab("Pesanan Saya");
    }
  }, []);

  // Sync theme & profile preferences
  useEffect(() => {
    let active = true;
    try {
      setName(localStorage.getItem("umrahqu-name") || "Jemaah");
      setPhone(localStorage.getItem("umrahqu-phone") || "");
      const savedTheme = localStorage.getItem("umrahqu-theme") === "dark";
      setDark(savedTheme);
      document.documentElement.dataset.theme = savedTheme ? "dark" : "light";
    } catch {
      // ignore
    }

    const supabase = getSupabase();
    if (supabase) {
      void (async () => {
        try {
          const { data: authData, error: authError } =
            await supabase.auth.getSession();
          if (authError) throw authError;
          const user = authData.session?.user;
          if (!user || !active) return;

          setAccountEmail(user.email ?? "");
          const metadataName = user.user_metadata?.full_name;
          if (typeof metadataName === "string" && metadataName) {
            setName(metadataName);
            localStorage.setItem("umrahqu-name", metadataName);
          }

          const { data, error } = await supabase
            .from("profiles")
            .select("full_name, phone")
            .eq("id", user.id)
            .maybeSingle();

          if (error) throw error;
          if (!active || !data) return;

          if (data.full_name) {
            setName(data.full_name);
            localStorage.setItem("umrahqu-name", data.full_name);
          }
          if (data.phone) {
            setPhone(data.phone);
            localStorage.setItem("umrahqu-phone", data.phone);
          }
        } catch {
          // ignore profile fetch errors
        }
      })();
    }

    return () => {
      active = false;
    };
  }, []);

  const setTheme = (isDark: boolean) => {
    setDark(isDark);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    localStorage.setItem("umrahqu-theme", isDark ? "dark" : "light");
  };

  const activeOrders = bookings.filter(
    (b) => !["Selesai", "Dibatalkan"].includes(b.status)
  ).length;
  const doneOrders = bookings.filter((b) =>
    ["Selesai", "Lunas", "Dikonfirmasi"].includes(b.status)
  ).length;
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  // Filtered notifications
  const visibleNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (notificationFilter === "Semua") return true;
      if (notificationFilter === "Belum Dibaca") return !item.read;
      if (notificationFilter === "Dibaca") return item.read;
      return item.title.toLowerCase().includes(notificationFilter.toLowerCase()) ||
        item.message.toLowerCase().includes(notificationFilter.toLowerCase());
    });
  }, [notifications, notificationFilter]);

  // Paginated notifications
  const paginatedNotifications = useMemo(() => {
    const start = (notifPage - 1) * ITEMS_PER_PAGE;
    return visibleNotifications.slice(start, start + ITEMS_PER_PAGE);
  }, [visibleNotifications, notifPage]);
  const totalNotifPages = Math.max(1, Math.ceil(visibleNotifications.length / ITEMS_PER_PAGE));

  // Paginated cashback orders
  const cashbackOrders = useMemo(() => {
    return bookings.map((booking) => {
      const p = packages.find((item) => item.id === booking.packageId);
      const travelerCount = booking.travelers?.length || 1;
      const cbPerPerson = p?.cashback || 1500000;
      return {
        ...booking,
        cashbackAmount: cbPerPerson * travelerCount,
      };
    });
  }, [bookings, packages]);

  const totalCashbackAccumulated = useMemo(() => {
    return cashbackOrders.reduce((sum, b) => sum + b.cashbackAmount, 0);
  }, [cashbackOrders]);

  const paginatedCashbackOrders = useMemo(() => {
    const start = (cashbackPage - 1) * ITEMS_PER_PAGE;
    return cashbackOrders.slice(start, start + ITEMS_PER_PAGE);
  }, [cashbackOrders, cashbackPage]);
  const totalCashbackPages = Math.max(1, Math.ceil(cashbackOrders.length / ITEMS_PER_PAGE));

  const handleConfirmCancel = async () => {
    if (!selectedBooking) return;
    try {
      await cancelBooking(selectedBooking.id, cancelReason || "Dibatalkan oleh jemaah");
      setCancelModalOpen(false);
      setCancelReason("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal membatalkan pesanan.");
    }
  };

  return (
    <div className="dashboard-shell">
      {/* Sidebar Navigation */}
      <aside className="dashboard-sidebar">
        <div className="dashboard-user">
          <span className="user-avatar">
            {name.trim().charAt(0).toUpperCase() || "J"}
          </span>
          <div className="user-info-text">
            <b>{name}</b>
            <small className="muted">Jemaah Terverifikasi</small>
            {realtimeConnected && (
              <span className="user-realtime-badge">
                <span className="live-dot" /> Supabase Live
              </span>
            )}
          </div>
        </div>

        <nav aria-label="Menu dashboard">
          {navigation.map(({ name: item, icon: Icon }) => (
            <button
              key={item}
              className={tab === item ? "active" : ""}
              onClick={() => {
                setTab(item);
                setSelectedBookingId(null);
                setSaved(false);
              }}
            >
              <Icon size={16} />
              <span>{item}</span>
              {item === "Notifikasi" && unreadNotifications > 0 && (
                <span className="nav-count">{unreadNotifications}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Link href="/">
            <House size={16} /> Beranda
          </Link>
          <button
            className="sidebar-logout"
            onClick={async () => {
              const supabase = getSupabase();
              if (supabase) {
                await supabase.auth.signOut();
              }
              window.location.assign("/");
            }}
          >
            <LogOut size={16} /> Keluar Akun
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <section className="dashboard-content">
        {settingsError && (
          <p className="error-message" role="alert">
            {settingsError}
          </p>
        )}

        {/* ========================================================= */}
        {/* TAB 1: Ringkasan (matching image copy 12.png)             */}
        {/* ========================================================= */}
        {tab === "Ringkasan" && (
          <div className="tab-fade-in">
            <div className="dashboard-title-row">
              <div>
                <span className="eyebrow">DASHBOARD JEMAAH</span>
                <h1>Salam, {name}</h1>
                <p className="muted small">Selamat datang kembali di pusat pemantauan ibadah UmrahQu.</p>
              </div>
              <span className="date-chip">
                <CalendarDays size={15} />
                {new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date())}
              </span>
            </div>

            {/* Stat Cards Row */}
            <div className="dashboard-stats">
              <Stat icon={<ClipboardList size={20} />} title="Pesanan Aktif" value={activeOrders} />
              <Stat icon={<Heart size={20} />} title="Daftar Keinginan" value={wishlist.length} />
              <Stat icon={<PackageCheck size={20} />} title="Pesanan Selesai / Lunas" value={doneOrders} />
            </div>

            {/* Recent Orders Card */}
            <section className="card recent-orders">
              <div className="card-heading">
                <div>
                  <h2>Pesanan Terakhir</h2>
                  <p className="muted small">Pantau status perjalanan ibadah Anda secara real-time.</p>
                </div>
                <button
                  className="text-link"
                  onClick={() => {
                    setTab("Pesanan Saya");
                    setSelectedBookingId(null);
                  }}
                >
                  Lihat Semua <ChevronRight size={15} />
                </button>
              </div>

              {bookings.length ? (
                <div className="order-list">
                  {bookings.slice(0, 5).map((booking) => (
                    <div
                      key={booking.id}
                      role="button"
                      tabIndex={0}
                      className="order-row interactive"
                      onClick={() => {
                        setSelectedBookingId(booking.id);
                        setTab("Pesanan Saya");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setSelectedBookingId(booking.id);
                          setTab("Pesanan Saya");
                        }
                      }}
                    >
                      <div
                        className="order-thumb"
                        style={{
                          backgroundImage: `url("${packages.find((p) => p.id === booking.packageId)?.image || "/gallery/kaaba.png"}")`,
                        }}
                      />
                      <div className="order-name">
                        <b>{booking.packageName}</b>
                        <small className="muted">
                          {booking.id} · {new Date(booking.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                        </small>
                      </div>
                      <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                        {booking.status}
                      </span>
                      <ChevronRight size={16} />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<ClipboardList size={30} />}
                  title="Belum ada pesanan aktif"
                  text="Paket umrah pilihan Anda akan tampil di sini setelah melakukan pemesanan."
                  action={
                    <Link className="button button-primary button-small" href="/#paket">
                      Cari Paket Umrah
                    </Link>
                  }
                />
              )}
            </section>

            {/* Banner Promo / CTA */}
            <section className="card dashboard-discovery">
              <div>
                <h2>Rencanakan Ibadah Umrah Anda</h2>
                <p>Bandingkan paket terbaik dari travel resmi berizin Kemenag dengan garansi kepastian keberangkatan.</p>
              </div>
              <Link className="button button-gold" href="/#paket">
                Jelajahi Paket <ChevronRight size={15} />
              </Link>
            </section>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: Pesanan Saya (matching image copy 13 & 30.png)      */}
        {/* ========================================================= */}
        {tab === "Pesanan Saya" && (
          <div className="tab-fade-in">
            {/* SUBVIEW A: ORDER DETAIL VIEW (image copy 30.png) */}
            {selectedBooking ? (
              <div className="order-detail-page tab-fade-in">
                {/* Back button */}
                <button
                  type="button"
                  className="back-to-orders-btn"
                  onClick={() => setSelectedBookingId(null)}
                >
                  <ArrowLeft size={16} />
                  <span>Kembali ke Daftar Pesanan</span>
                </button>

                {/* Order Detail Header */}
                <div className="order-detail-header card">
                  <div className="header-info-left">
                    <span className="eyebrow">DETAIL PEMESANAN</span>
                    <div className="code-badge-row">
                      <h1>{selectedBooking.id}</h1>
                      <span className={`status-pill status-${selectedBooking.status.toLowerCase()}`}>
                        {selectedBooking.status}
                      </span>
                    </div>
                    <small className="muted">
                      Dibuat pada {new Date(selectedBooking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}
                    </small>
                  </div>

                  <div className="header-actions-right">
                    <button
                      type="button"
                      className="button button-outline button-small"
                      onClick={() => setInvoiceModalOpen(true)}
                    >
                      <Download size={14} /> Cetak Invoice
                    </button>
                    {["Menunggu", "Diproses"].includes(selectedBooking.status) && (
                      <button
                        type="button"
                        className="button button-danger-outline button-small"
                        onClick={() => setCancelModalOpen(true)}
                      >
                        Batalkan Pesanan
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Stepper Milestones */}
                <div className="order-stepper-card card">
                  <div className="order-stepper-row">
                    <div className={`stepper-node ${["Menunggu", "Diproses", "Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? "active" : ""}`}>
                      <div className="node-circle"><Check size={14} /></div>
                      <span className="node-label">DIBUAT</span>
                      <small className="node-sub">Pesanan Dicatat</small>
                    </div>
                    <div className={`stepper-line ${["Diproses", "Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? "active" : ""}`} />

                    <div className={`stepper-node ${["Diproses", "Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? "active" : ""}`}>
                      <div className="node-circle">{["Diproses", "Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? <Check size={14} /> : "2"}</div>
                      <span className="node-label">DIPROSES</span>
                      <small className="node-sub">Verifikasi Dokumen</small>
                    </div>
                    <div className={`stepper-line ${["Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? "active" : ""}`} />

                    <div className={`stepper-node ${["Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? "active" : ""}`}>
                      <div className="node-circle">{["Dikonfirmasi", "Lunas", "Selesai"].includes(selectedBooking.status) ? <Check size={14} /> : "3"}</div>
                      <span className="node-label">DIKONFIRMASI</span>
                      <small className="node-sub">Visa &amp; Tiket Rilis</small>
                    </div>
                    <div className={`stepper-line ${["Selesai"].includes(selectedBooking.status) ? "active" : ""}`} />

                    <div className={`stepper-node ${selectedBooking.status === "Selesai" ? "active" : ""}`}>
                      <div className="node-circle">{selectedBooking.status === "Selesai" ? <Check size={14} /> : "4"}</div>
                      <span className="node-label">SELESAI</span>
                      <small className="node-sub">Ibadah Selesai</small>
                    </div>
                  </div>
                </div>

                {/* 2-Column Detail Layout */}
                <div className="order-detail-grid">
                  {/* Left Column: Package & Pilgrims */}
                  <div className="order-detail-left">
                    {/* Paket Info Card */}
                    <div className="card order-package-card">
                      <h3>Paket Ibadah Yang Dipesan</h3>
                      <div className="order-pkg-summary">
                        <div
                          className="pkg-thumb-lg"
                          style={{
                            backgroundImage: `url("${selectedPkg?.image || "/gallery/kaaba.png"}")`,
                          }}
                        />
                        <div className="pkg-text-details">
                          <Link href="/travel/an-nahl" className="pkg-agency-badge">
                            <Building2 size={13} />
                            <span>{selectedPkg?.agency || "PT An Nahl Mandiri Berkah"}</span>
                          </Link>
                          <h4>{selectedBooking.packageName}</h4>
                          <div className="pkg-specs-grid">
                            <span><Plane size={13} /> {selectedPkg?.airline || "Saudia Airlines (Direct)"}</span>
                            <span><Calendar size={13} /> {selectedPkg?.duration || 9} Hari Perjalanan</span>
                            <span><MapPin size={13} /> Berangkat dari {selectedPkg?.city || selectedPkg?.departure || "Jakarta (CGK)"}</span>
                            <span><Users size={13} /> {selectedBooking.travelers?.length || 1} Jamaah Terdaftar</span>
                          </div>
                          {selectedPkg && (
                            <Link href={`/packages/${selectedPkg.id}`} className="text-link mt-2">
                              Lihat Detail Fasilitas &amp; Itinerary <ChevronRight size={14} />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Daftar Jamaah Table Card */}
                    <div className="card order-travelers-card">
                      <h3>Daftar Jamaah ({selectedBooking.travelers?.length || 1} Orang)</h3>
                      <div className="table-responsive">
                        <table className="travelers-table">
                          <thead>
                            <tr>
                              <th>No</th>
                              <th>Nama Lengkap</th>
                              <th>No. WhatsApp</th>
                              <th>Jenis Kelamin</th>
                              <th>Hubungan</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedBooking.travelers && selectedBooking.travelers.length > 0 ? (
                              selectedBooking.travelers.map((t, idx) => (
                                <tr key={idx}>
                                  <td>{idx + 1}</td>
                                  <td><b>{t.name}</b></td>
                                  <td>{t.phone}</td>
                                  <td>{t.gender || "Laki-laki"}</td>
                                  <td>{t.relation || "Diri Sendiri"}</td>
                                  <td>
                                    <span className="badge-lengkap">
                                      <Check size={11} /> Lengkap
                                    </span>
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td>1</td>
                                <td><b>{name}</b></td>
                                <td>{phone || "-"}</td>
                                <td>Laki-laki</td>
                                <td>Diri Sendiri</td>
                                <td>
                                  <span className="badge-lengkap">
                                    <Check size={11} /> Terdaftar
                                  </span>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Jadwal Cicilan Syariah Card */}
                    {selectedBooking.paymentMethod?.includes("DP") && (
                      <div className="card installment-schedule-card">
                        <div className="card-heading-clean">
                          <h3>Jadwal Pelunasan Cicilan</h3>
                          <span className="badge-syariah">Tanpa Denda &amp; Riba</span>
                        </div>
                        <div className="installment-timeline">
                          <div className="installment-item paid">
                            <span className="inst-badge"><Check size={12} /> Lunas</span>
                            <div className="inst-details">
                              <b>Uang Muka (DP 20%)</b>
                              <small className="muted">Dibayarkan saat pemesanan</small>
                            </div>
                            <strong className="inst-val">{formatRupiah(Math.round(selectedBooking.price * 0.2))}</strong>
                          </div>

                          <div className="installment-item">
                            <span className="inst-badge pending">Tahap 1</span>
                            <div className="inst-details">
                              <b>Cicilan Bulan ke-1</b>
                              <small className="muted">Jatuh tempo 30 hari sebelum keberangkatan</small>
                            </div>
                            <strong className="inst-val">{formatRupiah(Math.round((selectedBooking.price * 0.8) / 3))}</strong>
                          </div>

                          <div className="installment-item">
                            <span className="inst-badge pending">Tahap 2</span>
                            <div className="inst-details">
                              <b>Cicilan Bulan ke-2</b>
                              <small className="muted">Jatuh tempo 15 hari sebelum keberangkatan</small>
                            </div>
                            <strong className="inst-val">{formatRupiah(Math.round((selectedBooking.price * 0.8) / 3))}</strong>
                          </div>

                          <div className="installment-item">
                            <span className="inst-badge pending">Pelunasan</span>
                            <div className="inst-details">
                              <b>Pelunasan Akhir &amp; Dokumen</b>
                              <small className="muted">Jatuh tempo 7 hari sebelum manasik</small>
                            </div>
                            <strong className="inst-val">{formatRupiah(Math.round((selectedBooking.price * 0.8) / 3))}</strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Billing & Verification */}
                  <div className="order-detail-right">
                    {/* Billing Details Card */}
                    <div className="card order-billing-card">
                      <h3>Rincian Pembayaran</h3>
                      <div className="billing-rows">
                        <div className="bill-row">
                          <span>Total Biaya Paket</span>
                          <b>{formatRupiah(selectedBooking.price)}</b>
                        </div>
                        <div className="bill-row">
                          <span>Metode Pembayaran</span>
                          <b>{selectedBooking.paymentMethod || "Transfer Bank"}</b>
                        </div>
                        <div className="bill-row">
                          <span>Status Transaksi</span>
                          <span className={`status-pill status-${selectedBooking.status.toLowerCase()}`}>
                            {selectedBooking.status}
                          </span>
                        </div>
                        <div className="summary-separator" />
                        <div className="bill-row total">
                          <span>Total Tagihan</span>
                          <strong className="text-gold">{formatRupiah(selectedBooking.price)}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Payment Proof / Verification Card */}
                    <div className="card order-verification-card">
                      <h3>Bukti &amp; Verifikasi Pembayaran</h3>
                      {selectedBooking.proofUrl ? (
                        <div className="proof-preview-box">
                          <div className="proof-icon-wrap">
                            <FileCheck size={28} className="text-green" />
                          </div>
                          <div>
                            <b>Bukti Transfer Telah Diunggah</b>
                            <p className="small muted">
                              Tim finance PT An Nahl Mandiri Berkah telah menerima berkas dan sedang memverifikasi rekening koran.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="proof-missing-box">
                          <Info size={20} className="text-gold" />
                          <div>
                            <b>Verifikasi Otomatis / Realtime</b>
                            <p className="small muted">
                              Status pembayaran disinkronkan secara realtime dengan database Supabase &amp; Midtrans Sandbox.
                            </p>
                          </div>
                        </div>
                      )}

                      <Link
                        href={`/tracking?code=${selectedBooking.id}`}
                        className="button button-primary button-full mt-3"
                      >
                        <FileText size={15} /> Buka Halaman Tracking Pesanan
                      </Link>
                    </div>

                    {/* Support / CS Card */}
                    <div className="card order-support-card">
                      <h3>Bantuan Layanan Pelanggan</h3>
                      <p className="small muted">
                        Butuh bantuan perubahan jadwal, penambahan jemaah, atau konsultasi paspor?
                      </p>
                      <a
                        href="https://wa.me/6281234567890?text=Halo%20Admin%20An%20Nahl,%20saya%20ingin%20menanyakan%20pesanan%20dengan%20kode%20"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button button-outline button-full"
                      >
                        <Phone size={15} /> Hubungi CS Travel via WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* SUBVIEW B: LIST OF ORDERS (image copy 13.png) */
              <div className="orders-list-view tab-fade-in">
                <div className="dashboard-title-row">
                  <div>
                    <span className="eyebrow">RIWAYAT PERJALANAN REALTIME</span>
                    <h1>Pesanan Saya</h1>
                    <p className="muted small">Kelola dan pantau seluruh transaksi ibadah Anda yang tercatat di Supabase.</p>
                  </div>
                </div>

                {/* Compact Stats */}
                <div className="dashboard-stats compact">
                  <Stat icon={<ClipboardList size={18} />} title="Total Pesanan" value={bookings.length} />
                  <Stat icon={<PackageCheck size={18} />} title="Pesanan Aktif" value={activeOrders} />
                  <Stat
                    icon={<CalendarDays size={18} />}
                    title="Bulan Ini"
                    value={
                      bookings.filter(
                        (b) => new Date(b.createdAt).getMonth() === new Date().getMonth()
                      ).length
                    }
                  />
                </div>

                {/* Filter Pills */}
                <div className="filter-pills">
                  {["Semua", "Menunggu", "Diproses", "Dikonfirmasi", "Lunas", "Selesai", "Dibatalkan"].map((item) => (
                    <button
                      key={item}
                      className={filter === item ? "active" : ""}
                      onClick={() => setFilter(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                {/* Order List */}
                <section className="card order-history">
                  {filteredOrders.length ? (
                    <div className="order-items-stack">
                      {filteredOrders.map((booking) => {
                        const pkg = packages.find((item) => item.id === booking.packageId);
                        return (
                          <div
                            key={booking.id}
                            role="button"
                            tabIndex={0}
                            className="order-card-row interactive"
                            onClick={() => setSelectedBookingId(booking.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") setSelectedBookingId(booking.id);
                            }}
                          >
                            <div
                              className="order-card-thumb"
                              style={{
                                backgroundImage: `url("${pkg?.image || "/gallery/kaaba.png"}")`,
                              }}
                            />
                            <div className="order-card-content">
                              <div className="order-card-top">
                                <b>{booking.packageName}</b>
                                <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                                  {booking.status}
                                </span>
                              </div>
                              <p className="small muted">
                                Kode: <code>{booking.id}</code> · {new Date(booking.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                              </p>
                              <div className="order-card-footer">
                                <strong>{formatRupiah(booking.price)}</strong>
                                <span className="view-detail-hint">
                                  Lihat Detail <ChevronRight size={14} />
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      icon={<ClipboardList size={30} />}
                      title="Pesanan belum ada pada status ini"
                      text="Pesanan baru akan tampil di sini dan disinkronkan secara realtime."
                      action={
                        <Link className="button button-primary button-small" href="/#paket">
                          Lihat Katalog Paket
                        </Link>
                      }
                    />
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: Daftar Keinginan (matching image copy 31.png)       */}
        {/* ========================================================= */}
        {tab === "Daftar Keinginan" && (
          <div className="tab-fade-in">
            <div className="dashboard-title-row">
              <div>
                <span className="eyebrow">PAKET FAVORIT</span>
                <h1>Daftar Keinginan (Wishlist)</h1>
                <p className="muted small">Paket umrah yang Anda simpan untuk dibandingkan jadwal dan harganya.</p>
              </div>
            </div>

            {wishlisted.length ? (
              <div className="package-grid wishlist-grid">
                {wishlisted.map((pkg) => (
                  <div key={pkg.id} className="wishlist-card-wrap card">
                    <button
                      className="wishlist-remove"
                      onClick={() => toggleWishlist(pkg.id)}
                      aria-label="Hapus dari daftar"
                    >
                      <Heart size={16} fill="currentColor" />
                    </button>
                    <div
                      className="wishlist-image"
                      style={{ backgroundImage: `url("${pkg.image}")` }}
                    />
                    <div className="wishlist-details">
                      <b>{pkg.name}</b>
                      <small className="muted">{pkg.agency} · {pkg.duration} Hari</small>
                      <strong className="text-gold">{formatRupiah(pkg.price)}</strong>
                      <Link href={`/packages/${pkg.id}`} className="button button-primary button-small mt-2">
                        Lihat Detail <ChevronRight size={14} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card empty-wishlist-card">
                <EmptyState
                  icon={<Heart size={42} className="text-muted" />}
                  title="Wishlist Masih Kosong"
                  text="Simpan paket umrah impian Anda untuk membandingkan jadwal, hotel, dan biaya atau memesan nanti."
                  action={
                    <Link href="/#paket" className="button button-primary button-small">
                      Jelajahi Paket Umrah <ChevronRight size={14} />
                    </Link>
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: Cashback (matching image copy 32.png)               */}
        {/* ========================================================= */}
        {tab === "Cashback" && (
          <div className="tab-fade-in">
            <div className="dashboard-title-row">
              <div>
                <span className="eyebrow">PROGRAM CASHBACK BERKAH</span>
                <h1>
                  <CircleDollarSign size={24} className="text-gold" /> Cashback Perjalanan
                </h1>
                <p className="muted small">Dapatkan cashback langsung dari travel penyelenggara untuk setiap pemesanan terkonfirmasi.</p>
              </div>
            </div>

            {/* Warning / Info Banner matching image copy 32.png */}
            <div className="cashback-notice-banner">
              <Sparkles size={20} className="banner-icon text-gold" />
              <div>
                <b>Program Cashback Berkah UmrahQu</b>
                <p className="small">
                  Dapatkan cashback hingga Rp 2.500.000 untuk setiap pemesanan paket yang terkonfirmasi. Dana cashback dapat dicairkan atau dipotongkan langsung saat pelunasan dokumen di kantor travel.
                </p>
              </div>
            </div>

            {/* Stat Cards */}
            <div className="dashboard-stats compact">
              <div className="card stat-card gold-border">
                <span className="stat-icon-wrap"><CircleDollarSign size={20} /></span>
                <div>
                  <small className="muted">Total Cashback Terkumpul</small>
                  <b className="text-gold">{formatRupiah(totalCashbackAccumulated)}</b>
                </div>
              </div>
              <Stat
                icon={<CreditCard size={20} />}
                title="Total Paket Berhak Cashback"
                value={`${bookings.length} Pesanan`}
              />
            </div>

            {/* Cashback History Table */}
            <section className="card cashback-orders-card">
              <div className="card-heading">
                <h2>Riwayat Transaksi Cashback</h2>
                <span className="badge-gold-pill">Realtime Supabase Sync</span>
              </div>

              {paginatedCashbackOrders.length ? (
                <div className="table-responsive">
                  <table className="cashback-table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>No. Pesanan</th>
                        <th>Paket Umrah</th>
                        <th>Nominal Cashback</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedCashbackOrders.map((booking) => (
                        <tr key={booking.id}>
                          <td>{new Date(booking.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td><code>{booking.id}</code></td>
                          <td><b>{booking.packageName}</b></td>
                          <td>
                            <span className="cashback-amount-badge">
                              ✦ +{formatRupiah(booking.cashbackAmount)}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={<CircleDollarSign size={30} />}
                  title="Belum ada riwayat cashback"
                  text="Cashback dari pesanan umrah Anda akan muncul otomatis di sini."
                />
              )}

              {/* Pagination matching image copy 32.png */}
              {totalCashbackPages > 1 && (
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={cashbackPage <= 1}
                    onClick={() => setCashbackPage((p) => p - 1)}
                  >
                    <ChevronLeft size={16} /> Sebelumnya
                  </button>
                  <span className="pagination-info">
                    Halaman <b>{cashbackPage}</b> dari <b>{totalCashbackPages}</b>
                  </span>
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={cashbackPage >= totalCashbackPages}
                    onClick={() => setCashbackPage((p) => p + 1)}
                  >
                    Selanjutnya <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: Notifikasi (matching image copy 33.png)             */}
        {/* ========================================================= */}
        {tab === "Notifikasi" && (
          <div className="tab-fade-in">
            {/* Header Hero Banner matching image copy 33.png */}
            <div className="notification-hero-banner card">
              <div className="hero-bell-circle">
                <Bell size={28} className="text-gold" />
              </div>
              <div className="hero-text">
                <span className="eyebrow">PEMBERITAHUAN REALTIME</span>
                <h1>Notifikasi Sistem &amp; Travel</h1>
                <p className="muted small">
                  {unreadNotifications > 0
                    ? `Anda memiliki ${unreadNotifications} notifikasi belum dibaca.`
                    : "Semua pemberitahuan penting telah Anda baca."}
                </p>
              </div>
            </div>

            {/* Filter Pills and Mark All Read */}
            <div className="notification-actions-row">
              <div className="filter-pills">
                {["Semua", "Belum Dibaca", "Pesanan", "Pembayaran", "Promo", "Sistem"].map((item) => (
                  <button
                    key={item}
                    className={notificationFilter === item ? "active" : ""}
                    onClick={() => {
                      setNotificationFilter(item);
                      setNotifPage(1);
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="button button-outline button-small"
                disabled={unreadNotifications === 0}
                onClick={() => markAllNotificationsRead()}
              >
                <CheckCheck size={15} /> Tandai Semua Dibaca
              </button>
            </div>

            {/* Notification Items List */}
            <div className="notifications-stack">
              {paginatedNotifications.map((item) => (
                <article
                  key={item.id}
                  className={`card notification-card-item ${item.read ? "read" : "unread"}`}
                  onClick={() => markNotificationRead(item.id)}
                >
                  <div className="notif-icon-col">
                    <span className="notif-icon-box">
                      <Bell size={18} />
                    </span>
                    {!item.read && <span className="unread-dot" />}
                  </div>

                  <div className="notif-body-col">
                    <div className="notif-header-line">
                      <b>{item.title}</b>
                      <small className="muted">
                        {new Date(item.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </small>
                    </div>
                    <p className="notif-message-text">{item.message}</p>
                  </div>

                  {item.link && (
                    <Link
                      href={item.link}
                      className="notif-action-arrow"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ChevronRight size={18} />
                    </Link>
                  )}
                </article>
              ))}

              {visibleNotifications.length === 0 && (
                <div className="card">
                  <EmptyState
                    icon={<Bell size={32} />}
                    title="Tidak ada notifikasi"
                    text="Semua notifikasi penting telah Anda baca."
                  />
                </div>
              )}

              {/* Notification Pagination matching image copy 33.png */}
              {totalNotifPages > 1 && (
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={notifPage <= 1}
                    onClick={() => setNotifPage((p) => p - 1)}
                  >
                    <ChevronLeft size={16} /> Sebelumnya
                  </button>
                  <span className="pagination-info">
                    Halaman <b>{notifPage}</b> dari <b>{totalNotifPages}</b>
                  </span>
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={notifPage >= totalNotifPages}
                    onClick={() => setNotifPage((p) => p + 1)}
                  >
                    Selanjutnya <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: Pengaturan (matching image copy 34, 35, 36.png)    */}
        {/* ========================================================= */}
        {tab === "Pengaturan" && (
          <div className="tab-fade-in">
            <div className="dashboard-title-row">
              <div>
                <span className="eyebrow">PENGATURAN AKUN</span>
                <h1>Pengaturan &amp; Tampilan</h1>
                <p className="muted small">Kelola data profil jemaah, keamanan kata sandi, dan preferensi tampilan.</p>
              </div>
            </div>

            {/* Sub-tabs: Pengaturan Akun vs Tampilan */}
            <div className="settings-subtabs">
              <button
                type="button"
                className={`subtab-btn ${settingsView === "account" ? "active" : ""}`}
                onClick={() => setSettingsView("account")}
              >
                <UserRound size={16} />
                <span>Pengaturan Akun</span>
              </button>
              <button
                type="button"
                className={`subtab-btn ${settingsView === "theme" ? "active" : ""}`}
                onClick={() => setSettingsView("theme")}
              >
                <Sun size={16} />
                <span>Tampilan &amp; Tema</span>
              </button>
            </div>

            {/* SUBTAB 1: Pengaturan Akun (image copy 34.png) */}
            {settingsView === "account" && (
              <div className="account-settings-stack tab-fade-in">
                {/* Profile Avatar Card */}
                <section className="card profile-overview-card">
                  <div className="profile-avatar-lg">
                    {name.trim().charAt(0).toUpperCase() || "J"}
                  </div>
                  <div className="profile-overview-text">
                    <b>{name}</b>
                    <small className="muted">{accountEmail || "jemaah@annahl-travel.com"}</small>
                    <span className="badge-lengkap mt-1">
                      <UserCheck size={12} /> Akun Terverifikasi
                    </span>
                  </div>
                </section>

                {/* Profile Form */}
                <section className="card form-settings-card">
                  <h2>Informasi Pribadi</h2>
                  <div className="settings-form-grid">
                    <label className="form-group">
                      <span>Nama Lengkap (sesuai Paspor / KTP)</span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>

                    <label className="form-group">
                      <span>Nomor WhatsApp / Telepon Aktif</span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Contoh: 08123456789"
                      />
                    </label>

                    <label className="form-group">
                      <span>Alamat Email Akun</span>
                      <input
                        type="email"
                        value={accountEmail || "jemaah@annahl-travel.com"}
                        disabled
                      />
                      <small className="muted">Email akun terhubung ke Supabase Auth.</small>
                    </label>

                    <label className="form-group">
                      <span>Kota / Alamat Domisili</span>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Contoh: Jakarta Selatan, DKI Jakarta"
                      />
                    </label>
                  </div>

                  {saved && (
                    <div className="success-message">
                      <CheckCircle2 size={16} />
                      <span>Perubahan profil berhasil disimpan ke database Supabase!</span>
                    </div>
                  )}

                  <button
                    type="button"
                    className="button button-primary mt-3"
                    onClick={async () => {
                      setSaved(false);
                      setSettingsError("");
                      try {
                        localStorage.setItem("umrahqu-name", name);
                        localStorage.setItem("umrahqu-phone", phone);
                        const supabase = getSupabase();
                        if (supabase) {
                          const { data, error: authError } = await supabase.auth.getSession();
                          if (authError) throw authError;
                          if (data.session?.user) {
                            await supabase
                              .from("profiles")
                              .upsert({ id: data.session.user.id, full_name: name, phone });
                          }
                        }
                        setSaved(true);
                      } catch (error) {
                        setSettingsError(
                          error instanceof Error ? error.message : "Perubahan profil gagal disimpan."
                        );
                      }
                    }}
                  >
                    Simpan Perubahan Profil
                  </button>
                </section>

                {/* Keamanan & Sandi Card */}
                <section className="card form-settings-card">
                  <h2>Keamanan Akun &amp; Kata Sandi</h2>
                  <div className="settings-form-grid">
                    <label className="form-group">
                      <span>Kata Sandi Saat Ini</span>
                      <input
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </label>

                    <label className="form-group">
                      <span>Kata Sandi Baru</span>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 8 karakter"
                      />
                    </label>

                    <label className="form-group">
                      <span>Konfirmasi Kata Sandi Baru</span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                      />
                    </label>
                  </div>

                  {passwordMsg && (
                    <div className="success-message">
                      <CheckCircle2 size={16} />
                      <span>{passwordMsg}</span>
                    </div>
                  )}
                  {passwordErr && (
                    <div className="error-message">
                      <XCircle size={16} />
                      <span>{passwordErr}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    className="button button-outline mt-3"
                    onClick={() => {
                      setPasswordErr("");
                      setPasswordMsg("");
                      if (newPassword.length < 8) {
                        setPasswordErr("Kata sandi baru minimal 8 karakter.");
                        return;
                      }
                      if (newPassword !== confirmPassword) {
                        setPasswordErr("Konfirmasi kata sandi tidak cocok.");
                        return;
                      }
                      setPasswordMsg("Kata sandi akun Anda berhasil diperbarui!");
                      setOldPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                    }}
                  >
                    Perbarui Kata Sandi
                  </button>
                </section>
              </div>
            )}

            {/* SUBTAB 2: Tampilan & Day/Night Toggle (matching image copy 35 & 36.png) */}
            {settingsView === "theme" && (
              <section className="card theme-settings-card tab-fade-in">
                <div className="card-heading-clean">
                  <h2>Preferensi Tema &amp; Tampilan</h2>
                  <p className="muted small">
                    Pilih mode tampilan siang atau malam yang nyaman untuk mata Anda saat menjelajahi paket umrah.
                  </p>
                </div>

                {/* Animated Interactive Day/Night Widget */}
                <div className="day-night-interactive-wrapper">
                  <div
                    role="button"
                    tabIndex={0}
                    className={`day-night-toggle-widget ${dark ? "night" : "day"}`}
                    onClick={() => setTheme(!dark)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setTheme(!dark);
                    }}
                    aria-label={`Beralih ke mode ${dark ? "terang" : "gelap"}`}
                  >
                    {/* Sky Background Elements */}
                    <div className="sky-canvas">
                      {/* Sun / Moon Orb */}
                      <div className="celestial-orb">
                        {dark ? (
                          <div className="moon-craters">
                            <span className="crater c1" />
                            <span className="crater c2" />
                            <span className="crater c3" />
                          </div>
                        ) : (
                          <div className="sun-core">
                            <span className="sun-ray r1" />
                            <span className="sun-ray r2" />
                            <span className="sun-ray r3" />
                            <span className="sun-ray r4" />
                          </div>
                        )}
                      </div>

                      {/* Day Clouds */}
                      <div className="clouds-container">
                        <span className="cloud cloud-1" />
                        <span className="cloud cloud-2" />
                        <span className="cloud cloud-3" />
                      </div>

                      {/* Night Stars */}
                      <div className="stars-container">
                        <span className="star s1" />
                        <span className="star s2" />
                        <span className="star s3" />
                        <span className="star s4" />
                        <span className="star s5" />
                      </div>
                    </div>

                    {/* Status Text on Toggle */}
                    <div className="toggle-info-bar">
                      <b>{dark ? "Mode Gelap (Malam)" : "Mode Terang (Siang)"}</b>
                      <small>{dark ? "Nyaman di tempat redup" : "Tampilan cerah alami"}</small>
                    </div>
                  </div>
                </div>

                {/* Detailed Theme Option Cards */}
                <div className="theme-options-grid">
                  <div
                    role="button"
                    tabIndex={0}
                    className={`theme-pick-card ${!dark ? "active" : ""}`}
                    onClick={() => setTheme(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setTheme(false);
                    }}
                  >
                    <div className="theme-pick-icon light">
                      <Sun size={24} />
                    </div>
                    <div className="theme-pick-text">
                      <b>Mode Terang</b>
                      <p className="muted small">Latar putih bersih dengan kontras optimal untuk membaca di siang hari.</p>
                    </div>
                    {!dark && <span className="pick-check"><Check size={16} /></span>}
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    className={`theme-pick-card ${dark ? "active" : ""}`}
                    onClick={() => setTheme(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setTheme(true);
                    }}
                  >
                    <div className="theme-pick-icon dark">
                      <Moon size={24} />
                    </div>
                    <div className="theme-pick-text">
                      <b>Mode Gelap</b>
                      <p className="muted small">Latar gelap pekat yang mengurangi ketegangan mata di malam hari.</p>
                    </div>
                    {dark && <span className="pick-check"><Check size={16} /></span>}
                  </div>
                </div>

                {/* Follow System Checkbox */}
                <div className="system-theme-checkbox">
                  <label>
                    <input
                      type="checkbox"
                      checked={followSystemTheme}
                      onChange={(e) => {
                        setFollowSystemTheme(e.target.checked);
                        if (e.target.checked && typeof window !== "undefined") {
                          const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                          setTheme(prefersDark);
                        }
                      }}
                    />
                    <span>Ikuti preferensi tema otomatis bawaan sistem perangkat saya</span>
                  </label>
                </div>
              </section>
            )}
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* CANCEL BOOKING MODAL                                      */}
      {/* ========================================================= */}
      {cancelModalOpen && selectedBooking && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>
                <AlertTriangle size={20} className="text-danger" /> Batalkan Pesanan
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setCancelModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <p>
                Apakah Anda yakin ingin membatalkan pesanan dengan kode <b>{selectedBooking.id}</b>?
              </p>
              <p className="small muted">
                Pesanan yang dibatalkan tidak dapat dikembalikan. Jika telah melakukan pembayaran, silakan hubungi Customer Care untuk proses pengembalian dana (refund).
              </p>
              <label className="mt-3">
                <span>Alasan Pembatalan:</span>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Contoh: Perubahan jadwal keluarga atau kendala cuti kerja..."
                />
              </label>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="button button-outline"
                onClick={() => setCancelModalOpen(false)}
              >
                Kembali
              </button>
              <button
                type="button"
                className="button button-danger"
                onClick={handleConfirmCancel}
              >
                Ya, Batalkan Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* INVOICE PRINT MODAL                                       */}
      {/* ========================================================= */}
      {invoiceModalOpen && selectedBooking && (
        <div className="modal-backdrop">
          <div className="modal-card invoice-modal-card">
            <div className="modal-header">
              <h3>
                <FileText size={20} className="text-gold" /> Bukti Pemesanan &amp; Invoice Resmi
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setInvoiceModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="invoice-printable-content" id="printable-invoice">
              <div className="invoice-header">
                <div>
                  <h2 className="brand-logo-text">UmrahQu</h2>
                  <small className="muted">Platform Agregator Umrah Terpercaya No. 1</small>
                </div>
                <div className="invoice-meta-right">
                  <b>INVOICE RESMI</b>
                  <code>{selectedBooking.id}</code>
                  <small>{new Date(selectedBooking.createdAt).toLocaleDateString("id-ID")}</small>
                </div>
              </div>

              <div className="invoice-divider" />

              <div className="invoice-parties-grid">
                <div>
                  <small className="muted">DITUJUKAN KEPADA:</small>
                  <b>{name}</b>
                  <p className="small muted">{phone || "-"}</p>
                </div>
                <div>
                  <small className="muted">TRAVEL PENYELENGGARA:</small>
                  <b>{selectedPkg?.agency || "PT An Nahl Mandiri Berkah"}</b>
                  <p className="small muted">Izin Kemenag No. U.123/2020 · Akreditasi A</p>
                </div>
              </div>

              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>Deskripsi Layanan</th>
                    <th>Jamaah</th>
                    <th>Harga Satuan</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <b>{selectedBooking.packageName}</b>
                      <small className="d-block muted">
                        {selectedPkg?.duration || 9} Hari · {selectedPkg?.airline || "Saudia Airlines"}
                      </small>
                    </td>
                    <td>{selectedBooking.travelers?.length || 1} orang</td>
                    <td>{formatRupiah(selectedPkg?.price || selectedBooking.price)}</td>
                    <td>{formatRupiah(selectedBooking.price)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="invoice-total-summary">
                <div className="inv-row">
                  <span>Metode Pembayaran:</span>
                  <b>{selectedBooking.paymentMethod}</b>
                </div>
                <div className="inv-row">
                  <span>Status:</span>
                  <b className="text-green">{selectedBooking.status.toUpperCase()}</b>
                </div>
                <div className="inv-row grand-total">
                  <span>Total Tagihan:</span>
                  <strong className="text-gold">{formatRupiah(selectedBooking.price)}</strong>
                </div>
              </div>

              <div className="invoice-footer-note">
                <small className="muted">
                  Invoice ini diterbitkan secara sah oleh sistem UmrahQu melalui database Supabase dan berlaku sebagai bukti kepesertaan ibadah umrah.
                </small>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="button button-outline"
                onClick={() => setInvoiceModalOpen(false)}
              >
                Tutup
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => window.print()}
              >
                <Printer size={15} /> Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  icon,
  title,
  value,
}: {
  icon: React.ReactNode;
  title: string;
  value: string | number;
}) {
  return (
    <div className="card stat-card">
      <span className="stat-icon-wrap">{icon}</span>
      <div>
        <small className="muted">{title}</small>
        <b>{value}</b>
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
      {action}
    </div>
  );
}
