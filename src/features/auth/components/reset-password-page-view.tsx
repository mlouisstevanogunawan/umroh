"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail } from "lucide-react";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase) {
      setMessage("Pemulihan kata sandi memerlukan konfigurasi Supabase.");
      setError(true);
      return;
    }
    setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (resetError) {
        setMessage(resetError.message);
        setError(true);
      } else {
        setMessage("Tautan pemulihan telah dikirim. Silakan periksa email Anda.");
        setError(false);
      }
    } catch (reason) {
      console.error("Permintaan pemulihan kata sandi gagal.", reason);
      setMessage(reason instanceof Error ? reason.message : "Tidak dapat mengirim tautan.");
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Temukan Paket Umrah"
      accent="Sempurna"
      description="Kami akan mengirim tautan untuk mengatur ulang kata sandi ke alamat email Anda."
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Lupa Kata Sandi?
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Masukkan email akun Anda untuk menerima tautan pemulihan.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="pl-9 bg-background"
              required
            />
          </div>
        </div>

        {message && (
          <Alert variant={error ? "danger" : "success"} className="text-xs py-2.5">
            {message}
          </Alert>
        )}

        <Button type="submit" className="w-full h-11" disabled={busy}>
          {busy ? "Mengirim..." : "Kirim Tautan Pemulihan"}
        </Button>

        <p className="pt-2 text-center text-xs text-muted-foreground">
          <Link href="/login" className="font-bold text-foreground hover:underline">
            ← Kembali ke halaman masuk
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
