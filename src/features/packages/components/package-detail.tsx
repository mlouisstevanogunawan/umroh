"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock,
  Heart,
  Hotel,
  ListChecks,
  Plane,
  Share2,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import type { UmrahPackage } from "@/lib/packages";
import { formatRupiah } from "@/lib/packages";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function PackageDetail({ pkg }: { pkg: UmrahPackage }) {
  const { wishlist, compare, toggleWishlist, toggleCompare } = useStore();
  const [slide, setSlide] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  const gallery = useMemo(
    () => [pkg.image, "/gallery/kaaba-hero.jpg", "/gallery/kaaba.png"],
    [pkg.image]
  );

  const isSaved = wishlist.includes(pkg.id);
  const isCompared = compare.includes(pkg.id);
  const seatPercentage = Math.min(
    100,
    Math.max(5, Math.round((pkg.seats / Math.max(1, pkg.quota)) * 100))
  );

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: pkg.name, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 1800);
      }
    } catch {
      // User cancelled share
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb matching image copy 5.png */}
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Beranda
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href="/#paket" className="hover:text-foreground">
          Cari Paket
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="font-semibold text-foreground">{pkg.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-5 lg:col-span-8">
          {/* Image Carousel matching image copy 5.png */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-muted shadow-xs">
            <img
              src={gallery[slide]}
              alt={pkg.name}
              className="h-full w-full object-cover transition-all duration-300"
            />

            {/* Top-right Share & Heart */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                title={copiedShare ? "Link disalin!" : "Bagikan"}
                className="flex size-9 items-center justify-center rounded-full bg-white/95 text-[#374151] shadow-md transition-colors hover:text-primary cursor-pointer"
              >
                <Share2 className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(pkg.id)}
                title={isSaved ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full bg-white/95 shadow-md transition-colors cursor-pointer",
                  isSaved ? "text-[#e04f3d]" : "text-[#374151] hover:text-[#e04f3d]"
                )}
              >
                <Heart className="size-4" fill={isSaved ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Carousel Arrows */}
            <button
              type="button"
              onClick={() => setSlide((s) => (s - 1 + gallery.length) % gallery.length)}
              aria-label="Foto sebelumnya"
              className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#14241e] shadow-md hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlide((s) => (s + 1) % gallery.length)}
              aria-label="Foto berikutnya"
              className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#14241e] shadow-md hover:bg-white cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>

            {/* Bottom-left counter pill & bottom-center dots */}
            <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
              {slide + 1}/{gallery.length}
            </span>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
              {gallery.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSlide(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={cn(
                    "h-2 rounded-full transition-all cursor-pointer",
                    slide === i ? "w-5 bg-white" : "w-2 bg-white/55"
                  )}
                />
              ))}
            </div>
          </div>

          {/* Tabbed Details Card using shadcn Tabs */}
          <Card className="overflow-hidden p-0">
            <Tabs defaultValue="ringkasan" className="gap-0">
              <div className="border-b border-border px-4">
                <TabsList className="h-auto w-full justify-start gap-4 rounded-none bg-transparent p-0 overflow-x-auto">
                  {[
                    { value: "ringkasan", label: "Ringkasan", icon: Clock },
                    { value: "itinerary", label: "Itinerary", icon: ListChecks },
                    { value: "fasilitas", label: "Fasilitas", icon: CheckCircle2 },
                    { value: "ulasan", label: "Ulasan (0)", icon: Star },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="rounded-none border-b-2 border-transparent bg-transparent px-1 py-3.5 text-xs font-semibold text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                      >
                        <Icon className="size-3.5" />
                        {tab.label}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              <div className="p-5 sm:p-6">
                {/* Ringkasan */}
                <TabsContent value="ringkasan" className="space-y-5">
                  <div className="rounded-xl border border-border border-l-4 border-l-primary bg-muted/40 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                    {pkg.description}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      { icon: Plane, label: "MASKAPAI", value: pkg.airline },
                      { icon: Clock, label: "DURASI", value: `${pkg.duration} Hari` },
                      { icon: CalendarDays, label: "TANGGAL BERANGKAT", value: pkg.departure },
                      { icon: Hotel, label: "HOTEL MAKKAH", value: pkg.hotelMakkah },
                      { icon: Hotel, label: "HOTEL MADINAH", value: pkg.hotelMadinah },
                    ].map((fact) => {
                      const Icon = fact.icon;
                      return (
                        <div
                          key={fact.label}
                          className="flex items-start gap-3 rounded-xl border border-border bg-muted/35 p-3.5"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card border border-border text-muted-foreground">
                            <Icon className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                              {fact.label}
                            </p>
                            <p className="mt-0.5 truncate text-xs font-extrabold text-foreground">
                              {fact.value}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <p className="mb-2.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                      Fasilitas Utama
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {pkg.facilities.map((facility) => (
                        <span
                          key={facility}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground"
                        >
                          <Check className="size-3.5 text-emerald-brand" /> {facility}
                        </span>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                {/* Itinerary */}
                <TabsContent value="itinerary" className="space-y-4">
                  {pkg.itinerary.length > 0 ? (
                    pkg.itinerary.map((day, idx) => (
                      <div key={`${idx}-${day}`} className="flex items-start gap-3.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">
                          {idx + 1}
                        </span>
                        <div className="flex-1 rounded-xl border border-border bg-muted/30 p-3.5">
                          <p className="text-sm font-bold">
                            {day.split(":")[0] || `Hari ${idx + 1}`}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {day.includes(":") ? day.split(":").slice(1).join(":").trim() : day}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Travel belum menambahkan rincian itinerary harian.
                    </p>
                  )}
                </TabsContent>

                {/* Fasilitas */}
                <TabsContent value="fasilitas" className="space-y-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { city: "Makkah Al-Mukarramah", name: pkg.hotelMakkah },
                      { city: "Madinah Al-Munawwarah", name: pkg.hotelMadinah },
                    ].map((hotel) => (
                      <div
                        key={hotel.city}
                        className="rounded-xl border border-border bg-muted/35 p-4"
                      >
                        <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                          {hotel.city}
                        </p>
                        <p className="mt-1 text-sm font-extrabold">{hotel.name}</p>
                        <div className="mt-1.5 flex items-center gap-0.5 text-gold">
                          {Array.from({ length: pkg.stars }).map((_, i) => (
                            <Star key={i} className="size-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {pkg.facilities.map((facility) => (
                      <div
                        key={facility}
                        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium"
                      >
                        <CheckCircle2 className="size-4 text-emerald-brand shrink-0" />
                        {facility}
                      </div>
                    ))}
                  </div>
                </TabsContent>

                {/* Ulasan */}
                <TabsContent value="ulasan" className="py-10 text-center">
                  <Star className="mx-auto size-9 text-gold fill-gold/25" />
                  <h3 className="mt-3 text-base font-bold">Belum Ada Ulasan Jemaah</h3>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                    Ulasan terverifikasi akan tampil setelah jemaah menyelesaikan perjalanan umrah.
                  </p>
                </TabsContent>
              </div>
            </Tabs>
          </Card>
        </div>

        {/* Right Sticky Sidebar matching image copy 5.png */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="sticky top-20 space-y-4">
            {/* Price Card */}
            <Card className="p-5">
              <Badge variant="secondary" className="w-fit uppercase tracking-wide text-[10px]">
                {pkg.type}
              </Badge>
              <h1 className="mt-2.5 text-lg font-extrabold leading-snug text-foreground">
                {pkg.name}
              </h1>

              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-foreground">
                  {formatRupiah(pkg.price)}
                </span>
                <span className="text-xs text-muted-foreground">/ orang</span>
              </div>

              {pkg.cashback > 0 && (
                <div className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-bold text-[#1f1907]">
                  <CircleDollarSign className="size-3.5" />
                  Cashback {formatRupiah(pkg.cashback)}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Users className="size-3.5" /> Sisa Kursi
                </span>
                <span className="font-bold">
                  {pkg.seats}/{pkg.quota}
                </span>
              </div>
              <Progress value={seatPercentage} className="mt-1.5 h-2" />

              <div className="mt-5 space-y-2.5">
                <Button asChild className="w-full h-11">
                  <Link href={`/booking/${pkg.id}`}>Pesan</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-10"
                  disabled={!isCompared && compare.length >= 3}
                  onClick={() => toggleCompare(pkg.id)}
                >
                  {isCompared ? "Hapus dari Bandingkan" : "Bandingkan"}
                </Button>
              </div>

              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                Bayar via saldo dompet, transfer, atau pembayaran lainnya
              </p>
            </Card>

            {/* Agency Mini Card */}
            <Link href="/travel/an-nahl" className="block">
              <Card className="flex-row items-center gap-3 p-4 transition-colors hover:border-primary/40">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-muted text-primary">
                  <Building2 className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-foreground">{pkg.agency}</p>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Card>
            </Link>

            {/* Keamanan & Jaminan Card */}
            <Card className="p-5">
              <p className="text-[10.5px] font-bold tracking-wider text-muted-foreground uppercase">
                Keamanan &amp; Jaminan
              </p>
              <div className="mt-3 space-y-2">
                {[
                  { icon: ShieldCheck, label: "Pembayaran aman & terenkripsi" },
                  { icon: BadgeCheck, label: "Travel partner terverifikasi" },
                  { icon: CheckCircle2, label: "Jaminan keberangkatan" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/35 px-3 py-2.5 text-xs font-medium text-foreground"
                    >
                      <Icon className="size-4 shrink-0 text-emerald-brand" />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </aside>
      </div>
    </div>
  );
}
