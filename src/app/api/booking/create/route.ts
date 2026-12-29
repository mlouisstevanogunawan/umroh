import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import type { Json } from "@/lib/database.types";

type CreateBookingBody = {
  packageId?: string;
  packageDepartureId?: string | null;
  pilgrimCount?: number;
  travelers?: { name?: string; phone?: string; gender?: string; relation?: string }[];
  paymentMethod?: "cash" | "transfer" | string;
  paymentType?: "dp" | "full" | string;
  dpPercentage?: number | null;
  bankId?: string | null;
  voucherCode?: string | null;
};

type ResolvedPackage = {
  id: string;
  name: string;
  price: number;
};

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

function generateBookingCode() {
  const now = new Date();
  const yy = now.getFullYear().toString().slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `MP-${yy}${mm}${dd}${rand}`;
}

export async function POST(request: NextRequest) {
  let body: CreateBookingBody;
  try {
    body = (await request.json()) as CreateBookingBody;
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid." }, { status: 400 });
  }

  const paymentMethodRaw = String(body.paymentMethod ?? "transfer").toLowerCase();
  const paymentMethod: "cash" | "transfer" = paymentMethodRaw === "cash" ? "cash" : "transfer";
  const paymentType: "dp" | "full" =
    String(body.paymentType ?? "full").toLowerCase() === "dp" ? "dp" : "full";
  const bankId = typeof body.bankId === "string" ? body.bankId.trim() : "";

  // Validation rule from smoke test: transfer MUST include destination bankId
  if (paymentMethod === "transfer" && !bankId) {
    return NextResponse.json(
      { error: "Pilih rekening bank tujuan transfer" },
      { status: 400 }
    );
  }

  const packageId = typeof body.packageId === "string" ? body.packageId.trim() : "";
  if (!packageId) {
    return NextResponse.json({ error: "packageId wajib diisi." }, { status: 400 });
  }

  let supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  try {
    supabase = await createSupabaseServerClient();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Supabase belum dikonfigurasi." },
      { status: 500 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk membuat pesanan." },
      { status: 401 }
    );
  }

  // Resolve package from public.packages, falling back to app_settings.packages / travel_records
  let resolvedPackage: ResolvedPackage | null = null;

  const { data: pkgRow } = await supabase
    .from("packages")
    .select("id, name, price")
    .eq("id", packageId)
    .maybeSingle();

  if (pkgRow) {
    resolvedPackage = {
      id: pkgRow.id,
      name: pkgRow.name,
      price: Number(pkgRow.price),
    };
  } else {
    const { data: settingsRow } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "packages")
      .maybeSingle();

    if (Array.isArray(settingsRow?.value)) {
      const match = (settingsRow.value as Record<string, unknown>[]).find(
        (item) => String(item.id) === packageId
      );
      if (match) {
        resolvedPackage = {
          id: String(match.id),
          name: String(match.name),
          price: Number(match.price),
        };
      }
    }
  }

  if (!resolvedPackage) {
    return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });
  }

  const travelersInput = Array.isArray(body.travelers) ? body.travelers : [];
  const pilgrimCount = Math.max(
    1,
    Math.min(20, Math.floor(Number(body.pilgrimCount ?? (travelersInput.length || 1))))
  );

  // Default dpPercentage is 10% when paymentType === "dp" and omitted
  const dpPercentage =
    paymentType === "dp"
      ? body.dpPercentage !== undefined && body.dpPercentage !== null && Number(body.dpPercentage) > 0
        ? Math.min(100, Math.max(1, Number(body.dpPercentage)))
        : 10
      : 100;

  const grossTotal = resolvedPackage.price * pilgrimCount;

  // Optional voucher validation (PRD: discount only via valid voucher code)
  let voucherDiscount = 0;
  let appliedVoucherCode: string | null = null;
  if (typeof body.voucherCode === "string" && body.voucherCode.trim()) {
    const code = body.voucherCode.trim().toUpperCase();
    const { data: promoRow } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "promotions")
      .maybeSingle();

    if (Array.isArray(promoRow?.value)) {
      const promo = (promoRow.value as Record<string, unknown>[]).find(
        (item) => String(item.code ?? "").toUpperCase() === code && item.active !== false
      );
      if (promo) {
        const minBooking = Number(promo.minBooking ?? promo.min_booking ?? 0);
        const type = promo.discountType === "percent" || promo.discount_type === "percent" ? "percent" : "fixed";
        const val = Number(promo.discountValue ?? promo.discount_value ?? 0);
        if (grossTotal >= minBooking && val > 0) {
          voucherDiscount = Math.min(
            grossTotal,
            type === "percent" ? Math.round((grossTotal * val) / 100) : val
          );
          appliedVoucherCode = code;
        }
      }
    }
  }

  const total = Math.max(0, grossTotal - voucherDiscount);
  const dpAmount = paymentType === "dp" ? Math.round((total * dpPercentage) / 100) : total;
  const scheduledRemaining = Math.max(0, total - dpAmount);

  const methodLabel =
    paymentMethod === "cash"
      ? `Tunai / Bayar di Kantor (${paymentType === "dp" ? `DP ${dpPercentage}%` : "Bayar Penuh"})${
          appliedVoucherCode ? ` · Voucher ${appliedVoucherCode}` : ""
        }`
      : `Transfer Bank - ${bankId} (${paymentType === "dp" ? `DP ${dpPercentage}%` : "Bayar Penuh"})${
          appliedVoucherCode ? ` · Voucher ${appliedVoucherCode}` : ""
        }`;

  // Idempotency / duplicate guard (works even when packageDepartureId is null)
  const cutoffIso = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
  const { data: existingList } = await supabase
    .from("bookings")
    .select("id, total_amount, payment_method, status, created_at")
    .eq("user_id", user.id)
    .eq("package_id", resolvedPackage.id)
    .eq("status", "Menunggu")
    .gte("created_at", cutoffIso)
    .order("created_at", { ascending: false })
    .limit(5);

  const duplicate = (existingList ?? []).find(
    (row) => Number(row.total_amount) === total && row.payment_method === methodLabel
  );

  if (duplicate) {
    return NextResponse.json({
      is_duplicate: true,
      booking_id: duplicate.id,
      package_id: resolvedPackage.id,
      package_departure_id: body.packageDepartureId ?? null,
      total,
      dp_amount: dpAmount,
      remaining: scheduledRemaining,
      payment_type: paymentType,
      dp_percentage: dpPercentage,
      payment: {
        channel: paymentMethod,
        status: "pending",
        bank_id: paymentMethod === "transfer" ? bankId : null,
      },
    });
  }

  const bookingId = generateBookingCode();
  const sanitizedTravelers: Json =
    travelersInput.length > 0
      ? travelersInput.slice(0, pilgrimCount).map((t) => ({
          name: String(t.name ?? user.user_metadata?.full_name ?? user.email ?? "Jemaah"),
          phone: String(t.phone ?? "-"),
          gender: String(t.gender ?? "Laki-laki"),
          relation: String(t.relation ?? "Diri Sendiri"),
        }))
      : [
          {
            name: String(user.user_metadata?.full_name ?? user.email ?? "Jemaah"),
            phone: "-",
            gender: "Laki-laki",
            relation: "Diri Sendiri",
          },
        ];

  const { error: insertError } = await supabase.from("bookings").insert({
    id: bookingId,
    user_id: user.id,
    package_id: resolvedPackage.id,
    package_name: resolvedPackage.name,
    total_amount: total,
    status: "Menunggu",
    payment_method: methodLabel,
    travelers: sanitizedTravelers,
  });

  if (insertError) {
    return NextResponse.json(
      { error: `Gagal menyimpan pesanan: ${insertError.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      is_duplicate: false,
      booking_id: bookingId,
      package_id: resolvedPackage.id,
      package_departure_id: body.packageDepartureId ?? null,
      total,
      dp_amount: dpAmount,
      remaining: scheduledRemaining,
      payment_type: paymentType,
      dp_percentage: dpPercentage,
      payment: {
        channel: paymentMethod,
        status: "pending",
        bank_id: paymentMethod === "transfer" ? bankId : null,
      },
    },
    { status: 201 }
  );
}
