import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Helper untuk mengecek IP lokal / private
function isLocalOrPrivateIp(ip: string): boolean {
  if (!ip) return true;
  return (
    ip === "::1" ||
    ip === "127.0.0.1" ||
    ip === "localhost" ||
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    ip.startsWith("172.16.") ||
    ip.startsWith("fe80:")
  );
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    
    // Verifikasi sesi pengguna
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. Parsing User-Agent untuk mendapatkan detail OS, Browser, dan Device
    const ua = req.headers.get("user-agent") || "";
    let os = "Windows";
    let device = "Desktop";
    let browser = "Chrome";

    // Deteksi OS
    if (/Windows/i.test(ua)) os = "Windows";
    else if (/Macintosh|Mac OS X/i.test(ua)) os = "MacOS";
    else if (/Linux/i.test(ua) && !/Android/i.test(ua)) os = "Linux";
    else if (/Android/i.test(ua)) {
      os = "Android";
      device = "Mobile";
    } else if (/iPhone|iPad|iPod/i.test(ua)) {
      os = "iOS";
      device = "Mobile";
    }

    // Deteksi Browser
    if (/Firefox/i.test(ua)) browser = "Firefox";
    else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
    else if (/Edg/i.test(ua)) browser = "Edge";
    else if (/Chrome/i.test(ua)) browser = "Chrome";

    // 2. Mendapatkan IP Address asli Client
    let ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || 
             req.headers.get("x-real-ip")?.trim() || 
             "127.0.0.1";

    let displayIp = ip;
    let location = "Lokasi tidak diketahui";

    if (isLocalOrPrivateIp(ip)) {
      displayIp = ip;
      location = "Local Network / Dev";
    } else {
      // Gunakan HTTPS GeoIP (timeout 1.5 detik)
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);
        
        const geoResponse = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (geoResponse.ok) {
          const geoData = await geoResponse.json();
          if (geoData.success) {
            const city = geoData.city || "";
            const region = geoData.region || "";
            const country = geoData.country === "Indonesia" ? "" : `, ${geoData.country}`;
            location = [city, region].filter(Boolean).join(", ") + country;
          }
        }
      } catch (err) {
        console.warn("[GeoIP Lookup Warning] Gagal mendeteksi lokasi:", err);
      }
    }

    // 3. Masukkan log ke database Supabase
    const { data: logEntry, error: insertError } = await supabase
      .from("login_logs")
      .insert([
        {
          user_id: user.id,
          ip_address: displayIp,
          device: device,
          os: os,
          browser: browser,
          location: location,
          status: "active"
        }
      ])
      .select()
      .single();

    if (insertError) {
      console.error("[Insert Log Error]", insertError);
      return NextResponse.json({ error: "Failed to insert log entry" }, { status: 500 });
    }

    return NextResponse.json({ success: true, log: logEntry });
  } catch (error) {
    console.error("[Log Activity API Error]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    
    // Verifikasi sesi pengguna
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Ambil daftar sesi login milik pengguna ini, urutkan dari yang terbaru
    const { data: logs, error: fetchError } = await supabase
      .from("login_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (fetchError) {
      if (fetchError.code === "PGRST205" || fetchError.message.includes("does not exist")) {
        console.warn("[login_logs table not found] Jalankan migrasi 013_login_logs.sql");
        return NextResponse.json({
          success: true,
          tableMissing: true,
          logs: [],
        });
      }
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, logs });
  } catch (error) {
    console.error("[Get Login Logs API Error]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const supabase = await createClient();
    
    // Verifikasi sesi pengguna
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action } = await req.json();

    if (action === "logout_others") {
      // Ambil id sesi aktif saat ini
      // Sesi aktif saat ini tidak boleh diubah statusnya, hanya sesi lainnya
      // Kita ubah semua sesi bertipe 'active' selain yang terbaru (atau biarkan client menunjuk, atau kita expired-kan semua kecuali sesi terakhir)
      
      // Mengubah status sesi lama dari 'active' menjadi 'expired'
      // Untuk kemudahan, kita expired-kan semua data login_logs milik user ini kecuali log terbaru
      const { data: newestLog } = await supabase
        .from("login_logs")
        .select("id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      let query = supabase
        .from("login_logs")
        .update({ status: "expired" })
        .eq("user_id", user.id)
        .eq("status", "active");

      if (newestLog) {
        query = query.neq("id", newestLog.id);
      }

      const { error: updateError } = await query;
      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("[Update Logs API Error]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
