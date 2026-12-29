"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Users,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { PackageCard } from "@/components/shared/package-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export default function TravelPartnerPage() {
  const { packages } = useStore();
  const [activeImg, setActiveImg] = useState<{ image: string; title: string } | null>(null);

  const agency = {
    name: "An-Nahl",
    subtitle: "Travel Partner UmrahQu",
    city: "Kota Malang",
    since: "Sejak 2005",
    quota: "223 kursi",
    license: "Terverifikasi Kemenag RI",
    email: "an-nahl-travel@gmail.com",
    phone: "081234567890",
    whatsapp: "https://wa.me/6281234567890",
    about:
      "An-Nahl adalah biro perjalanan ibadah yang telah berpengalaman sejak tahun 2005 dalam mendampingi jamaah menuju Baitullah dengan aman, nyaman, dan sesuai sunnah. Dengan komitmen memberikan pelayanan terbaik, An-Nahl selalu menghadirkan pelayanan profesional dan pendampingan ibadah yang tulus sejak manasik hingga kepulangan jamaah ke Tanah Air. Didukung jaringan mitra resmi di Makkah, Madinah, dan seluruh Indonesia, kami menawarkan pilihan paket dengan harga terjangkau, fasilitas terbaik, dan jadwal keberangkatan yang fleksibel.",
  };

  const agencyPackages = packages.filter(
    (p) =>
      p.agency.toLowerCase().includes("an nahl") ||
      p.agency.toLowerCase().includes("an-nahl")
  );
  const displayPackages = agencyPackages.length > 0 ? agencyPackages : packages;

  const galleryItems = [
    { title: "Manasik Umrah Eksklusif", image: "/gallery/banner2.png" },
    { title: "Tawaf di Masjidil Haram", image: "/gallery/kaaba.png" },
    { title: "Suasana Pelataran Ka'bah", image: "/gallery/kaaba-hero.jpg" },
    { title: "Ziarah Madinah Al-Munawwarah", image: "/gallery/kaaba.png" },
    { title: "Bimbingan Muthawif", image: "/gallery/banner2.png" },
    { title: "Keberangkatan Jamaah", image: "/gallery/kaaba-hero.jpg" },
  ];

  return (
    <div className="bg-background">
      {/* Hero Banner matching image copy 6.png */}
      <section className="relative overflow-hidden bg-[#0a2119] pb-12 pt-8 text-white">
        <img
          src="/gallery/kaaba-hero.jpg"
          alt="Banner An-Nahl Travel"
          className="absolute inset-0 h-full w-full object-cover object-[50%_75%] opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071913] via-[#0a2119]/75 to-[#071913]/80" />

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm hover:bg-black/50"
          >
            <ArrowLeft className="size-3.5" /> Semua Travel Partner
          </Link>

          <Card className="mt-8 border-white/15 bg-black/45 p-6 text-white backdrop-blur-md">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white text-primary shadow-md">
                <Building2 className="size-8" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold">{agency.name}</h1>
                  <Badge variant="success" className="bg-emerald-brand text-white border-0 text-[10px]">
                    <BadgeCheck className="size-3" /> Resmi
                  </Badge>
                </div>
                <p className="text-sm text-white/75">{agency.subtitle}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-white/75">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" /> {agency.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" /> {agency.since}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="size-3.5 text-[#4cd499]" /> Aktif
                  </span>
                </div>
              </div>

              <Button variant="emerald" asChild className="shrink-0">
                <a href="#paket-travel">Lihat Paket</a>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {/* Tentang Kami + Hubungi Langsung matching image copy 6.png */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <h2 className="border-l-4 border-emerald-brand pl-3 text-base font-extrabold">
              Tentang Kami
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{agency.about}</p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                  Beroperasi Sejak
                </p>
                <p className="mt-1 text-sm font-extrabold">{agency.since}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                  Verifikasi
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-brand">Resmi</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                  Kuota Tersedia
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold">
                  <Users className="size-3.5 text-muted-foreground" /> {agency.quota}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="outline" className="gap-1.5 py-1 px-2.5 text-xs font-medium">
                <BadgeCheck className="size-3.5 text-emerald-brand" /> {agency.license}
              </Badge>
              <Badge variant="outline" className="gap-1.5 py-1 px-2.5 text-xs font-medium">
                <Mail className="size-3.5 text-muted-foreground" /> {agency.email}
              </Badge>
            </div>
          </Card>

          {/* Dark emerald contact card */}
          <div className="dark-emerald-panel islamic-pattern flex flex-col justify-between rounded-2xl p-6 text-white shadow-sm">
            <div>
              <h3 className="text-base font-extrabold">Hubungi Langsung</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                Bantu diskusi paket dengan tim An-Nahl — tim kami siap membantu.
              </p>

              <Button variant="emerald" asChild className="mt-5 w-full">
                <a href={agency.whatsapp} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </Button>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <p className="text-[10px] font-bold text-white/55 uppercase">Telepon</p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Phone className="size-3.5 text-[#5ad19f]" /> {agency.phone}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <p className="text-[10px] font-bold text-white/55 uppercase">Email</p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold break-all">
                  <Mail className="size-3.5 text-[#5ad19f]" /> {agency.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Galeri Dokumentasi */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="border-l-4 border-emerald-brand pl-3 text-base font-extrabold">
              Galeri Dokumentasi
            </h2>
            <span className="text-xs text-muted-foreground">Klik untuk memperbesar</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {galleryItems.map((item, idx) => (
              <button
                key={`${item.title}-${idx}`}
                type="button"
                onClick={() => setActiveImg(item)}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border cursor-pointer"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </Card>

        {/* Paket Tersedia */}
        <section id="paket-travel">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="border-l-4 border-emerald-brand pl-3 text-base font-extrabold">
              Paket Tersedia{" "}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                ({displayPackages.length})
              </span>
            </h2>
            <Link href="/#paket" className="text-xs font-bold text-emerald-brand hover:underline">
              Semua →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {displayPackages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        </section>
      </div>

      {/* Lightbox Dialog */}
      <Dialog open={Boolean(activeImg)} onOpenChange={(open) => !open && setActiveImg(null)}>
        <DialogContent className="max-w-3xl p-2 overflow-hidden">
          <DialogTitle className="sr-only">{activeImg?.title || "Galeri"}</DialogTitle>
          {activeImg && (
            <div>
              <img
                src={activeImg.image}
                alt={activeImg.title}
                className="max-h-[75vh] w-full rounded-lg object-contain"
              />
              <p className="px-2 py-2.5 text-center text-sm font-semibold">{activeImg.title}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
