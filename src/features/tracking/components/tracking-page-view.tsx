"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CreditCard,
  PackageCheck,
  Search,
  Users,
} from "lucide-react";
import { formatRupiah } from "@/lib/packages";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

type TrackedBooking = {
  id: string;
  packageName: string;
  agency?: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  travelersCount: number;
  createdAt: string;
};

const SAMPLE_CODES = ["MP-261112RPD301", "MP-261112U58601", "UQ-88291044"];

function badgeVariant(status: string): "success" | "warning" | "danger" | "secondary" {
  const s = status.toLowerCase();
  if (s.includes("konfirmasi") || s.includes("lunas") || s.includes("selesai")) return "success";
  if (s.includes("batal")) return "danger";
  if (s.includes("tunggu") || s.includes("proses")) return "warning";
  return "secondary";
}

function stepIdx(status: string) {
  const s = status.toLowerCase();
  if (s.includes("selesai") || s.includes("lunas")) return 3;
  if (s.includes("konfirmasi")) return 2;
  if (s.includes("proses")) return 1;
  return 0;
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<TrackedBooking | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const searchBooking = useCallback(async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) return;
    setSearching(true);
    setErrorMessage("");
    const supabase = getSupabase();
    if (!supabase) {
      setErrorMessage("Koneksi Supabase belum disiapkan.");
      setSearching(false);
      return;
    }
    try {
      const { data: bData } = await supabase
        .from("bookings")
        .select("*")
        .ilike("id", trimmed)
        .maybeSingle();

      if (bData) {
        const travelers = Array.isArray(bData.travelers) ? bData.travelers : [];
        setResult({
          id: bData.id,
          packageName: bData.package_name,
          totalAmount: Number(bData.total_amount),
          status: bData.status,
          paymentMethod: bData.payment_method,
          travelersCount: travelers.length || 1,
          createdAt: bData.created_at,
        });
        return;
      }

      const { data: tData } = await supabase
        .from("travel_records")
        .select("*")
        .eq("category", "bookings")
        .ilike("reference", trimmed)
        .maybeSingle();

      if (tData) {
        const details = (tData.details as Record<string, unknown>) || {};
        setResult({
          id: tData.reference,
          packageName: String(details.info || tData.title),
          agency: tData.branch ? `An-Nahl Travel (${tData.branch})` : "An-Nahl Travel",
          totalAmount: Number(tData.amount || 0),
          status: tData.status,
          paymentMethod: tData.channel || "Transfer Bank",
          travelersCount: Number(details.pilgrims_count) || 1,
          createdAt: tData.created_at,
        });
        return;
      }

      setResult(null);
      setErrorMessage(`Pesanan dengan kode "${trimmed}" tidak ditemukan.`);
    } catch (reason) {
      setErrorMessage(reason instanceof Error ? reason.message : "Gagal melacak pesanan.");
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get("code");
    if (q) {
      setCode(q);
      void searchBooking(q);
    }
  }, [searchParams, searchBooking]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="umrah-gradient islamic-pattern rounded-2xl p-8 text-center text-white">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-white/10">
          <PackageCheck className="size-6 text-gold" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">Lacak Pesanan Umrah</h1>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-white/75 sm:text-sm">
          Masukkan kode booking Anda untuk melihat status verifikasi pembayaran dan keberangkatan
          secara realtime.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void searchBooking(code);
          }}
          className="mx-auto mt-6 flex max-w-lg items-center gap-2 rounded-xl bg-white p-1.5 shadow-lg"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#6a7670]" />
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: MP-261112RPD301"
              className="border-0 bg-transparent pl-9 text-[#14241e] shadow-none focus-visible:ring-0"
            />
          </div>
          <Button type="submit" variant="gold" disabled={searching} className="shrink-0">
            {searching ? "Mencari..." : "Lacak"}
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-white/70">
          <span>Coba kode:</span>
          {SAMPLE_CODES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setCode(sample);
                void searchBooking(sample);
              }}
              className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-white hover:bg-white/20 cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {errorMessage && (
        <Alert variant="danger" className="mt-6 text-xs">
          {errorMessage}
        </Alert>
      )}

      {result && (
        <Card className="mt-6 space-y-5 p-6 animate-fade-in">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Kode Booking
              </p>
              <p className="font-mono text-lg font-extrabold">{result.id}</p>
              <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
                {result.packageName}
              </p>
            </div>
            <Badge variant={badgeVariant(result.status)} className="px-3 py-1 text-xs">
              {result.status}
            </Badge>
          </div>

          {/* 4-step status timeline */}
          <div className="flex items-center justify-between py-2">
            {["Dibuat", "Diproses", "Dikonfirmasi", "Selesai"].map((label, idx) => {
              const active = stepIdx(result.status);
              const done = idx <= active && !result.status.toLowerCase().includes("batal");
              return (
                <div key={label} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className={cn(
                        "size-4 rounded-full border-2",
                        done ? "border-emerald-brand bg-emerald-brand" : "border-border bg-muted"
                      )}
                    />
                    <span
                      className={cn(
                        "text-[11px] font-bold",
                        done ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {label}
                    </span>
                  </div>
                  {idx < 3 && (
                    <div
                      className={cn(
                        "mx-2 -mt-5 h-0.5 flex-1",
                        idx < active ? "bg-emerald-brand" : "bg-border"
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-muted/35 p-3.5">
              <p className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground uppercase">
                <CreditCard className="size-3" /> Total Biaya
              </p>
              <p className="mt-1 text-sm font-extrabold">{formatRupiah(result.totalAmount)}</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/35 p-3.5">
              <p className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground uppercase">
                <Users className="size-3" /> Jamaah
              </p>
              <p className="mt-1 text-sm font-extrabold">{result.travelersCount} Orang</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/35 p-3.5">
              <p className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground uppercase">
                <CalendarDays className="size-3" /> Tanggal Pesan
              </p>
              <p className="mt-1 text-sm font-extrabold">
                {new Date(result.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <p className="text-xs text-muted-foreground">
              Metode: <strong className="text-foreground">{result.paymentMethod}</strong>
            </p>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard?tab=orders">Lihat di Dashboard →</Link>
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function TrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">
          Memuat halaman tracking...
        </div>
      }
    >
      <TrackingContent />
    </Suspense>
  );
}
