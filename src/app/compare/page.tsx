"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight, Heart, RotateCcw, Scale, Share2, Star, X } from "lucide-react";
import { formatRupiah, type UmrahPackage } from "@/lib/packages";
import { useStore } from "@/lib/store";

export default function ComparePage() {
  const { packages, compare, toggleCompare, toggleWishlist, wishlist, packagesLoading } = useStore();
  const selected = packages.filter((pkg) => compare.includes(pkg.id));
  const [selectorOpen, setSelectorOpen] = useState(false);

  const resetAll = () => {
    selected.forEach((p) => toggleCompare(p.id));
  };

  const rows: { label: string; value: (pkg: UmrahPackage) => ReactNode }[] = [
    {
      label: "Harga",
      value: (pkg) => (
        <span className="compare-price-val">
          {formatRupiah(pkg.price)} <small>/ orang</small>
        </span>
      ),
    },
    {
      label: "Tipe Paket",
      value: (pkg) => <span>{pkg.type}</span>,
    },
    {
      label: "Durasi",
      value: (pkg) => <span>{pkg.duration} Hari</span>,
    },
    {
      label: "Bulan Berangkat",
      value: (pkg) => <span>{pkg.departure ? pkg.departure.split("·")[0].trim() : "—"}</span>,
    },
    {
      label: "Maskapai",
      value: (pkg) => <span>{pkg.airline}</span>,
    },
    {
      label: "Hotel Makkah",
      value: (pkg) => <span>{pkg.hotelMakkah.split("(")[0].trim()}</span>,
    },
    {
      label: "Bintang Makkah",
      value: (pkg) => (
        <span className="compare-stars">
          {Array.from({ length: pkg.stars }, (_, i) => (
            <Star key={i} size={13} fill="currentColor" />
          ))}
        </span>
      ),
    },
    {
      label: "Hotel Madinah",
      value: (pkg) => <span>{pkg.hotelMadinah.split("(")[0].trim()}</span>,
    },
    {
      label: "Bintang Madinah",
      value: (pkg) => (
        <span className="compare-stars">
          {Array.from({ length: pkg.stars }, (_, i) => (
            <Star key={i} size={13} fill="currentColor" />
          ))}
        </span>
      ),
    },
    {
      label: "Kuota",
      value: (pkg) => <span>{pkg.quota}</span>,
    },
    {
      label: "Sisa Kursi",
      value: (pkg) => <span>{pkg.seats ? `${pkg.seats} kursi` : "—"}</span>,
    },
    {
      label: "Fasilitas",
      value: (pkg) => (
        <span>
          {pkg.facilities && pkg.facilities.length > 0 ? pkg.facilities.slice(0, 3).join(", ") : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="page-width compare-page-ref tab-fade-in">
      <div className="compare-header-ref">
        <div className="compare-header-title-ref">
          <span className="compare-badge-icon-ref">
            <Scale size={20} />
          </span>
          <h1>Bandingkan Paket</h1>
        </div>
      </div>

      <div className="compare-sub-bar">
        <span className="muted">{selected.length}/3 paket dipilih</span>
        {selected.length > 0 && (
          <button className="reset-compare-text-btn" onClick={resetAll}>
            <RotateCcw size={13} /> Atur Ulang
          </button>
        )}
      </div>

      {selected.length > 0 ? (
        <div className="compare-container-ref">
          {/* Top Slots Grid */}
          <div className="compare-slots-grid">
            {selected.map((pkg) => {
              const perDay = Math.round(pkg.price / pkg.duration / 1000);
              const isWish = wishlist.includes(pkg.id);
              return (
                <div className="compare-slot-card tab-fade-in" key={pkg.id}>
                  <div className="compare-slot-image-wrap">
                    <div
                      className="compare-slot-image"
                      style={{ backgroundImage: `url("${pkg.image}")` }}
                    />
                    <span className="badge-active-ref">Aktif</span>
                    <button
                      className="slot-remove-btn"
                      onClick={() => toggleCompare(pkg.id)}
                      aria-label="Hapus dari perbandingan"
                    >
                      <X size={15} />
                    </button>
                    <div className="slot-floating-actions">
                      <button
                        className={`slot-icon-btn${isWish ? " wish-active" : ""}`}
                        onClick={() => toggleWishlist(pkg.id)}
                        aria-label="Simpan ke wishlist"
                      >
                        <Heart size={14} fill={isWish ? "currentColor" : "none"} />
                      </button>
                      <button
                        className="slot-icon-btn"
                        onClick={() => {
                          if (navigator.share) {
                            navigator.share({ title: pkg.name, url: window.location.href });
                          }
                        }}
                        aria-label="Bagikan paket"
                      >
                        <Share2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="compare-slot-meta">
                    <b>{pkg.name}</b>
                    <small className="muted">Rp {perDay}rb / hari</small>
                  </div>
                </div>
              );
            })}

            {/* Empty Slots */}
            {selected.length < 3 &&
              Array.from({ length: 3 - selected.length }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  className="compare-slot-card empty-dashed"
                  onClick={() => setSelectorOpen(true)}
                >
                  <span className="plus-sign">+</span>
                  <b>Tambah Paket</b>
                  <small className="muted">pilih dari daftar paket</small>
                </button>
              ))}
          </div>

          {/* Comparison Table */}
          <div className="compare-table-ref">
            {rows.map((row) => (
              <div className="compare-table-row" key={row.label}>
                <div className="table-label-col">{row.label}</div>
                {selected.map((pkg) => (
                  <div className="table-value-col" key={pkg.id}>
                    {row.value(pkg)}
                  </div>
                ))}
                {Array.from({ length: 3 - selected.length }, (_, index) => (
                  <div className="table-value-col empty" key={index}>
                    —
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Primary Action Button */}
          <div className="compare-bottom-action">
            <Link
              href={`/booking/${selected[0].id}`}
              className="button button-primary button-select-package"
            >
              Pilih Paket Ini
            </Link>
          </div>
        </div>
      ) : (
        <div className="empty-compare card">
          <Scale size={42} />
          <h2>{packagesLoading ? "Memuat katalog paket..." : "Belum ada paket yang dibandingkan"}</h2>
          <p>
            {packagesLoading
              ? "Menghubungkan ke database Supabase..."
              : "Pilih hingga 3 paket umrah dari katalog untuk melihat perbandingan fasilitas dan harganya."}
          </p>
          <button className="button button-primary" onClick={() => setSelectorOpen(true)}>
            Pilih Paket Umrah <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* Package Selector Modal */}
      {selectorOpen && (
        <>
          <div className="dropdown-backdrop" onClick={() => setSelectorOpen(false)} />
          <div className="selector-modal card tab-fade-in">
            <div className="selector-modal-header">
              <h3>Pilih Paket untuk Dibandingkan</h3>
              <button onClick={() => setSelectorOpen(false)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>
            <div className="selector-list">
              {packages.map((pkg) => {
                const isSelected = compare.includes(pkg.id);
                return (
                  <button
                    key={pkg.id}
                    className={`selector-item${isSelected ? " selected" : ""}`}
                    onClick={() => {
                      toggleCompare(pkg.id);
                      setSelectorOpen(false);
                    }}
                    disabled={isSelected && selected.length >= 3}
                  >
                    <div
                      className="selector-thumb"
                      style={{ backgroundImage: `url("${pkg.image}")` }}
                    />
                    <div className="selector-details">
                      <b>{pkg.name}</b>
                      <small className="muted">{pkg.city} · {pkg.duration} Hari</small>
                      <strong>{formatRupiah(pkg.price)}</strong>
                    </div>
                    <span className="selector-action">
                      {isSelected ? "Terpilih ✓" : "+ Tambah"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
