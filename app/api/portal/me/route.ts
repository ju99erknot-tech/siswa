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

    const today = new Date().toISOString().split("T")[0];

    // Safe parameterized queries (no PostgREST .or() string injection)
    const [
      prestasiByNisn,
      mMasukRes,
      mKeluarRes,
      absensiRes,
      todayAbsensiRes,
      settingsRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("prestasi")
        .select("*")
        .eq("nisn", siswa.nisn)
        .order("created_at", { ascending: false })
        .limit(10),
      supabaseAdmin
        .from("mutasi_masuk")
        .select("*")
        .eq("nisn", siswa.nisn)
        .maybeSingle(),
      supabaseAdmin
        .from("mutasi_keluar")
        .select("*")
        .eq("nisn", siswa.nisn)
        .maybeSingle(),
      supabaseAdmin
        .from("absensi")
        .select("status,tanggal")
        .eq("siswa_id", siswa.id)
        .order("tanggal", { ascending: false })
        .limit(120),
      supabaseAdmin
        .from("absensi")
        .select("status")
        .eq("siswa_id", siswa.id)
        .eq("tanggal", today)
        .maybeSingle(),
      supabaseAdmin
        .from("pengaturan")
        .select(
          "nama_sekolah, npsn, alamat_sekolah, tahun_ajaran, logo_url, kop_surat_url, nama_kepsek, nip_kepsek, portal_kelulusan_aktif, tanggal_pengumuman, pesan_kelulusan",
        )
        .limit(1)
        .maybeSingle(),
    ]);

    return NextResponse.json({
      siswa,
      prestasi: prestasiByNisn.data || [],
      mutasi: mMasukRes.data || mKeluarRes.data || null,
      absensi: absensiRes.data || [],
      todayStatus: todayAbsensiRes.data?.status || null,
      pengaturan: settingsRes.data || null,
    });
  } catch (err) {
    console.error("[Portal Me API Error]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 },
    );
  }
}
