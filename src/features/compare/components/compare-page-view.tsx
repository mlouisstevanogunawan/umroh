"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Heart, Plus, RotateCcw, Scale, Share2, Star, X } from "lucide-react";
import { formatRupiah, type UmrahPackage } from "@/lib/packages";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function ComparePage() {
  const { packages, compare, toggleCompare, toggleWishlist, wishlist, packagesLoading } =
    useStore();
  const selected = packages.filter((pkg) => compare.includes(pkg.id));
  const [selectorOpen, setSelectorOpen] = useState(false);

  const resetAll = () => {
    selected.forEach((p) => toggleCompare(p.id));
  };

  const rows: { label: string; value: (pkg: UmrahPackage) => ReactNode }[] = [
    {
      label: "Harga",
      value: (pkg) => (
        <span className="font-extrabold text-emerald-brand">
          {formatRupiah(pkg.price)}
          <span className="block text-[11px] font-normal text-muted-foreground">/ orang</span>
        </span>
      ),
    },
    { label: "Tipe Paket", value: (pkg) => pkg.type },
    { label: "Durasi", value: (pkg) => `${pkg.duration} Hari` },
    {
      label: "Bulan Berangkat",
      value: (pkg) => (pkg.departure ? pkg.departure.split("·")[0].trim() : "-"),
    },
    { label: "Maskapai", value: (pkg) => pkg.airline },
    { label: "Hotel Makkah", value: (pkg) => pkg.hotelMakkah.split("(")[0].trim() },
    {
      label: "Bintang Makkah",
      value: (pkg) => (
        <span className="inline-flex items-center gap-0.5 text-gold">
          {Array.from({ length: pkg.stars }).map((_, i) => (
            <Star key={i} className="size-3.5 fill-current" />
          ))}
        </span>
      ),
    },
    { label: "Hotel Madinah", value: (pkg) => pkg.hotelMadinah.split("(")[0].trim() },
    {
      label: "Bintang Madinah",
      value: (pkg) => (
        <span className="inline-flex items-center gap-0.5 text-gold">
          {Array.from({ length: pkg.stars }).map((_, i) => (
            <Star key={i} className="size-3.5 fill-current" />
          ))}
        </span>
      ),
    },
    { label: "Kuota", value: (pkg) => pkg.quota },
    { label: "Sisa Kursi", value: (pkg) => (pkg.seats ? `${pkg.seats} kursi` : "-") },
    {
      label: "Fasilitas",
      value: (pkg) => (pkg.facilities?.length ? pkg.facilities.slice(0, 4).join(", ") : "-"),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header matching image copy 7.png */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-primary">
          <Scale className="size-5" />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">Bandingkan Paket</h1>
      </div>

      {/* Sub bar */}
      <div className="my-5 flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">{selected.length}/3 paket dipilih</span>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="size-3.5" /> Atur Ulang
          </button>
        )}
      </div>

      {selected.length > 0 ? (
        <div className="space-y-6">
          {/* 3 Slot Cards Grid matching image copy 7.png */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="hidden md:block" />
            {selected.map((pkg) => {
              const perDay = Math.round(pkg.price / Math.max(1, pkg.duration) / 1000);
              const isWish = wishlist.includes(pkg.id);
              return (
                <Card key={pkg.id} className="overflow-hidden p-2.5">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-muted">
                    <img
                      src={pkg.image}
                      alt={pkg.name}
                      className="h-full w-full object-cover"
                    />
                    <Badge
                      variant="success"
                      className="absolute top-2 left-2 bg-emerald-brand text-white border-0 text-[10px]"
                    >
                      Aktif
                    </Badge>
                    <button
                      type="button"
                      onClick={() => toggleCompare(pkg.id)}
                      aria-label="Hapus dari perbandingan"
                      className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-white/95 text-[#374151] shadow-sm hover:text-destructive cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                    <div className="absolute right-2 bottom-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleWishlist(pkg.id)}
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full bg-white/95 shadow-sm cursor-pointer",
                          isWish ? "text-[#e04f3d]" : "text-[#4b5563]"
                        )}
                      >
                        <Heart className="size-3" fill={isWish ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.share) {
                            void navigator.share({ title: pkg.name, url: window.location.href });
                          }
                        }}
                        className="flex size-6 items-center justify-center rounded-full bg-white/95 text-[#4b5563] shadow-sm cursor-pointer"
                      >
                        <Share2 className="size-3" />
                      </button>
                    </div>
                  </div>
                  <div className="pt-2.5 px-1">
                    <p className="truncate text-xs font-extrabold">{pkg.name}</p>
                    <p className="text-[11px] text-muted-foreground">Rp {perDay}rb / hari</p>
                  </div>
                </Card>
              );
            })}

            {Array.from({ length: Math.max(0, 3 - selected.length) }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSelectorOpen(true)}
                className="flex min-h-[168px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/25 p-4 text-center transition-colors hover:border-emerald-brand hover:bg-accent/40 cursor-pointer"
              >
                <Plus className="size-6 text-muted-foreground" />
                <span className="mt-1.5 text-xs font-bold text-foreground">Tambah Paket</span>
                <span className="text-[11px] text-muted-foreground">pilih dari daftar paket</span>
              </button>
            ))}
          </div>

          {/* Striped Comparison Table */}
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <div className="min-w-[680px] divide-y divide-border/70">
              {rows.map((row, idx) => (
                <div
                  key={row.label}
                  className={cn(
                    "grid grid-cols-4 items-center text-xs",
                    idx % 2 === 1 && "bg-muted/40"
                  )}
                >
                  <div className="px-4 py-3 font-medium text-muted-foreground">{row.label}</div>
                  {selected.map((pkg) => (
                    <div key={pkg.id} className="px-4 py-3 font-semibold text-foreground">
                      {row.value(pkg)}
                    </div>
                  ))}
                  {Array.from({ length: Math.max(0, 3 - selected.length) }).map((_, i) => (
                    <div key={i} className="px-4 py-3 text-muted-foreground">
                      -
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Select Button Row */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="hidden md:block" />
            {selected.map((pkg) => (
              <Button key={pkg.id} asChild className="w-full">
                <Link href={`/booking/${pkg.id}`}>Pilih Paket Ini</Link>
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <Card className="flex flex-col items-center justify-center py-20 text-center">
          <Scale className="size-10 text-muted-foreground/60" />
          <h2 className="mt-3 text-lg font-extrabold">
            {packagesLoading ? "Memuat katalog paket..." : "Belum ada paket dibandingkan"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Pilih hingga 3 paket umrah untuk membandingkan harga, hotel, maskapai, dan fasilitas.
          </p>
          <Button className="mt-5" onClick={() => setSelectorOpen(true)}>
            <Plus className="size-4" /> Pilih Paket Umrah
          </Button>
        </Card>
      )}

      {/* Package Selector Dialog (shadcn Dialog) */}
      <Dialog open={selectorOpen} onOpenChange={setSelectorOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Pilih Paket untuk Dibandingkan</DialogTitle>
          </DialogHeader>
          <div className="mt-2 flex-1 space-y-2 overflow-y-auto pr-1">
            {packages.map((pkg) => {
              const isSelected = compare.includes(pkg.id);
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => {
                    toggleCompare(pkg.id);
                    setSelectorOpen(false);
                  }}
                  disabled={!isSelected && compare.length >= 3}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors cursor-pointer disabled:opacity-50",
                    isSelected
                      ? "border-primary bg-accent/60"
                      : "border-border bg-card hover:bg-muted/60"
                  )}
                >
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="size-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold">{pkg.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {pkg.city} · {pkg.duration} Hari
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-emerald-brand">
                      {formatRupiah(pkg.price)}
                    </p>
                  </div>
                  <Badge variant={isSelected ? "success" : "outline"} className="shrink-0">
                    {isSelected ? "Terpilih" : "+ Tambah"}
                  </Badge>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
