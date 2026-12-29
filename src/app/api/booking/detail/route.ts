import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

type DetailBody = {
  bookingId?: string;
};

function inferPaymentChannel(paymentMethod: string): "cash" | "transfer" {
  const lower = paymentMethod.toLowerCase();
  if (lower.includes("tunai") || lower.includes("cash") || lower.includes("kantor")) {
    return "cash";
  }
  return "transfer";
}

function inferPaymentStatus(bookingStatus: string): "pending" | "paid" | "cancelled" {
  const lower = bookingStatus.toLowerCase();
  if (lower.includes("batal") || lower.includes("cancel")) return "cancelled";
  if (lower.includes("lunas") || lower.includes("selesai") || lower.includes("konfirmasi")) {
    return "paid";
  }
  return "pending";
}

export async function POST(request: NextRequest) {
  let body: DetailBody;
  try {
    body = (await request.json()) as DetailBody;
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid." }, { status: 400 });
  }

  const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
  if (!bookingId) {
    return NextResponse.json({ error: "bookingId wajib diisi." }, { status: 400 });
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
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const { data: booking, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .or(`user_id.eq.${user.id},user_id.is.null`)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!booking) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      id: booking.id,
      user_id: booking.user_id,
      package_id: booking.package_id,
      package_name: booking.package_name,
      total_amount: Number(booking.total_amount),
      status: booking.status,
      payment_method: booking.payment_method,
      travelers: booking.travelers,
      created_at: booking.created_at,
      active_payment: {
        payment_channel: inferPaymentChannel(booking.payment_method),
        status: inferPaymentStatus(booking.status),
      },
    },
  });
}
