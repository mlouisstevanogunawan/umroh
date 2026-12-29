import type { ReactNode } from "react";
import { Brand } from "@/components/layout/header";

export function AuthShell({
  children,
  title,
  accent,
  description,
}: {
  children: ReactNode;
  title: string;
  accent: string;
  description: string;
}) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left dark emerald brand panel matching image copy 2 & 3 */}
      <aside className="dark-emerald-panel islamic-pattern relative hidden flex-col justify-between p-12 text-white lg:flex">
        <Brand light className="text-xl" />

        <div className="max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            {title}
            <br />
            <span className="text-[#e8efec]">{accent}</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/70">{description}</p>

          <div className="mt-8 flex items-center gap-8 border-t border-white/10 pt-6">
            <div>
              <p className="text-2xl font-extrabold">8</p>
              <p className="text-xs text-white/60">Travel Mitra Terverifikasi</p>
            </div>
            <div className="h-9 w-px bg-white/15" />
            <div>
              <p className="text-2xl font-extrabold">49</p>
              <p className="text-xs text-white/60">Paket Umrah Aktif</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-white/45">© 2026 UmrahQu. Seluruh hak cipta.</p>
      </aside>

      {/* Right clean form panel */}
      <section className="flex flex-col items-center justify-center bg-card px-6 py-12 sm:px-12">
        <div className="mb-8 lg:hidden">
          <Brand className="text-xl" />
        </div>
        <div className="w-full max-w-[380px]">{children}</div>
      </section>
    </div>
  );
}
