"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Clock,
  Copy,
  FileText,
  Grid2X2,
  Heart,
  Home,
  Info,
  LogOut,
  Menu,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  Sun,
  UserRound,
} from "lucide-react";
import { formatRupiah } from "@/lib/packages";
import { useStore, type Booking } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { PackageCard } from "@/components/shared/package-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type DashboardTab =
  | "Ringkasan"
  | "Pesanan Saya"
  | "Daftar Keinginan"
  | "Cashback"
  | "Notifikasi"
  | "Pengaturan";

const NAV_ITEMS: { name: DashboardTab; icon: typeof Grid2X2; queryKey: string }[] = [
  { name: "Ringkasan", icon: Grid2X2, queryKey: "overview" },
  { name: "Pesanan Saya", icon: ClipboardList, queryKey: "orders" },
  { name: "Daftar Keinginan", icon: Heart, queryKey: "wishlist" },
  { name: "Cashback", icon: CircleDollarSign, queryKey: "cashback" },
  { name: "Notifikasi", icon: Bell, queryKey: "notifications" },
  { name: "Pengaturan", icon: Settings, queryKey: "settings" },
];

const ORDER_FILTERS = [
  "Semua",
  "Menunggu",
  "Diproses",
  "Dikonfirmasi",
  "Selesai",
  "Dibatalkan",
];

function statusBadgeVariant(status: string): "success" | "warning" | "danger" | "secondary" {
  switch (status) {
    case "Dikonfirmasi":
    case "Lunas":
    case "Selesai":
      return "success";
    case "Menunggu":
    case "Diproses":
      return "warning";
    case "Dibatalkan":
      return "danger";
    default:
      return "secondary";
  }
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<DashboardTab>("Ringkasan");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [orderFilter, setOrderFilter] = useState("Semua");
  const [notifFilter, setNotifFilter] = useState<"Semua" | "Belum Dibaca" | "Dibaca">("Semua");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [settingsSubTab, setSettingsSubTab] = useState<"account" | "theme">("account");
  const [dark, setDark] = useState(false);

  // Profile fields
  const [fullName, setFullName] = useState("Jemaah");
  const [email, setEmail] = useState("user1@gmail.com");
  const [phone, setPhone] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [settingsError, setSettingsError] = useState("");

  // Cancel dialog
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [copiedId, setCopiedId] = useState(false);

  // Pagination
  const [cashbackPage, setCashbackPage] = useState(1);
  const [notifPage, setNotifPage] = useState(1);
  const CASHBACK_PER_PAGE = 8;
  const NOTIF_PER_PAGE = 10;

  const {
    packages,
    wishlist,
    bookings,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    cancelBooking,
    refreshBookings,
  } = useStore();

  // Sync URL ?tab=...
  useEffect(() => {
    const q = searchParams.get("tab");
    if (!q) return;
    const found = NAV_ITEMS.find((i) => i.queryKey === q.toLowerCase());
    if (found) setTab(found.name);
  }, [searchParams]);

  // Restore theme & user profile
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    try {
      const savedName = localStorage.getItem("umrahqu-name");
      const savedEmail = localStorage.getItem("umrahqu-email");
      const savedPhone = localStorage.getItem("umrahqu-phone");
      if (savedName) setFullName(savedName);
      if (savedEmail) setEmail(savedEmail);
      if (savedPhone) setPhone(savedPhone);
    } catch {
      // ignore
    }

    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (!user) return;
      if (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) {
        setFullName(user.user_metadata.full_name);
      } else if (user.email) {
        setFullName(user.email.split("@")[0]);
      }
      if (user.email) setEmail(user.email);
      if (typeof user.user_metadata?.phone === "string") setPhone(user.user_metadata.phone);
    });
  }, []);

  const toggleDarkTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("umrahqu-theme", next ? "dark" : "light");
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError("");
    setSavedNotice(false);
    try {
      localStorage.setItem("umrahqu-name", fullName.trim() || "Jemaah");
      localStorage.setItem("umrahqu-phone", phone.trim());
      const supabase = getSupabase();
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          await supabase.auth.updateUser({
            data: { full_name: fullName.trim(), phone: phone.trim() },
          });
        }
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (reason) {
      setSettingsError(reason instanceof Error ? reason.message : "Gagal menyimpan profil.");
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem("umrahqu-name");
      localStorage.removeItem("umrahqu-email");
    } catch {
      // ignore
    }
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    window.location.assign("/");
  };

  // Computed metrics
  const unreadCount = notifications.filter((n) => !n.read).length;
  const wishlistedPackages = packages.filter((p) => wishlist.includes(p.id));
  const activeOrdersCount = bookings.filter(
    (b) => !["Selesai", "Dibatalkan"].includes(b.status)
  ).length;
  const completedOrdersCount = bookings.filter((b) =>
    ["Selesai", "Lunas"].includes(b.status)
  ).length;

  const filteredOrders = useMemo(() => {
    if (orderFilter === "Semua") return bookings;
    return bookings.filter((b) => b.status.toLowerCase() === orderFilter.toLowerCase());
  }, [bookings, orderFilter]);

  const groupedOrders = useMemo(() => {
    const groups: Record<string, Booking[]> = {};
    for (const order of filteredOrders) {
      const label = new Date(order.createdAt).toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      });
      if (!groups[label]) groups[label] = [];
      groups[label].push(order);
    }
    return Object.entries(groups);
  }, [filteredOrders]);

  const selectedOrder = bookings.find((b) => b.id === selectedOrderId) || null;
  const selectedPkg = selectedOrder
    ? packages.find((p) => p.id === selectedOrder.packageId)
    : undefined;

  // Cashback items
  const cashbackRows = useMemo(() => {
    return bookings.map((b) => {
      const pkg = packages.find((p) => p.id === b.packageId);
      const perPax = pkg?.cashback || Math.round(b.price * 0.05);
      return {
        booking: b,
        amount: perPax,
      };
    });
  }, [bookings, packages]);

  const totalCashback = cashbackRows.reduce((sum, row) => sum + row.amount, 0);
  const cashbackTotalPages = Math.max(1, Math.ceil(cashbackRows.length / CASHBACK_PER_PAGE));
  const visibleCashback = cashbackRows.slice(
    (cashbackPage - 1) * CASHBACK_PER_PAGE,
    cashbackPage * CASHBACK_PER_PAGE
  );

  // Notifications
  const filteredNotifs = useMemo(() => {
    if (notifFilter === "Belum Dibaca") return notifications.filter((n) => !n.read);
    if (notifFilter === "Dibaca") return notifications.filter((n) => n.read);
    return notifications;
  }, [notifications, notifFilter]);
  const notifTotalPages = Math.max(1, Math.ceil(filteredNotifs.length / NOTIF_PER_PAGE));
  const visibleNotifs = filteredNotifs.slice(
    (notifPage - 1) * NOTIF_PER_PAGE,
    notifPage * NOTIF_PER_PAGE
  );

  const initials = fullName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const findPkgImage = (packageId: string) =>
    packages.find((p) => p.id === packageId)?.image || "/gallery/kaaba.png";

  const statusStepIndex = (status: Booking["status"]) => {
    if (status === "Selesai" || status === "Lunas") return 3;
    if (status === "Dikonfirmasi") return 2;
    if (status === "Diproses") return 1;
    return 0;
  };

  // Sidebar Content (reused in desktop aside & mobile sheet)
  const SidebarContent = (
    <div className="flex h-full flex-col bg-card">
      {/* User header */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-border/70">
        <Avatar className="size-9 shrink-0">
          <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
            {initials || "J"}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-foreground">{fullName}</p>
          <p className="truncate text-[11px] text-muted-foreground">{email}</p>
        </div>
      </div>

      {/* Navigation list matching image copy 12–19 */}
      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.name;
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                setTab(item.name);
                setSelectedOrderId(null);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="size-4 shrink-0" />
                {item.name}
              </span>
              {item.name === "Notifikasi" && unreadCount > 0 && (
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                    active ? "bg-gold text-[#1d1707]" : "bg-gold-soft text-[#826009] dark:text-[#f0c75e]"
                  )}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom pinned links */}
      <div className="space-y-1 border-t border-border p-3">
        <Link
          href="/"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Home className="size-4" /> Beranda
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
        >
          <LogOut className="size-4" /> Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 border-r border-border md:block">
        {SidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 md:hidden">
          <span className="text-sm font-extrabold">{tab}</span>
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Buka menu dashboard">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" showClose={false} className="w-60 p-0">
              <SheetTitle className="sr-only">Navigasi Dashboard</SheetTitle>
              {SidebarContent}
            </SheetContent>
          </Sheet>
        </div>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 sm:px-8">
          {/* ── RINGKASAN (image copy 12.png) ── */}
          {tab === "Ringkasan" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold tracking-tight">Salam, {fullName}</h1>
                <Badge variant="outline" className="gap-1.5 py-1.5 px-3 text-xs font-medium">
                  <Calendar className="size-3.5 text-muted-foreground" />
                  {new Date().toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </Badge>
              </div>

              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Pesanan Aktif",
                    value: activeOrdersCount,
                    icon: ClipboardList,
                    tone: "bg-gold-soft text-[#9a710a]",
                  },
                  {
                    label: "Daftar Keinginan",
                    value: wishlistedPackages.length,
                    icon: Heart,
                    tone: "bg-muted text-muted-foreground",
                  },
                  {
                    label: "Selesai",
                    value: completedOrdersCount,
                    icon: CheckCheck,
                    tone: "bg-accent text-emerald-brand",
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <Card key={stat.label} className="flex-row items-center justify-between p-5">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                        <p className="mt-1 text-2xl font-extrabold">{stat.value}</p>
                      </div>
                      <span
                        className={cn(
                          "flex size-10 items-center justify-center rounded-xl",
                          stat.tone
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                    </Card>
                  );
                })}
              </div>

              {/* Pesanan Terakhir */}
              <Card className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold">Pesanan Terakhir</h2>
                  <button
                    type="button"
                    onClick={() => setTab("Pesanan Saya")}
                    className="inline-flex items-center gap-0.5 text-xs font-bold text-foreground hover:text-emerald-brand cursor-pointer"
                  >
                    Semua <ChevronRight className="size-3.5" />
                  </button>
                </div>

                {bookings.length > 0 ? (
                  <div className="divide-y divide-border/70">
                    {bookings.slice(0, 5).map((order) => (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => {
                          setTab("Pesanan Saya");
                          setSelectedOrderId(order.id);
                        }}
                        className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-muted/40 rounded-lg px-2 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={findPkgImage(order.packageId)}
                            alt={order.packageName}
                            className="size-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold">{order.packageName}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {new Date(order.createdAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                        </div>
                        <Badge variant={statusBadgeVariant(order.status)} className="shrink-0">
                          {order.status}
                        </Badge>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <p className="text-xs text-muted-foreground">Belum ada pesanan umrah.</p>
                    <Button variant="outline" size="sm" asChild className="mt-3">
                      <Link href="/#paket">Cari Paket Umrah</Link>
                    </Button>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* ── PESANAN SAYA & DETAIL (image copy 13 & 30) ── */}
          {tab === "Pesanan Saya" && !selectedOrder && (
            <div className="space-y-6 animate-fade-in">
              <h1 className="text-2xl font-extrabold tracking-tight">Pesanan Saya</h1>

              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  { label: "Total Pemesanan", value: bookings.length, icon: ClipboardList },
                  { label: "Aktif", value: activeOrdersCount, icon: Clock },
                  {
                    label: "Bulan Ini",
                    value: bookings.filter((b) => {
                      const d = new Date(b.createdAt);
                      const now = new Date();
                      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                    }).length,
                    icon: CalendarDays,
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <Card key={stat.label} className="flex-row items-center gap-3.5 p-5">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground">
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <p className="text-[11px] font-medium text-muted-foreground">{stat.label}</p>
                        <p className="text-xl font-extrabold">{stat.value}</p>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {ORDER_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOrderFilter(f)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      orderFilter === f
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Grouped Orders */}
              {groupedOrders.length > 0 ? (
                <div className="space-y-6">
                  {groupedOrders.map(([monthLabel, list]) => (
                    <div key={monthLabel} className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <Calendar className="size-3.5 text-muted-foreground" />
                        <span>{monthLabel}</span>
                        <span className="font-normal text-muted-foreground">
                          {list.length} pesanan
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {list.map((order) => (
                          <Card
                            key={order.id}
                            onClick={() => setSelectedOrderId(order.id)}
                            className="flex-row cursor-pointer items-center justify-between gap-4 p-4 transition-colors hover:border-primary/40"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <img
                                src={findPkgImage(order.packageId)}
                                alt={order.packageName}
                                className="size-12 rounded-lg object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-extrabold">
                                  {order.packageName}
                                </p>
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  {order.id}
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                  <Badge variant={statusBadgeVariant(order.status)} className="text-[10px]">
                                    {order.status}
                                  </Badge>
                                  <span className="text-[11px] text-muted-foreground">
                                    {order.travelers.length || 1} Peserta
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right">
                                <p className="text-sm font-extrabold">{formatRupiah(order.price)}</p>
                                <p className="text-[11px] text-muted-foreground">
                                  {new Date(order.createdAt).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </p>
                              </div>
                              <ChevronRight className="size-4 text-muted-foreground" />
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground">
                    Menampilkan 1–{filteredOrders.length} dari {filteredOrders.length} pemesanan
                  </p>
                </div>
              ) : (
                <Card className="py-14 text-center">
                  <ClipboardList className="mx-auto size-9 text-muted-foreground/50" />
                  <p className="mt-3 text-sm font-bold">Belum ada pesanan pada kategori ini</p>
                  <Button variant="outline" size="sm" asChild className="mt-4">
                    <Link href="/#paket">Cari Paket Umrah</Link>
                  </Button>
                </Card>
              )}
            </div>
          )}

          {/* ── ORDER DETAIL VIEW (image copy 30.png) ── */}
          {tab === "Pesanan Saya" && selectedOrder && (
            <div className="space-y-4 animate-fade-in">
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ArrowLeft className="size-3.5" /> Kembali ke Pesanan Saya
              </button>

              {/* Header Card */}
              <Card className="flex-row flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Kode Pesanan
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold">{selectedOrder.id}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(selectedOrder.id);
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 1500);
                      }}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <Copy className="size-3.5" />
                    </button>
                    {copiedId && <span className="text-[10px] text-emerald-brand">Disalin</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{selectedOrder.packageName}</p>
                </div>
                <Badge variant={statusBadgeVariant(selectedOrder.status)}>
                  • {selectedOrder.status.toUpperCase()}
                </Badge>
              </Card>

              {/* 4-Step Status Timeline */}
              <Card className="p-5">
                <p className="mb-4 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Status
                </p>
                <div className="flex items-center justify-between">
                  {["DIBUAT", "DIPROSES", "DIKONFIRMASI", "SELESAI"].map((label, idx) => {
                    const activeIdx = statusStepIndex(selectedOrder.status);
                    const reached = idx <= activeIdx && selectedOrder.status !== "Dibatalkan";
                    return (
                      <div key={label} className="flex flex-1 items-center last:flex-none">
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className={cn(
                              "flex size-3.5 rounded-full border-2",
                              reached
                                ? "border-emerald-brand bg-emerald-brand"
                                : "border-border bg-muted"
                            )}
                          />
                          <span
                            className={cn(
                              "text-[10px] font-bold",
                              reached ? "text-foreground" : "text-muted-foreground"
                            )}
                          >
                            {label}
                          </span>
                        </div>
                        {idx < 3 && (
                          <div
                            className={cn(
                              "mx-2 -mt-5 h-0.5 flex-1",
                              idx < activeIdx ? "bg-emerald-brand" : "bg-border"
                            )}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* 2-Column Paket + Informasi Pembayaran */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card className="p-5 space-y-2.5 text-xs">
                  <h3 className="text-sm font-extrabold">Paket</h3>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Kota Asal</span>
                    <span className="font-semibold">{selectedPkg?.city || "Jakarta"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Durasi</span>
                    <span className="font-semibold">{selectedPkg?.duration || 9} Hari</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Keberangkatan</span>
                    <span className="font-semibold">{selectedPkg?.departure || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Maskapai</span>
                    <span className="font-semibold">{selectedPkg?.airline || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Hotel</span>
                    <span className="font-semibold text-right">
                      {selectedPkg ? `${selectedPkg.hotelMakkah}, ${selectedPkg.hotelMadinah}` : "-"}
                    </span>
                  </div>
                </Card>

                <Card className="p-5 space-y-2.5 text-xs">
                  <h3 className="text-sm font-extrabold">Informasi Pembayaran</h3>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Paket ({selectedOrder.travelers.length || 1})
                    </span>
                    <span className="font-bold">{formatRupiah(selectedOrder.price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Metode</span>
                    <span className="font-semibold text-right">{selectedOrder.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2.5">
                    <span className="font-bold">Total</span>
                    <span className="font-extrabold">{formatRupiah(selectedOrder.price)}</span>
                  </div>
                </Card>
              </div>

              {/* Peserta Table */}
              <Card className="p-5">
                <h3 className="mb-3 text-sm font-extrabold">
                  Peserta ({selectedOrder.travelers.length || 1})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-[10px] uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-4">Nama Peserta</th>
                        <th className="py-2 pr-4">Jenis Kelamin</th>
                        <th className="py-2 pr-4">No. Telepon</th>
                        <th className="py-2">Data Diri</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {(selectedOrder.travelers.length > 0
                        ? selectedOrder.travelers
                        : [{ name: fullName, gender: "Laki-laki", phone: phone || "-" }]
                      ).map((t, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 pr-4 font-semibold">{t.name}</td>
                          <td className="py-2.5 pr-4">{t.gender}</td>
                          <td className="py-2.5 pr-4 font-mono">{t.phone}</td>
                          <td className="py-2.5">
                            <Badge variant="success" className="text-[10px]">
                              Lengkap
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Jadwal & Riwayat Cicilan (matching image copy 30.png) */}
              <Card className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold">Jadwal &amp; Riwayat Cicilan</h3>
                    <p className="text-[11px] text-muted-foreground">
                      Pelunasan bertahap melalui Transfer Bank atau Virtual Account.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase">
                      Progres Pelunasan
                    </p>
                    <p className="text-xs font-extrabold">
                      {selectedOrder.status === "Lunas" || selectedOrder.status === "Selesai"
                        ? "100% Lunas"
                        : selectedOrder.status === "Dikonfirmasi"
                        ? "50% Terkonfirmasi"
                        : "0% (Menunggu Verifikasi)"}
                    </p>
                  </div>
                </div>
                <Progress
                  value={
                    selectedOrder.status === "Lunas" || selectedOrder.status === "Selesai"
                      ? 100
                      : selectedOrder.status === "Dikonfirmasi"
                      ? 50
                      : 0
                  }
                  className="h-2"
                />
              </Card>

              {/* Batalkan Pesanan */}
              {selectedOrder.status !== "Dibatalkan" && selectedOrder.status !== "Selesai" && (
                <Card className="flex-row flex-wrap items-center justify-between gap-3 border-[#f0c2be] bg-[#fffafa] dark:bg-[#241312] p-5">
                  <div>
                    <p className="text-[10px] font-bold tracking-wider text-destructive uppercase">
                      Tindakan
                    </p>
                    <p className="text-sm font-extrabold">Batalkan Pesanan</p>
                    <p className="text-xs text-muted-foreground">
                      Pesanan akan dibatalkan sesuai kebijakan pihak travel.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCancelOpen(true)}
                    className="border-[#e8a9a2] text-destructive hover:bg-destructive/10"
                  >
                    Batalkan Pesanan
                  </Button>
                </Card>
              )}

              {/* Menunggu Verifikasi Pembayaran amber card */}
              <Alert variant="gold" className="flex-col gap-4 p-5">
                <div className="flex items-start gap-2.5">
                  <Clock className="size-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-extrabold">Menunggu Verifikasi Pembayaran</p>
                    <p className="text-xs opacity-80">
                      Status pesanan akan diperbarui otomatis setelah travel memverifikasi dana
                      masuk.
                    </p>
                  </div>
                </div>
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button variant="outline" size="sm" asChild className="bg-card text-foreground">
                    <Link href={`/tracking?code=${encodeURIComponent(selectedOrder.id)}`}>
                      <FileText className="size-3.5" /> Lacak Status Lengkap
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-card text-foreground"
                    onClick={() => void refreshBookings()}
                  >
                    <RefreshCw className="size-3.5" /> Muat Ulang Status
                  </Button>
                </div>
              </Alert>
            </div>
          )}

          {/* ── DAFTAR KEINGINAN (image copy 14 & 31) ── */}
          {tab === "Daftar Keinginan" && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">Daftar Keinginan</h1>
                <p className="text-xs text-muted-foreground">
                  Paket umrah yang Anda simpan untuk dibandingkan nanti.
                </p>
              </div>
              {wishlistedPackages.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {wishlistedPackages.map((pkg) => (
                    <PackageCard key={pkg.id} pkg={pkg} />
                  ))}
                </div>
              ) : (
                <Card className="flex flex-col items-center justify-center py-16 text-center">
                  <Heart className="size-9 text-muted-foreground/40" />
                  <p className="mt-3 text-xs font-medium text-muted-foreground">
                    Belum ada paket di wishlist
                  </p>
                  <Link
                    href="/#paket"
                    className="mt-2 inline-flex items-center gap-0.5 text-xs font-bold text-foreground hover:text-emerald-brand"
                  >
                    Cari paket umrah <ChevronRight className="size-3.5" />
                  </Link>
                </Card>
              )}
            </div>
          )}

          {/* ── CASHBACK (image copy 15 & 32) ── */}
          {tab === "Cashback" && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
                  <CircleDollarSign className="size-6 text-gold" /> Cashback
                </h1>
                <p className="text-xs text-muted-foreground">
                  Ringkasan cashback dari setiap pesanan paket umrah Anda.
                </p>
              </div>

              <Alert variant="gold" className="text-xs">
                <Info className="size-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Cashback ditangani langsung oleh travel</p>
                  <p className="mt-0.5 opacity-85">
                    Cashback (pengembalian sebagian dana) dari biaya umrah ditangani langsung oleh
                    travel, biasanya berupa uang cash Riyal sesuai kebijakan travel.
                  </p>
                </div>
              </Alert>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Card className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">Total Cashback Anda</p>
                  <p className="mt-1 text-2xl font-extrabold">{formatRupiah(totalCashback)}</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">Pesanan dengan Cashback</p>
                  <p className="mt-1 text-2xl font-extrabold">{cashbackRows.length} pesanan</p>
                </Card>
              </div>

              <Card className="overflow-hidden">
                <div className="border-b border-border px-5 py-3.5">
                  <h2 className="text-sm font-extrabold">Pesanan dengan Cashback</h2>
                </div>
                {visibleCashback.length > 0 ? (
                  <div className="divide-y divide-border/70">
                    {visibleCashback.map(({ booking, amount }) => (
                      <div
                        key={booking.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
                      >
                        <div>
                          <p className="text-xs font-extrabold">{booking.packageName}</p>
                          <p className="text-[11px] text-muted-foreground">
                            Pesanan{" "}
                            {new Date(booking.createdAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            · {booking.status}
                          </p>
                        </div>
                        <Badge variant="gold" className="gap-1">
                          <CircleDollarSign className="size-3" /> Cashback {formatRupiah(amount)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada riwayat cashback.
                  </p>
                )}
              </Card>

              {cashbackRows.length > CASHBACK_PER_PAGE && (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Menampilkan {(cashbackPage - 1) * CASHBACK_PER_PAGE + 1}–
                    {Math.min(cashbackPage * CASHBACK_PER_PAGE, cashbackRows.length)} dari{" "}
                    {cashbackRows.length} pesanan
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={cashbackPage <= 1}
                      onClick={() => setCashbackPage((p) => p - 1)}
                    >
                      <ChevronLeft className="size-3.5" /> Sebelumnya
                    </Button>
                    <span className="font-bold text-foreground">
                      {cashbackPage} / {cashbackTotalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={cashbackPage >= cashbackTotalPages}
                      onClick={() => setCashbackPage((p) => p + 1)}
                    >
                      Berikutnya <ChevronRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── NOTIFIKASI (image copy 16 & 33) ── */}
          {tab === "Notifikasi" && (
            <div className="space-y-5 animate-fade-in">
              {/* Dark Emerald Hero Banner */}
              <div className="umrah-gradient islamic-pattern flex items-center gap-4 rounded-2xl p-6 text-white">
                <span className="flex size-12 items-center justify-center rounded-xl bg-white/10">
                  <Bell className="size-6 text-gold" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-white/65">Pemberitahuan</p>
                  <h1 className="text-2xl font-extrabold">Notifikasi</h1>
                  <p className="text-xs text-white/75">{unreadCount} notifikasi belum dibaca</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {(["Semua", "Belum Dibaca", "Dibaca"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setNotifFilter(f);
                        setNotifPage(1);
                      }}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
                        notifFilter === f
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <Button variant="outline" size="sm" onClick={() => void markAllNotificationsRead()}>
                  <Check className="size-3.5" /> Tandai Semua Dibaca
                </Button>
              </div>

              <div className="space-y-2.5">
                {visibleNotifs.length > 0 ? (
                  visibleNotifs.map((n) => (
                    <Card
                      key={n.id}
                      onClick={() => void markNotificationRead(n.id)}
                      className={cn(
                        "flex-row cursor-pointer items-start gap-3.5 p-4 transition-colors hover:border-primary/40",
                        !n.read && "border-l-4 border-l-gold"
                      )}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Bell className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold">
                          {!n.read && <span className="size-2 rounded-full bg-gold" />}
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
                        <p className="mt-1 text-[10.5px] text-muted-foreground/80">
                          {new Date(n.createdAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground shrink-0 mt-1" />
                    </Card>
                  ))
                ) : (
                  <Card className="py-12 text-center text-xs text-muted-foreground">
                    Tidak ada notifikasi pada filter ini.
                  </Card>
                )}
              </div>

              {filteredNotifs.length > NOTIF_PER_PAGE && (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Menampilkan {(notifPage - 1) * NOTIF_PER_PAGE + 1}–
                    {Math.min(notifPage * NOTIF_PER_PAGE, filteredNotifs.length)} dari{" "}
                    {filteredNotifs.length}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: notifTotalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setNotifPage(pageNum)}
                        className={cn(
                          "size-7 rounded-md border text-xs font-bold cursor-pointer",
                          notifPage === pageNum
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted"
                        )}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── PENGATURAN (image copy 17–19, 34–36) ── */}
          {tab === "Pengaturan" && (
            <div className="space-y-5 animate-fade-in max-w-2xl">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">Pengaturan</h1>
                <p className="text-xs text-muted-foreground">
                  {settingsSubTab === "account"
                    ? "Kelola informasi profil Anda"
                    : "Pilih tampilan siang atau malam"}
                </p>
              </div>

              {/* Segmented pills */}
              <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setSettingsSubTab("account")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    settingsSubTab === "account"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <UserRound className="size-3.5" /> Pengaturan Akun
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab("theme")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    settingsSubTab === "theme"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Palette className="size-3.5" /> Tampilan
                </button>
              </div>

              {settingsSubTab === "account" ? (
                <div className="space-y-4">
                  <Card className="flex-row items-center gap-4 p-5">
                    <Avatar className="size-14">
                      <AvatarFallback className="bg-primary text-lg font-extrabold text-primary-foreground">
                        {initials || "J"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-base font-extrabold">{fullName}</p>
                      <p className="text-xs text-muted-foreground">{email}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Member sejak Oktober 2026
                      </p>
                    </div>
                  </Card>

                  <Card className="p-5">
                    <h2 className="mb-4 text-sm font-extrabold">Informasi Pribadi</h2>
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="prof-name">Nama Lengkap</Label>
                        <Input
                          id="prof-name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Nama lengkap Anda"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="prof-email">Email</Label>
                        <Input id="prof-email" value={email} disabled />
                        <p className="text-[11px] text-muted-foreground">
                          Email tidak dapat diubah dari halaman ini
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="prof-phone">Telepon</Label>
                        <Input
                          id="prof-phone"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="08xxx"
                        />
                      </div>
                      {settingsError && (
                        <Alert variant="danger" className="text-xs py-2">
                          {settingsError}
                        </Alert>
                      )}
                      {savedNotice && (
                        <Alert variant="success" className="text-xs py-2">
                          Perubahan profil berhasil disimpan.
                        </Alert>
                      )}
                      <div className="flex justify-end">
                        <Button type="submit">Simpan Perubahan</Button>
                      </div>
                    </form>
                  </Card>
                </div>
              ) : (
                /* Animated Day/Night Theme Toggle matching image copy 18, 19, 35, 36 */
                <Card className="p-6 space-y-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold">
                    <Palette className="size-4" /> Tampilan Aplikasi
                  </h2>

                  <button
                    type="button"
                    onClick={toggleDarkTheme}
                    aria-label={dark ? "Ubah ke mode siang" : "Ubah ke mode malam"}
                    className={cn(
                      "relative flex h-16 w-64 items-center overflow-hidden rounded-full border-2 p-2 transition-colors duration-500 cursor-pointer",
                      dark
                        ? "border-[#2a5443] bg-[#edf0ea]"
                        : "border-[#e6d196] bg-[#f3e1a4]"
                    )}
                  >
                    {/* Clouds decorative dots */}
                    <span
                      className={cn(
                        "absolute top-3 right-12 h-4 w-9 rounded-full transition-colors duration-500",
                        dark ? "bg-[#3f594d]/50" : "bg-white/90"
                      )}
                    />
                    <span
                      className={cn(
                        "absolute bottom-2 left-20 h-4 w-11 rounded-full transition-colors duration-500",
                        dark ? "bg-[#3f594d]/40" : "bg-white/80"
                      )}
                    />

                    {/* Moving Sun / Moon Thumb */}
                    <span
                      className={cn(
                        "relative z-10 flex size-11 items-center justify-center rounded-full shadow-md transition-all duration-500",
                        dark
                          ? "translate-x-[186px] bg-emerald-brand text-[#ffe27a]"
                          : "translate-x-0 bg-[#cf9c1e] text-[#2c2105]"
                      )}
                    >
                      {dark ? <Moon className="size-5 fill-current" /> : <Sun className="size-5" />}
                    </span>
                  </button>

                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <span>Tema saat ini:</span>
                    <strong className="text-foreground">{dark ? "Malam" : "Siang"}</strong>
                  </p>
                </Card>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Batalkan Pesanan?
            </DialogTitle>
            <DialogDescription>
              Pesanan <strong>{selectedOrder?.id}</strong> akan dibatalkan. Tindakan ini tidak dapat
              dibatalkan kembali.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason">Alasan pembatalan (opsional)</Label>
            <Input
              id="cancel-reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Ingin ganti tanggal keberangkatan"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Kembali
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (selectedOrder) {
                  await cancelBooking(selectedOrder.id, cancelReason);
                }
                setCancelOpen(false);
                setCancelReason("");
              }}
            >
              Ya, Batalkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Memuat dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
