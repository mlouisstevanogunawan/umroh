import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { Brand } from "@/components/layout/header";

export function Footer() {
  return (
    <footer className="dark-emerald-panel islamic-pattern relative mt-auto text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <Brand light className="text-xl" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/70">
            Platform pencarian dan perbandingan paket umroh terpercaya di Indonesia.
          </p>
          <p className="mt-6 text-[11px] font-bold tracking-wider text-white/80">
            Hubungi Kami
          </p>
          <div className="mt-2.5 flex items-center gap-2.5">
            <a
              href="https://wa.me/6281234567890"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="flex size-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <MessageCircle className="size-4" />
            </a>
            <a
              href="mailto:salam@umrahqu.id"
              aria-label="Email"
              className="flex size-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <Mail className="size-4" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-3">
          <p className="text-[11px] font-bold tracking-wider text-white/80">
            Tautan Cepat
          </p>
          <div className="mt-1.5 h-[2px] w-7 rounded-full bg-gold/60" />
          <ul className="mt-3.5 space-y-2.5 text-sm text-white/70">
            <li>
              <Link href="/#kenapa" className="hover:text-white">
                Tentang
              </Link>
            </li>
            <li>
              <Link href="/#kenapa" className="hover:text-white">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/travel" className="hover:text-white">
                Blog
              </Link>
            </li>
            <li>
              <Link href="/#syarat" className="hover:text-white">
                Syarat &amp; Ketentuan
              </Link>
            </li>
            <li>
              <Link href="/#privasi" className="hover:text-white">
                Kebijakan Privasi
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <p className="text-[11px] font-bold tracking-wider text-white/80">
            Produk
          </p>
          <div className="mt-1.5 h-[2px] w-7 rounded-full bg-gold/60" />
          <ul className="mt-3.5 space-y-2.5 text-sm text-white/70">
            <li>
              <Link href="/#paket" className="hover:text-white">
                Paket
              </Link>
            </li>
            <li>
              <Link href="/#paket" className="hover:text-white">
                Promo
              </Link>
            </li>
            <li>
              <Link href="/travel" className="hover:text-white">
                Travel
              </Link>
            </li>
            <li>
              <Link href="/compare" className="hover:text-white">
                Bandingkan
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <p className="text-[11px] font-bold tracking-wider text-white/80">
            Ikuti Kami
          </p>
          <div className="mt-1.5 h-[2px] w-7 rounded-full bg-gold/60" />
          <div className="mt-3.5 flex items-center gap-2.5">
            {[
              { label: "Facebook", text: "f", href: "https://facebook.com" },
              { label: "Instagram", text: "ig", href: "https://instagram.com" },
              { label: "X", text: "𝕏", href: "https://x.com" },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                className="flex size-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white transition-colors hover:bg-white/20"
              >
                {s.text}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-4 text-xs text-white/60 sm:px-6 lg:px-8">
          © 2026 UmrahQu — PT. Universal Big Data. Hak Cipta Dilindungi.
        </div>
      </div>
    </footer>
  );
}
