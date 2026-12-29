"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  UserRound,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function UmrahQMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 116 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("inline-block shrink-0", className)}
    >
      <defs>
        <clipPath id="umrahq-inner-ring">
          <circle cx="52" cy="50" r="29" />
        </clipPath>
      </defs>
      {/* Clean circular Q ring */}
      <circle cx="52" cy="50" r="35" stroke="currentColor" strokeWidth="13.5" />
      {/* Flowing wave tail sweeping out from the lower curve to the right */}
      <path
        d="M39 81.5C50 86.5 60 85 70.5 79.5C82 73.5 96.5 73.5 111 92.5C101 85.2 88.5 85.8 77.5 92.2C64.5 99.8 50.5 100.5 36.5 91.5L39 81.5Z"
        fill="currentColor"
      />
      {/* Kaaba silhouette clipped cleanly inside the Q ring */}
      <g clipPath="url(#umrahq-inner-ring)">
        {/* Top roof chevron */}
        <path
          d="M27 42.5L52 30.5L77 42.5V51.5L52 40L27 51.5V42.5Z"
          fill="currentColor"
        />
        {/* Right front wall */}
        <path
          d="M52 46L77 56.5V84H52V46Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}

export function Brand({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="UmrahQu beranda"
      className={cn(
        "inline-flex items-center gap-[1px] text-[20px] font-extrabold tracking-[0.06em] select-none leading-none",
        light ? "text-white" : "text-emerald-deep dark:text-white",
        className
      )}
    >
      <span>UMRAH</span>
      <UmrahQMark
        className={cn(
          "mx-[1px] h-[1.18em] w-[1.24em] translate-y-[0.04em]",
          light ? "text-emerald-glow" : "text-emerald-brand"
        )}
      />
      <span>U</span>
    </Link>
  );
}

export function Header() {
  const { compare, notifications, markAllNotificationsRead } = useStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    let active = true;
    const supabase = getSupabase();

    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      if (user) {
        const foundName =
          (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
          user.email?.split("@")[0] ||
          "Jemaah";
        setUserName(foundName);
        setUserEmail(user.email || "");
        try {
          localStorage.setItem("umrahqu-name", foundName);
          if (user.email) localStorage.setItem("umrahqu-email", user.email);
        } catch {
          // ignore
        }
      } else {
        setUserName(null);
        setUserEmail("");
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user;
      if (user) {
        const foundName =
          (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
          user.email?.split("@")[0] ||
          "Jemaah";
        setUserName(foundName);
        setUserEmail(user.email || "");
      } else {
        setUserName(null);
        setUserEmail("");
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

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

  const initials = userName
    ? userName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Brand />

        {/* Center: Primary Navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Navigasi utama">
          <Link
            href="/#paket"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Paket
          </Link>
          <Link
            href="/tracking"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Tracking
          </Link>
          <Link
            href="/travel"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Travel
          </Link>
          <Link
            href="/#kenapa"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            FAQ
          </Link>
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Compare Icon */}
          <Link
            href="/compare"
            aria-label="Bandingkan paket"
            title="Bandingkan paket"
            className="relative inline-flex size-9 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
          >
            <Scale className="size-[18px]" />
            {compare.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {compare.length}
              </span>
            )}
          </Link>

          {/* Notifications Popover */}
          <Popover open={notifOpen} onOpenChange={setNotifOpen}>
            <PopoverTrigger asChild>
              <button
                aria-label="Notifikasi"
                title="Notifikasi"
                className="relative inline-flex size-9 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <Bell className="size-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e04f3d] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-[340px] p-0 overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Bell className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold leading-tight">Notifikasi</p>
                    <p className="text-xs text-muted-foreground">{unreadCount} belum dibaca</p>
                  </div>
                </div>
                <button
                  onClick={() => markAllNotificationsRead()}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-emerald-brand hover:bg-accent cursor-pointer"
                >
                  <Check className="size-3.5" /> Tandai dibaca
                </button>
              </div>

              <div className="max-h-80 divide-y divide-border overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.slice(0, 6).map((item) => (
                    <Link
                      key={item.id}
                      href={item.link || "/dashboard?tab=notifications"}
                      onClick={() => setNotifOpen(false)}
                      className={cn(
                        "flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-muted/70",
                        !item.read && "bg-accent/40"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          !item.read ? "bg-foreground" : "bg-transparent"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-snug">{item.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {item.message}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground/80">
                          {new Date(item.createdAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                    Belum ada notifikasi terbaru.
                  </div>
                )}
              </div>

              <Link
                href="/dashboard?tab=notifications"
                onClick={() => setNotifOpen(false)}
                className="flex items-center justify-center gap-1 border-t border-border bg-muted/40 px-4 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-muted"
              >
                Lihat Semua Notifikasi →
              </Link>
            </PopoverContent>
          </Popover>

          {/* Logged-in Avatar Dropdown OR Masuk / Daftar */}
          {userName ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label="Menu akun"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card p-0.5 pr-2 transition-colors hover:bg-muted cursor-pointer"
                >
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-primary text-[11px] font-bold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <div className="px-2.5 py-2">
                  <p className="text-sm font-bold leading-tight">{userName}</p>
                  <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">
                    <LayoutDashboard className="size-4 text-muted-foreground" />
                    Dashboard Saya
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                  <LogOut className="size-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
              <Button variant="outline" size="sm" asChild className="rounded-lg px-4 font-semibold">
                <Link href="/login">Masuk</Link>
              </Button>
              <Button size="sm" asChild className="rounded-lg px-4">
                <Link href="/register">Daftar</Link>
              </Button>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Buka menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" showClose={false} className="p-0">
              <div className="flex h-16 items-center justify-between border-b border-border px-5">
                <SheetTitle>
                  <Brand />
                </SheetTitle>
              </div>
              <nav className="flex flex-col gap-1 p-4">
                {[
                  { href: "/#paket", label: "Paket Umrah" },
                  { href: "/tracking", label: "Tracking Pesanan" },
                  { href: "/compare", label: "Bandingkan Paket" },
                  { href: "/travel", label: "Travel Partner" },
                  { href: "/travel/register", label: "Daftarkan Travel" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto border-t border-border p-4">
                {userName ? (
                  <div className="flex flex-col gap-2">
                    <Button asChild className="w-full" onClick={() => setMobileOpen(false)}>
                      <Link href="/dashboard">
                        <UserRound className="size-4" /> Dashboard ({userName})
                      </Link>
                    </Button>
                    <Button variant="outline" className="w-full" onClick={handleLogout}>
                      <LogOut className="size-4" /> Keluar
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" asChild onClick={() => setMobileOpen(false)}>
                      <Link href="/login">Masuk</Link>
                    </Button>
                    <Button asChild onClick={() => setMobileOpen(false)}>
                      <Link href="/register">Daftar</Link>
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
