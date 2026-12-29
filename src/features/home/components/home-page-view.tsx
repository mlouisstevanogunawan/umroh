"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  Building2,
  CalendarDays,
  Headphones,
  Lock,
  MapPin,
  RotateCcw,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { PackageCard } from "@/components/shared/package-card";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

type PartnerItem = {
  name: string;
  abbr: string;
  accent: string;
};

type PriceRange = "all" | "under30" | "30to40" | "over40";
type DurationRange = "all" | "short" | "medium" | "long";
type SortOption =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "duration-asc"
  | "duration-desc"
  | "seats-desc";

const DEFAULT_PARTNERS: PartnerItem[] = [
  { name: "PT. HISAR GLOBAL INDONESIA", abbr: "HG", accent: "bg-[#e0f2fe] text-[#0369a1]" },
  { name: "Batik Travel", abbr: "BT", accent: "bg-[#fef3c7] text-[#b45309]" },
  { name: "Persada Indonesia", abbr: "PI", accent: "bg-[#fee2e2] text-[#b91c1c]" },
  { name: "An-Nahl", abbr: "AN", accent: "bg-[#dcfce7] text-[#15803d]" },
  { name: "PT. Amanah Umroh Handal", abbr: "AU", accent: "bg-[#d1fae5] text-[#047857]" },
  { name: "PT. Radian Kharisma Wisata", abbr: "RK", accent: "bg-[#e0e7ff] text-[#4338ca]" },
  { name: "PT. Fio Amanah Perdana", abbr: "FA", accent: "bg-[#ffedd5] text-[#c2410c]" },
  { name: "PT. Al Dawood Barokah Utama", abbr: "AD", accent: "bg-[#f3e8ff] text-[#7e22ce]" },
];

const ACCENT_CYCLE = [
  "bg-[#e0f2fe] text-[#0369a1]",
  "bg-[#dcfce7] text-[#15803d]",
  "bg-[#fee2e2] text-[#b91c1c]",
  "bg-[#fef3c7] text-[#b45309]",
  "bg-[#e0e7ff] text-[#4338ca]",
];

const PRICE_LABELS: Record<PriceRange, string> = {
  all: "Semua Harga",
  under30: "< Rp 30 jt",
  "30to40": "Rp 30–40 jt",
  over40: "> Rp 40 jt",
};

const DURATION_LABELS: Record<DurationRange, string> = {
  all: "Semua Durasi",
  short: "≤ 9 Hari",
  medium: "10–12 Hari",
  long: "> 12 Hari",
};

const SORT_LABELS: Record<SortOption, string> = {
  recommended: "Rekomendasi",
  "price-asc": "Harga Terendah",
  "price-desc": "Harga Tertinggi",
  "duration-asc": "Durasi Terpendek",
  "duration-desc": "Durasi Terlama",
  "seats-desc": "Kursi Terbanyak",
};

export default function HomePage() {
  // Primary Hero search
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [month, setMonth] = useState("");
  const [searched, setSearched] = useState(false);

  // PRD Smart Filters & Sorting
  const [showFilters, setShowFilters] = useState(false);
  const [selectedType, setSelectedType] = useState("Semua");
  const [priceRange, setPriceRange] = useState<PriceRange>("all");
  const [durationRange, setDurationRange] = useState<DurationRange>("all");
  const [minStars, setMinStars] = useState<number>(0);
  const [airline, setAirline] = useState("");
  const [agencyFilter, setAgencyFilter] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("recommended");

  const { packages: packageList, compare, packagesLoading, packagesError } = useStore();

  // Dynamic filter options from live Supabase packages
  const packageTypes = useMemo(() => {
    const types = Array.from(new Set(packageList.map((p) => p.type))).filter(Boolean);
    return ["Semua", ...types];
  }, [packageList]);

  const months = useMemo(() => {
    return Array.from(
      new Set(packageList.map((pkg) => pkg.departure.trim().split(/\s+/)[1]).filter(Boolean))
    );
  }, [packageList]);

  const cities = useMemo(() => {
    return Array.from(new Set(packageList.map((pkg) => pkg.city))).filter(Boolean);
  }, [packageList]);

  const airlines = useMemo(() => {
    return Array.from(new Set(packageList.map((pkg) => pkg.airline))).filter(Boolean);
  }, [packageList]);

  const agencies = useMemo(() => {
    return Array.from(new Set(packageList.map((pkg) => pkg.agency))).filter(Boolean);
  }, [packageList]);

  // Apply Smart Filters + Sorting (PRD Ranking Logic)
  const filteredAndSorted = useMemo(() => {
    const result = packageList.filter((pkg) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        `${pkg.name} ${pkg.agency} ${pkg.type} ${pkg.airline} ${pkg.hotelMakkah} ${pkg.hotelMadinah} ${pkg.city}`
          .toLowerCase()
          .includes(q);
      const matchesCity = !city || pkg.city === city;
      const matchesMonth = !month || pkg.departure.toLowerCase().includes(month.toLowerCase());
      const matchesType =
        selectedType === "Semua" || pkg.type.toLowerCase() === selectedType.toLowerCase();
      const matchesPrice =
        priceRange === "all" ||
        (priceRange === "under30" && pkg.price < 30000000) ||
        (priceRange === "30to40" && pkg.price >= 30000000 && pkg.price <= 40000000) ||
        (priceRange === "over40" && pkg.price > 40000000);
      const matchesDuration =
        durationRange === "all" ||
        (durationRange === "short" && pkg.duration <= 9) ||
        (durationRange === "medium" && pkg.duration >= 10 && pkg.duration <= 12) ||
        (durationRange === "long" && pkg.duration > 12);
      const matchesStars = minStars === 0 || pkg.stars >= minStars;
      const matchesAirline = !airline || pkg.airline === airline;
      const matchesAgency = !agencyFilter || pkg.agency === agencyFilter;
      const matchesAvailable = !onlyAvailable || pkg.seats > 0;

      return (
        matchesQuery &&
        matchesCity &&
        matchesMonth &&
        matchesType &&
        matchesPrice &&
        matchesDuration &&
        matchesStars &&
        matchesAirline &&
        matchesAgency &&
        matchesAvailable
      );
    });

    return [...result].sort((a, b) => {
      switch (sortBy) {
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "duration-asc":
          return a.duration - b.duration;
        case "duration-desc":
          return b.duration - a.duration;
        case "seats-desc":
          return b.seats - a.seats;
        default: {
          // Recommended: relevance x availability x hotel stars
          const scoreA = a.stars * 2 + a.seats / Math.max(1, a.quota);
          const scoreB = b.stars * 2 + b.seats / Math.max(1, b.quota);
          return scoreB - scoreA;
        }
      }
    });
  }, [
    packageList,
    query,
    city,
    month,
    selectedType,
    priceRange,
    durationRange,
    minStars,
    airline,
    agencyFilter,
    onlyAvailable,
    sortBy,
  ]);

  // Active filter chips for clear visibility
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (query.trim()) chips.push({ key: "query", label: `"${query.trim()}"`, onClear: () => setQuery("") });
    if (city) chips.push({ key: "city", label: `Asal: ${city}`, onClear: () => setCity("") });
    if (month) chips.push({ key: "month", label: `Bulan: ${month}`, onClear: () => setMonth("") });
    if (selectedType !== "Semua")
      chips.push({ key: "type", label: `Tipe: ${selectedType}`, onClear: () => setSelectedType("Semua") });
    if (priceRange !== "all")
      chips.push({ key: "price", label: PRICE_LABELS[priceRange], onClear: () => setPriceRange("all") });
    if (durationRange !== "all")
      chips.push({
        key: "duration",
        label: DURATION_LABELS[durationRange],
        onClear: () => setDurationRange("all"),
      });
    if (minStars > 0)
      chips.push({ key: "stars", label: `Hotel ${minStars}★+`, onClear: () => setMinStars(0) });
    if (airline)
      chips.push({ key: "airline", label: `Maskapai: ${airline}`, onClear: () => setAirline("") });
    if (agencyFilter)
      chips.push({ key: "agency", label: `Travel: ${agencyFilter}`, onClear: () => setAgencyFilter("") });
    if (onlyAvailable)
      chips.push({
        key: "available",
        label: "Kursi Tersedia",
        onClear: () => setOnlyAvailable(false),
      });
    return chips;
  }, [
    query,
    city,
    month,
    selectedType,
    priceRange,
    durationRange,
    minStars,
    airline,
    agencyFilter,
    onlyAvailable,
  ]);

  const advancedFilterCount =
    (priceRange !== "all" ? 1 : 0) +
    (durationRange !== "all" ? 1 : 0) +
    (minStars > 0 ? 1 : 0) +
    (airline ? 1 : 0) +
    (agencyFilter ? 1 : 0) +
    (onlyAvailable ? 1 : 0);

  const resetAllFilters = () => {
    setQuery("");
    setCity("");
    setMonth("");
    setSelectedType("Semua");
    setPriceRange("all");
    setDurationRange("all");
    setMinStars(0);
    setAirline("");
    setAgencyFilter("");
    setOnlyAvailable(false);
    setSortBy("recommended");
    setSearched(false);
  };

  // Combine default trusted partners + any live Supabase agencies so marquee stays rich
  const partners = useMemo<PartnerItem[]>(() => {
    const existingNames = new Set(DEFAULT_PARTNERS.map((p) => p.name.toLowerCase()));
    const extras: PartnerItem[] = [];
    const seen = new Set<string>();
    for (const pkg of packageList) {
      const raw = pkg.agency.trim();
      const key = raw.toLowerCase();
      if (!raw || existingNames.has(key) || seen.has(key)) continue;
      seen.add(key);
      const abbr = raw
        .replace(/^pt\.?\s*/i, "")
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      extras.push({
        name: raw,
        abbr: abbr || "TR",
        accent: ACCENT_CYCLE[extras.length % ACCENT_CYCLE.length],
      });
    }
    return [...DEFAULT_PARTNERS, ...extras];
  }, [packageList]);

  const marqueeTrack = [...partners, ...partners];

  return (
    <div className="bg-background">
      {/* Hero Section */}
      <section className="relative flex min-h-[420px] items-center justify-center overflow-hidden bg-emerald-deep py-16 text-white sm:min-h-[460px]">
        <img
          src="/gallery/kaaba-hero.jpg"
          alt="Ka'bah di Masjidil Haram Makkah pada malam hari"
          className="absolute inset-0 h-full w-full object-cover object-[50%_75%] opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#071913]/75 via-[#0a231a]/50 to-[#071913]/85" />

        <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center sm:px-6">
          <p className="text-xs font-medium tracking-wide text-white/85 sm:text-sm">
            Marketplace Umrah, Haji, Wisata Halal
          </p>
          <h1 className="mt-3 text-3xl font-medium tracking-tight text-white sm:text-5xl lg:text-[54px]">
            Cari, Bandingkan &amp; Pesan Langsung
          </h1>

          {/* Floating Search Panel */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearched(true);
              document.querySelector("#paket")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="mx-auto mt-8 flex max-w-4xl flex-col gap-3 rounded-2xl bg-white p-4 text-left text-[#14241e] shadow-2xl sm:flex-row sm:items-end sm:p-5"
          >
            <label className="flex flex-1 flex-col gap-1.5">
              <span className="text-[11px] font-bold text-[#1f2e27]">Travel / Paket</span>
              <div className="flex h-11 items-center gap-2 rounded-lg border border-[#dfd9ca] bg-white px-3 transition-colors focus-within:border-primary">
                <Building2 className="size-4 shrink-0 text-[#5d6a64]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari travel, paket, hotel, maskapai..."
                  aria-label="Cari travel atau paket"
                  className="w-full bg-transparent text-xs font-medium text-[#14241e] outline-none placeholder:text-[#8b9490]"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5 sm:w-52">
              <span className="text-[11px] font-bold text-[#1f2e27]">Keberangkatan</span>
              <div className="flex h-11 items-center gap-2 rounded-lg border border-[#dfd9ca] bg-white px-3 transition-colors focus-within:border-primary">
                <MapPin className="size-4 shrink-0 text-[#5d6a64]" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label="Kota asal keberangkatan"
                  className="w-full bg-transparent text-xs font-medium text-[#14241e] outline-none cursor-pointer"
                >
                  <option value="">Kota asal...</option>
                  {cities.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="flex flex-col gap-1.5 sm:w-48">
              <span className="text-[11px] font-bold text-[#1f2e27]">Waktu</span>
              <div className="flex h-11 items-center gap-2 rounded-lg border border-[#dfd9ca] bg-white px-3 transition-colors focus-within:border-primary">
                <CalendarDays className="size-4 shrink-0 text-[#5d6a64]" />
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  aria-label="Bulan keberangkatan"
                  className="w-full bg-transparent text-xs font-medium text-[#14241e] outline-none cursor-pointer"
                >
                  <option value="">Semua Bulan</option>
                  {months.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <Button
              type="submit"
              variant="gold"
              className="h-11 shrink-0 rounded-lg px-7 text-xs font-bold"
            >
              <Search className="size-3.5" />
              Cari
            </Button>
          </form>

          {/* Subtle Stats Strip */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-6 text-xs text-white/85">
            <span className="flex items-center gap-2">
              <strong className="text-base font-extrabold text-white">{partners.length}</strong>
              <span>Travel Mitra Terverifikasi</span>
            </span>
            <span className="h-4 w-px bg-white/25" />
            <span className="flex items-center gap-2">
              <strong className="text-base font-extrabold text-white">{packageList.length}</strong>
              <span>Paket Umrah Aktif</span>
            </span>
          </div>
        </div>
      </section>

      {/* Paket Umrah Section + Smart Filters & Sorting */}
      <section id="paket" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-primary sm:text-[32px]">
              {searched || activeChips.length > 0 ? "Hasil Pencarian Paket" : "Paket Umrah"}
            </h2>
            <div className="mt-2 h-[3px] w-14 rounded-full bg-gold" />
          </div>

          <div className="flex items-center gap-3 pb-1">
            {activeChips.length > 0 && (
              <span className="text-xs text-muted-foreground">
                Menampilkan <strong className="text-foreground">{filteredAndSorted.length}</strong>{" "}
                dari {packageList.length} paket
              </span>
            )}
            <Link
              href="/compare"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-colors hover:text-emerald-brand"
            >
              Semua <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Smart Filter & Sorting Toolbar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {/* Quick Type Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {packageTypes.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {type}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Smart Filter Toggle + Sort Select */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={showFilters || advancedFilterCount > 0 ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
              className="h-9 gap-1.5"
            >
              <SlidersHorizontal className="size-3.5" />
              Filter
              {advancedFilterCount > 0 && (
                <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-extrabold text-[#1f1907]">
                  {advancedFilterCount}
                </span>
              )}
            </Button>

            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs">
              <ArrowUpDown className="size-3.5 shrink-0 text-muted-foreground" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Urutkan paket"
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
              >
                {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                  <option key={key} value={key}>
                    {SORT_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Expandable Smart Filters Panel */}
        {showFilters && (
          <Card className="mb-5 p-5 animate-fade-in">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {/* Price Range */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  Rentang Harga
                </label>
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value as PriceRange)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium outline-none focus:border-ring"
                >
                  {(Object.keys(PRICE_LABELS) as PriceRange[]).map((k) => (
                    <option key={k} value={k}>
                      {PRICE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Duration */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  Durasi
                </label>
                <select
                  value={durationRange}
                  onChange={(e) => setDurationRange(e.target.value as DurationRange)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium outline-none focus:border-ring"
                >
                  {(Object.keys(DURATION_LABELS) as DurationRange[]).map((k) => (
                    <option key={k} value={k}>
                      {DURATION_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hotel Stars */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  Bintang Hotel
                </label>
                <select
                  value={minStars}
                  onChange={(e) => setMinStars(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium outline-none focus:border-ring"
                >
                  <option value={0}>Semua Bintang</option>
                  <option value={3}>Minimal Bintang 3</option>
                  <option value={4}>Minimal Bintang 4</option>
                  <option value={5}>Bintang 5 Saja</option>
                </select>
              </div>

              {/* Airline */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  Maskapai
                </label>
                <select
                  value={airline}
                  onChange={(e) => setAirline(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium outline-none focus:border-ring"
                >
                  <option value="">Semua Maskapai</option>
                  {airlines.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              {/* Agency */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  Travel Partner
                </label>
                <select
                  value={agencyFilter}
                  onChange={(e) => setAgencyFilter(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium outline-none focus:border-ring"
                >
                  <option value="">Semua Travel</option>
                  {agencies.map((ag) => (
                    <option key={ag} value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-foreground cursor-pointer">
                <Switch checked={onlyAvailable} onCheckedChange={setOnlyAvailable} />
                Hanya tampilkan paket dengan kursi tersedia
              </label>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetAllFilters}
                className="text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" /> Hapus Semua Filter
              </Button>
            </div>
          </Card>
        )}

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <Badge
                key={chip.key}
                variant="secondary"
                className="gap-1.5 py-1 pl-2.5 pr-1.5 text-[11px] font-semibold"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onClear}
                  aria-label={`Hapus filter ${chip.label}`}
                  className="rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-bold text-emerald-brand hover:underline cursor-pointer"
            >
              Hapus semua
            </button>
          </div>
        )}

        {packagesError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-[#f0c2be] bg-[#fdf1f0] px-4 py-3 text-sm text-[#a32c20]"
          >
            {packagesError}
          </div>
        )}

        {packagesLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="overflow-hidden p-2.5">
                <Skeleton className="aspect-[4/3] w-full rounded-lg" />
                <div className="space-y-2 pt-3">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-5 w-28 rounded-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : filteredAndSorted.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredAndSorted.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        ) : (
          <Card className="flex flex-col items-center justify-center py-16 text-center">
            <Search className="size-10 text-muted-foreground/60" />
            <h3 className="mt-3 text-base font-bold">Paket tidak ditemukan</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Tidak ada paket yang cocok dengan filter pencarian Anda. Coba ubah kata kunci atau
              hapus beberapa filter.
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={resetAllFilters}>
              <RotateCcw className="size-3.5" /> Hapus Semua Filter
            </Button>
          </Card>
        )}

        {/* Floating Compare Bar when packages selected */}
        {compare.length > 0 && (
          <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-primary px-5 py-2.5 text-sm text-white shadow-xl">
            <Scale className="size-4 text-gold" />
            <span>
              <strong>{compare.length}</strong>/3 paket dibandingkan
            </span>
            <Button variant="gold" size="sm" asChild className="rounded-full">
              <Link href="/compare">
                Bandingkan <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        )}
      </section>

      {/* Kenapa Pilih UmrahQu? */}
      <section id="kenapa" className="border-y border-border/70 bg-muted/55 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-primary sm:text-[32px]">
              Kenapa Pilih UmrahQu?
            </h2>
            <div className="mt-2 h-[3px] w-14 rounded-full bg-gold" />
            <p className="mt-4 text-sm text-muted-foreground">
              Kami membantu Anda menemukan paket umrah terbaik dengan mudah dan terpercaya.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                icon: Award,
                title: "Bandingkan Paket",
                desc: "Bandingkan harga, fasilitas, dan itinerary dari berbagai travel dalam satu tampilan.",
              },
              {
                icon: Shield,
                title: "Travel Terpercaya",
                desc: "Semua travel partner kami telah terverifikasi dan memiliki track record yang baik.",
              },
              {
                icon: Headphones,
                title: "Mudah & Cepat",
                desc: "Proses pemesanan yang mudah dengan dukungan pelanggan 24/7.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-2xl bg-[#063628] p-6 text-white shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                    <Icon className="size-5 text-white" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/75">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Travel Partner Terpercaya — Infinite Auto-Scrolling Marquee */}
      <section id="travel" className="border-b border-border/70 bg-background py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-extrabold tracking-tight text-primary sm:text-[26px]">
              Travel Partner Terpercaya
            </h2>
            <Link
              href="/travel"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-colors hover:text-emerald-brand"
            >
              Semua <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="marquee-wrapper relative mx-auto max-w-7xl overflow-hidden py-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-background to-transparent sm:w-24" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-background to-transparent sm:w-24" />

          <div className="animate-marquee flex w-max items-center gap-5 px-4">
            {marqueeTrack.map((partner, index) => (
              <Link
                key={`${partner.name}-${index}`}
                href="/travel/an-nahl"
                className="flex shrink-0 items-center gap-2.5 rounded-xl border border-border bg-card px-5 py-3 text-xs font-semibold text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all hover:border-primary/40 hover:shadow-md"
              >
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${partner.accent}`}
                >
                  {partner.abbr}
                </span>
                <span className="whitespace-nowrap">{partner.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Assurance Cards Strip */}
      <section className="bg-muted/35 py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            {
              icon: Lock,
              title: "Pembayaran Aman",
              desc: "Dana tersimpan hingga perjalanan terkonfirmasi",
            },
            {
              icon: ShieldCheck,
              title: "Travel Terverifikasi",
              desc: "Semua mitra terdaftar & berizin resmi Kemenag RI",
            },
            {
              icon: TrendingUp,
              title: "Harga Transparan",
              desc: "Tidak ada biaya tersembunyi",
            },
            {
              icon: Wallet,
              title: "Bayar Bertahap",
              desc: "DP dulu, pelunasan maksimal H-30 keberangkatan",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="flex-row items-center gap-3.5 p-5 transition-colors hover:border-primary/30"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#ebd594] bg-gold-soft text-[#b58712] dark:border-[#5e4a16] dark:text-[#f0c75e]">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                    {item.desc}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
