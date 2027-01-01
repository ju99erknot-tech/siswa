import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPortalSession } from "@/lib/portal-auth";

const getSupabaseAdmin = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

export async function GET() {
  try {
    const session = await getPortalSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: siswa, error } = await supabaseAdmin
      .from("siswa")
      .select("*")
      .eq("id", session.siswaId)
      .eq("nisn", session.nisn)
      .single();

    if (error || !siswa) {
      return NextResponse.json(
        { error: "Data siswa tidak ditemukan." },
        { status: 404 },
      );
    }

    return NextResponse.json({ siswa });
  } catch (err) {
    console.error("[Portal Me API Error]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 },
    );
  }
}
