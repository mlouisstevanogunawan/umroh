"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setIsError(false);
    const supabase = getSupabase();
    if (!supabase) {
      setMessage("Login memerlukan konfigurasi Supabase pada file .env.local.");
      setIsError(true);
      setBusy(false);
      return;
    }
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(error.message);
        setIsError(true);
      } else {
        window.location.assign("/dashboard");
      }
    } catch (reason) {
      console.error("Permintaan masuk gagal.", reason);
      setMessage(reason instanceof Error ? reason.message : "Tidak dapat masuk.");
      setIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Temukan Paket Umrah"
      accent="Sempurna"
      description="Bergabung dengan jamaah yang telah mempercayakan perjalanan ibadah mereka bersama UmrahQu."
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Masuk ke Akun Anda
          </h1>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="pl-9 bg-background"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password">Kata Sandi</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="pr-10 pl-9 bg-background"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <Link
            href="/reset-password"
            className="text-xs font-semibold text-foreground hover:underline"
          >
            Lupa Kata Sandi?
          </Link>
        </div>

        {message && (
          <Alert variant={isError ? "danger" : "success"} className="text-xs py-2.5">
            {message}
          </Alert>
        )}

        <Button type="submit" className="w-full h-11" disabled={busy}>
          {busy ? "Memproses..." : "Masuk"}
        </Button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-card px-3 text-muted-foreground">atau</span>
          </div>
        </div>

        <div className="space-y-1.5 text-center text-xs text-muted-foreground">
          <p>
            Belum punya akun?{" "}
            <Link href="/register" className="font-bold text-foreground hover:underline">
              Daftar di sini
            </Link>
          </p>
          <p>
            Punya travel?{" "}
            <Link href="/travel/register" className="font-bold text-emerald-brand hover:underline">
              Daftar sebagai Travel
            </Link>
          </p>
        </div>
      </form>
    </AuthShell>
  );
}
