"use client";

import Link from "next/link";
import { CircleDollarSign, Heart, Scale, Users } from "lucide-react";
import type { UmrahPackage } from "@/lib/packages";
import { formatRupiah } from "@/lib/packages";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function PackageCard({ pkg }: { pkg: UmrahPackage }) {
  const { wishlist, compare, toggleWishlist, toggleCompare } = useStore();
  const saved = wishlist.includes(pkg.id);
  const selected = compare.includes(pkg.id);
  const percentage = Math.min(100, Math.max(5, Math.round((pkg.seats / Math.max(1, pkg.quota)) * 100)));

  return (
    <Card className="group overflow-hidden border-border/90 p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      {/* Cover image matching image.png */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
        <Link href={`/packages/${pkg.id}`} className="block h-full w-full">
          <img
            src={pkg.image}
            alt={pkg.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        </Link>

        {/* Top-right floating circular actions */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(pkg.id);
            }}
            aria-label={saved ? "Hapus dari wishlist" : "Simpan ke wishlist"}
            title={saved ? "Tersimpan" : "Simpan ke wishlist"}
            className={cn(
              "flex size-7 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors cursor-pointer",
              saved ? "text-[#e04f3d]" : "text-[#4b5563] hover:text-[#e04f3d]"
            )}
          >
            <Heart className="size-3.5" fill={saved ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            disabled={!selected && compare.length >= 3}
            onClick={(e) => {
              e.preventDefault();
              toggleCompare(pkg.id);
            }}
            aria-label={selected ? "Hapus dari perbandingan" : "Bandingkan paket"}
            title={
              !selected && compare.length >= 3
                ? "Maksimal 3 paket dibandingkan"
                : selected
                ? "Hapus dari perbandingan"
                : "Bandingkan paket"
            }
            className={cn(
              "flex size-7 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors cursor-pointer disabled:opacity-45",
              selected ? "bg-primary text-white" : "text-[#4b5563] hover:text-primary"
            )}
          >
            <Scale className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col pt-3">
        <Link
          href={`/packages/${pkg.id}`}
          title={pkg.name}
          className="line-clamp-2 min-h-[2.35rem] text-[13px] font-bold leading-snug text-foreground transition-colors hover:text-emerald-brand"
        >
          {pkg.name}
        </Link>

        <div className="mt-1.5 flex items-baseline gap-1">
          <span className="text-[14px] font-extrabold text-foreground">
            {formatRupiah(pkg.price)}
          </span>
          <span className="text-[11px] text-muted-foreground">/org</span>
        </div>

        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {pkg.city} · {pkg.hotelMadinah.split("(")[0].trim() || "Madinah"} · {pkg.duration} Hari
        </p>

        {/* Sisa Kursi + Progress bar */}
        <div className="mt-2.5 flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Users className="size-3" /> Sisa Kursi
          </span>
          <span className="font-bold text-foreground">
            {pkg.seats}/{pkg.quota}
          </span>
        </div>
        <Progress
          value={percentage}
          className="mt-1 h-1.5"
          indicatorClassName={
            percentage < 30 ? "bg-[#dc4c3e]" : percentage < 60 ? "bg-gold" : "bg-emerald-brand"
          }
        />

        {/* Bottom Gold Cashback Pill */}
        {pkg.cashback > 0 ? (
          <div className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10.5px] font-bold text-[#1f1907] shadow-2xs">
            <CircleDollarSign className="size-3" />
            <span>Cashback {formatRupiah(pkg.cashback)}</span>
          </div>
        ) : (
          <div className="mt-2.5 h-[22px]" />
        )}
      </div>
    </Card>
  );
}
