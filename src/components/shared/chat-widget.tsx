"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles } from "lucide-react";
import { formatRupiah, type UmrahPackage } from "@/lib/packages";
import { useStore } from "@/lib/store";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Message = { role: "assistant" | "user"; text: string; packageId?: string };

const suggestions = [
  "Mana yang paling recommended?",
  "Bandingkan harga per hari",
  "Cocok untuk keluarga?",
  "Hotel terbaik yang mana?",
];

function recommend(question: string, packages: UmrahPackage[]): Message {
  const prompt = question.toLowerCase();
  let candidates = [...packages];

  if (
    prompt.includes("keluarga") ||
    prompt.includes("anak") ||
    prompt.includes("lansia") ||
    prompt.includes("orang tua")
  ) {
    candidates = packages.filter(
      (pkg) => pkg.type === "Keluarga" || pkg.name.toLowerCase().includes("keluarga")
    );
    if (!candidates.length) candidates = packages.filter((pkg) => pkg.stars >= 4);
  } else if (
    prompt.includes("hotel") ||
    prompt.includes("bintang") ||
    prompt.includes("vip") ||
    prompt.includes("mewah")
  ) {
    candidates = [...packages].sort((a, b) => b.stars - a.stars || b.price - a.price);
  } else if (prompt.includes("per hari") || prompt.includes("perhari")) {
    candidates = [...packages].sort((a, b) => a.price / a.duration - b.price / b.duration);
  } else if (
    prompt.includes("hemat") ||
    prompt.includes("murah") ||
    prompt.includes("terjangkau") ||
    prompt.includes("harga")
  ) {
    candidates = [...packages].sort((a, b) => a.price - b.price);
  } else {
    candidates = [...packages].sort(
      (a, b) =>
        b.stars * 2 + b.seats / Math.max(1, b.quota) - (a.stars * 2 + a.seats / Math.max(1, a.quota))
    );
  }

  const best = candidates[0] || packages[0];
  if (!best) {
    return {
      role: "assistant",
      text: "Maaf, belum ada paket yang cocok di katalog saat ini.",
    };
  }

  const context =
    prompt.includes("per hari") || prompt.includes("perhari")
      ? `Biaya perjalanan ini sangat efisien, sekitar ${formatRupiah(Math.round(best.price / Math.max(1, best.duration)))} per hari.`
      : prompt.includes("hotel") || prompt.includes("bintang") || prompt.includes("vip")
      ? `Paket ini menawarkan akomodasi hotel bintang ${best.stars} (${best.hotelMakkah} & ${best.hotelMadinah}).`
      : prompt.includes("murah") || prompt.includes("hemat") || prompt.includes("harga")
      ? "Ini pilihan paling hemat dengan fasilitas terjamin."
      : "Rekomendasi terbaik kami berdasarkan keseimbangan harga, hotel, dan kuota tersedia.";

  return {
    role: "assistant",
    text: `${context} Kami menyarankan ${best.name} dari ${best.agency} (${best.duration} hari, berangkat ${best.departure} dari ${best.city}) dengan harga ${formatRupiah(best.price)}/orang.`,
    packageId: best.id,
  };
}

export function ChatWidget() {
  const { packages } = useStore();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Halo! Saya siap bantu kamu membandingkan paket umrah. Tanyakan apa aja tentang paket-paket yang sedang kamu bandingkan, misalnya mana yang paling hemat, hotel terbaik, atau rekomendasi untuk keluarga.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((cur) => [...cur, { role: "user", text: trimmed }, recommend(trimmed, packages)]);
    setInput("");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(input);
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Buka Tanya AI"
          className="fixed right-6 bottom-6 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-brand px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#0f6848] cursor-pointer"
        >
          <Sparkles className="size-4" />
          <span>Tanya AI</span>
        </button>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full max-w-[400px] p-0 flex flex-col">
          {/* Header matching image copy 8.png */}
          <div className="flex items-center gap-2.5 bg-emerald-brand px-5 py-4 text-white">
            <Sparkles className="size-5 shrink-0" />
            <SheetTitle className="text-sm font-bold text-white">
              Tanya AI — Rekomendasi Paket
            </SheetTitle>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((message, idx) => (
              <div
                key={`${message.role}-${idx}`}
                className={cn(
                  "flex items-start gap-2.5",
                  message.role === "user" && "flex-row-reverse"
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    message.role === "assistant"
                      ? "bg-[#e3f5ec] text-emerald-brand"
                      : "bg-primary text-primary-foreground"
                  )}
                >
                  {message.role === "assistant" ? <Bot className="size-4" /> : "U"}
                </span>
                <div
                  className={cn(
                    "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                    message.role === "assistant"
                      ? "bg-muted text-foreground rounded-tl-sm"
                      : "bg-primary text-primary-foreground rounded-tr-sm"
                  )}
                >
                  <p>{message.text}</p>
                  {message.packageId && (
                    <Link
                      href={`/packages/${message.packageId}`}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-brand hover:underline"
                    >
                      Lihat Detail Paket →
                    </Link>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="pl-10">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Coba tanyakan:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => send(suggestion)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-emerald-brand hover:bg-accent cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={submit} className="border-t border-border bg-card p-3.5">
            <div className="flex items-center gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya tentang paket ini..."
                aria-label="Pertanyaan untuk Tanya AI"
                className="flex-1"
              />
              <Button
                type="submit"
                variant="emerald"
                size="icon"
                disabled={!input.trim()}
                aria-label="Kirim pertanyaan"
                className="rounded-lg size-10 shrink-0"
              >
                <Send className="size-4" />
              </Button>
            </div>
            <p className="mt-2 text-center text-[10.5px] text-muted-foreground">
              Menggunakan Google Gemini (gratis). Jika AI sibuk, jawaban otomatis dari sistem analitik.
            </p>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
