"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Award,
  Building2,
  Clock,
  ExternalLink,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  ShieldCheck,
  Star,
  Users,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/packages";
import { useStore } from "@/lib/store";

export default function TravelPartnerPage() {
  const { packages, wishlist, toggleWishlist } = useStore();

  const [activeGalleryImg, setActiveGalleryImg] = useState<string | null>(null);

  // Agency data
  const agency = {
    name: "PT An Nahl Mandiri Berkah",
    legalName: "PT An Nahl Mandiri Berkah Tours & Travel",
    kemenagNumber: "U.123/2020",
    accreditation: "Akreditasi A",
    rating: 4.9,
    reviewCount: 1420,
    experienceYears: 12,
    jamaahCount: "18.500+",
    satisfactionRate: "99.8%",
    phone: "+62 21 7890 1234",
    whatsapp: "+62 812 3456 7890",
    email: "info@annahl-travel.com",
    address: "Graha An Nahl, Jl. TB Simatupang No. 18, Cilandak, Jakarta Selatan 12430",
    hours: "Senin – Sabtu: 08:30 – 17:00 WIB",
    about:
      "PT An Nahl Mandiri Berkah adalah penyelenggara perjalanan ibadah umrah dan haji khusus resmi berizin Kementerian Agama RI dengan Akreditasi A. Berdiri sejak tahun 2014, kami berkomitmen memberikan pelayanan ibadah umrah yang amanah, transparan, dan sesuai sunnah Rasulullah ﷺ dengan bimbingan asatidz berpengalaman.",
    vision:
      "Menjadi biro perjalanan ibadah umrah dan haji khusus paling terpercaya di Indonesia dengan mengutamakan kenyamanan, kepastian jadwal, dan kekhusyukan ibadah para dhuyufurrahman.",
  };

  // Filter packages belonging to this agency
  const agencyPackages = packages.filter(
    (p) =>
      p.agency.toLowerCase().includes("an nahl") ||
      p.agency.toLowerCase().includes("an-nahl")
  );

  // Gallery items matching reference
  const galleryItems = [
    {
      title: "Manasik & Tawaf di Depan Ka'bah",
      location: "Masjidil Haram, Makkah",
      image: "/gallery/kaaba.png",
    },
    {
      title: "Ziarah Raudhah & Masjid Nabawi",
      location: "Madinah Al-Munawwarah",
      image: "/gallery/banner1.png",
    },
    {
      title: "Pelepasan Jamaah di Bandara Soekarno-Hatta",
      location: "Terminal 3 Soekarno-Hatta",
      image: "/gallery/banner2.png",
    },
    {
      title: "Kunjungan Sejarah di Jabal Uhud",
      location: "Madinah",
      image: "/gallery/kaaba.png",
    },
    {
      title: "Makan Bersama & Ramah Tamah Jamaah",
      location: "Hotel Bintang 5 Makkah",
      image: "/gallery/banner1.png",
    },
    {
      title: "Foto Bersama Jamaah Kloter Syawal",
      location: "Pelataran Masjidil Haram",
      image: "/gallery/banner2.png",
    },
  ];

  return (
    <div className="page-width travel-profile-page">
      {/* Breadcrumb Navigation */}
      <nav className="breadcrumbs" aria-label="Jejak navigasi">
        <Link href="/">Beranda</Link>
        <span>/</span>
        <Link href="/travel">Mitra Travel</Link>
        <span>/</span>
        <b>{agency.name}</b>
      </nav>

      {/* Hero Agency Profile Banner (image copy 6.png) */}
      <section className="card travel-hero-banner">
        <div className="agency-hero-top">
          <div className="agency-logo-emblem">
            <Building2 size={36} className="text-gold" />
          </div>
          <div className="agency-hero-title">
            <div className="agency-badge-row">
              <span className="badge-kemenag">
                <ShieldCheck size={14} /> Izin Kemenag No. {agency.kemenagNumber}
              </span>
              <span className="badge-accreditation">{agency.accreditation}</span>
            </div>
            <h1>{agency.name}</h1>
            <p className="agency-legal-name">{agency.legalName}</p>
          </div>
        </div>

        {/* Operational Statistics Bar */}
        <div className="agency-stats-bar">
          <div className="stat-node">
            <b>{agency.experienceYears} Tahun</b>
            <small className="muted">Pengalaman Resmi</small>
          </div>
          <div className="stat-separator" />
          <div className="stat-node">
            <b>{agency.jamaahCount}</b>
            <small className="muted">Jamaah Berangkat</small>
          </div>
          <div className="stat-separator" />
          <div className="stat-node">
            <b>{agency.satisfactionRate}</b>
            <small className="muted">Tingkat Kepuasan</small>
          </div>
          <div className="stat-separator" />
          <div className="stat-node">
            <div className="rating-pill">
              <Star size={15} fill="#d4af37" color="#d4af37" />
              <b>{agency.rating}</b>
            </div>
            <small className="muted">({agency.reviewCount} Ulasan)</small>
          </div>
        </div>
      </section>

      {/* Main Layout: Left Content & Right Sticky Sidebar */}
      <div className="travel-content-layout">
        <div className="travel-main-column">
          {/* Tentang Kami Section */}
          <section className="card travel-section">
            <h2>Tentang {agency.name}</h2>
            <p className="about-text">{agency.about}</p>
            <p className="about-text">{agency.vision}</p>
          </section>

          {/* Legalitas & Keanggotaan Resmi */}
          <section className="card travel-section">
            <h2>Legalitas &amp; Sertifikasi Resmi</h2>
            <p className="muted small">
              Keamanan dan kepastian keberangkatan jemaah dilindungi oleh legalitas hukum yang sah.
            </p>

            <div className="legal-badges-grid">
              <div className="legal-item">
                <ShieldCheck size={22} className="text-gold" />
                <div>
                  <b>Kementerian Agama RI</b>
                  <small className="muted">SK Izin PPIU No. {agency.kemenagNumber}</small>
                </div>
              </div>

              <div className="legal-item">
                <Award size={22} className="text-gold" />
                <div>
                  <b>Akreditasi A Badan Akreditasi</b>
                  <small className="muted">Predikat Kinerja Pelayanan Sangat Baik</small>
                </div>
              </div>

              <div className="legal-item">
                <Plane size={22} className="text-gold" />
                <div>
                  <b>Anggota Resmi IATA</b>
                  <small className="muted">International Air Transport Association</small>
                </div>
              </div>

              <div className="legal-item">
                <Building2 size={22} className="text-gold" />
                <div>
                  <b>Anggota HIMPUH &amp; ASITA</b>
                  <small className="muted">Asosiasi Resmi Travel Umrah &amp; Haji Indonesia</small>
                </div>
              </div>
            </div>
          </section>

          {/* Dokumentasi & Galeri Keberangkatan (image copy 6.png) */}
          <section className="card travel-section">
            <div className="card-heading-clean">
              <div>
                <h2>Dokumentasi &amp; Galeri Keberangkatan</h2>
                <p className="muted small">Momen khusyuk dan kebersamaan para jemaah di Tanah Suci.</p>
              </div>
            </div>

            <div className="travel-gallery-grid">
              {galleryItems.map((item, idx) => (
                <div
                  key={idx}
                  role="button"
                  tabIndex={0}
                  className="gallery-card-item"
                  onClick={() => setActiveGalleryImg(item.image)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setActiveGalleryImg(item.image);
                  }}
                >
                  <div
                    className="gallery-photo"
                    style={{ backgroundImage: `url("${item.image}")` }}
                  />
                  <div className="gallery-caption">
                    <b>{item.title}</b>
                    <small className="muted">{item.location}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Paket Umrah Tersedia dari Travel Ini */}
          <section className="card travel-section">
            <div className="card-heading-clean">
              <div>
                <h2>Paket Umrah Tersedia dari {agency.name}</h2>
                <p className="muted small">
                  Pilihan paket terpercaya dengan kepastian jadwal penerbangan dan fasilitas hotel berbintang.
                </p>
              </div>
              <span className="badge-count-pill">{agencyPackages.length} Paket Aktif</span>
            </div>

            <div className="package-grid agency-packages-grid">
              {agencyPackages.map((pkg) => {
                const isSaved = wishlist.includes(pkg.id);
                return (
                  <article className="card package-card" key={pkg.id}>
                    <div
                      className="package-image"
                      style={{ backgroundImage: `url("${pkg.image}")` }}
                    >
                      <button
                        type="button"
                        aria-label="Simpan paket"
                        className={`wishlist-button ${isSaved ? "active" : ""}`}
                        onClick={() => toggleWishlist(pkg.id)}
                      >
                        <Heart size={16} fill={isSaved ? "currentColor" : "none"} />
                      </button>
                      <span className="cashback-badge">
                        Cashback {formatRupiah(pkg.cashback)}
                      </span>
                    </div>

                    <div className="package-content">
                      <span className="package-agency">{pkg.agency}</span>
                      <h3>{pkg.name}</h3>

                      <div className="package-meta">
                        <span><Clock size={14} /> {pkg.duration} Hari</span>
                        <span><MapPin size={14} /> {pkg.city}</span>
                        <span><Plane size={14} /> {pkg.airline}</span>
                        <span><Users size={14} /> Sisa {pkg.seats} Kursi</span>
                      </div>

                      <div className="hotel-rating-row">
                        <small className="muted">Hotel Bintang 5 Mekkah &amp; Madinah</small>
                      </div>

                      <div className="package-footer">
                        <div>
                          <small className="muted">Mulai dari</small>
                          <p className="package-price">{formatRupiah(pkg.price)}</p>
                        </div>
                        <Link className="button button-primary button-small" href={`/packages/${pkg.id}`}>
                          Lihat Detail
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sticky Sidebar: Kontak Langsung */}
        <aside className="travel-sidebar-column">
          <div className="card travel-contact-card">
            <h3>Hubungi Travel Langsung</h3>
            <p className="small muted">
              Konsultasikan rencana ibadah Anda secara langsung dengan customer service resmi.
            </p>

            <div className="contact-actions-stack">
              <a
                href={`https://wa.me/6281234567890?text=Halo%20Admin%20An%20Nahl,%20saya%20tertarik%20dengan%20paket%20umrah%20di%20UmrahQu`}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-whatsapp button-full"
              >
                <MessageCircle size={18} />
                <span>Chat via WhatsApp</span>
              </a>

              <a
                href={`tel:${agency.phone.replace(/[^0-9]/g, "")}`}
                className="button button-outline button-full"
              >
                <Phone size={16} />
                <span>Telepon: {agency.phone}</span>
              </a>
            </div>

            <div className="contact-details-list">
              <div className="contact-info-item">
                <Mail size={16} className="text-gold" />
                <div>
                  <small className="muted">Email Resmi</small>
                  <b>{agency.email}</b>
                </div>
              </div>

              <div className="contact-info-item">
                <MapPin size={16} className="text-gold" />
                <div>
                  <small className="muted">Kantor Pusat</small>
                  <b>{agency.address}</b>
                </div>
              </div>

              <div className="contact-info-item">
                <Clock size={16} className="text-gold" />
                <div>
                  <small className="muted">Jam Pelayanan</small>
                  <b>{agency.hours}</b>
                </div>
              </div>
            </div>

            <div className="map-preview-box">
              <div className="map-pin-circle">
                <MapPin size={24} className="text-gold" />
              </div>
              <b>Graha An Nahl Cilandak</b>
              <small className="muted">Jakarta Selatan, DKI Jakarta</small>
              <a
                href="https://maps.google.com/?q=Graha+An+Nahl+Cilandak+Jakarta+Selatan"
                target="_blank"
                rel="noopener noreferrer"
                className="text-link mt-2"
              >
                Buka di Google Maps <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </aside>
      </div>

      {/* Lightbox Modal for Gallery */}
      {activeGalleryImg && (
        <div className="modal-backdrop" onClick={() => setActiveGalleryImg(null)}>
          <div className="gallery-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close-btn"
              onClick={() => setActiveGalleryImg(null)}
            >
              <X size={20} />
            </button>
            <div
              className="lightbox-large-image"
              style={{ backgroundImage: `url("${activeGalleryImg}")` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
