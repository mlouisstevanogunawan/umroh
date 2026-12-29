"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError(false);
    if (password.length < 8) {
      setMessage("Kata sandi harus terdiri dari minimal 8 karakter.");
      setError(true);
      return;
    }
    if (password !== confirmation) {
      setMessage("Konfirmasi kata sandi tidak sama.");
      setError(true);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setMessage("Pendaftaran memerlukan konfigurasi Supabase pada file .env.local.");
      setError(true);
      return;
    }
    setBusy(true);
    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      });
      if (signUpError) {
        setMessage(signUpError.message);
        setError(true);
      } else {
        setMessage("Pendaftaran berhasil. Periksa email Anda untuk verifikasi akun.");
      }
    } catch (reason) {
      console.error("Permintaan pendaftaran gagal.", reason);
      setMessage(reason instanceof Error ? reason.message : "Pendaftaran gagal.");
      setError(true);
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
            Buat Akun Baru
          </h1>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-name">Nama Lengkap</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan nama lengkap"
              autoComplete="name"
              className="pl-9 bg-background"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              className="pl-9 bg-background"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Kata Sandi</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              autoComplete="new-password"
              className="pr-10 pl-9 bg-background"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-confirm">Konfirmasi Kata Sandi</Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="reg-confirm"
              type={showConfirm ? "text" : "password"}
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="Masukkan kata sandi"
              autoComplete="new-password"
              className="pr-10 pl-9 bg-background"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {message && (
          <Alert variant={error ? "danger" : "success"} className="text-xs py-2.5">
            {message}
          </Alert>
        )}

        <Button type="submit" className="w-full h-11" disabled={busy}>
          {busy ? "Mendaftarkan..." : "Daftar"}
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
            Email wajib diisi.{" "}
            <Link href="/#syarat" className="font-bold text-foreground hover:underline">
              Syarat &amp; Ketentuan
            </Link>{" "}
            dan{" "}
            <Link href="/#privasi" className="font-bold text-foreground hover:underline">
              Kebijakan Privasi
            </Link>
          </p>
          <p className="pt-2">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-bold text-foreground hover:underline">
              Masuk di sini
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
