import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const getSupabaseAdmin = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const nisn = (searchParams.get("nisn") || "").replace(/\D/g, "").trim();

    if (!nisn) {
      return NextResponse.json({ error: "NISN wajib diisi" }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: siswa, error } = await supabaseAdmin
      .from("siswa")
      .select("nama, nisn, jk, kelas, tempat_lahir, tanggal_lahir, foto_url")
      .eq("nisn", nisn)
      .single();

    if (error || !siswa) {
      return NextResponse.json(
        { error: "Data siswa tidak ditemukan" },
        { status: 404 },
      );
    }

    return NextResponse.json({ siswa });
  } catch (err) {
    console.error("[Verify API Error]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 },
    );
  }
}
