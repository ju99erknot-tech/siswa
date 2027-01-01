import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  PORTAL_COOKIE_NAME,
  PORTAL_COOKIE_OPTIONS,
  createPortalSessionToken,
} from "@/lib/portal-auth";

const getSupabaseAdmin = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const nisn = String(body?.nisn ?? "").trim();
    const tanggal_lahir = String(body?.tanggal_lahir ?? "").trim();

    if (!nisn || !tanggal_lahir) {
      return NextResponse.json(
        { error: "NISN dan Tanggal Lahir wajib diisi." },
        { status: 400 },
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: siswa, error } = await supabaseAdmin
      .from("siswa")
      .select("id, nama, nisn, kelas, tanggal_lahir")
      .eq("nisn", nisn)
      .eq("tanggal_lahir", tanggal_lahir)
      .single();

    if (error || !siswa) {
      return NextResponse.json(
        { error: "NISN atau Tanggal Lahir tidak ditemukan." },
        { status: 401 },
      );
    }

    const token = createPortalSessionToken(siswa.id, siswa.nisn);
    const res = NextResponse.json({
      success: true,
      siswa: {
        id: siswa.id,
        nama: siswa.nama,
        nisn: siswa.nisn,
        kelas: siswa.kelas,
      },
    });
    res.cookies.set(PORTAL_COOKIE_NAME, token, PORTAL_COOKIE_OPTIONS);
    return res;
  } catch (err) {
    console.error("[Portal Login API Error]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login portal." },
      { status: 500 },
    );
  }
}
