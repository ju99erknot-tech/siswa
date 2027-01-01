"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAppStore } from "@/store/app.store";
import { SCHOOL } from "@/lib/school.config";

interface WarningItem {
  siswaId: string;
  nama: string;
  kelas: string;
  noWa?: string;
  alpha: number;
  sakit: number;
  total: number;
}

export function AttendanceEarlyWarning() {
  const { dataSiswa, pengaturan } = useAppStore();
  const [items, setItems] = useState<WarningItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const supabase = createClient();
        const since = new Date();
        since.setDate(since.getDate() - 14);
        const sinceStr = since.toISOString().split("T")[0];

        const { data, error } = await supabase
          .from("absensi")
          .select("siswa_id, status")
          .gte("tanggal", sinceStr)
          .in("status", ["A", "S"]);

        if (error || !data || !active) {
          setLoading(false);
          return;
        }

        const counts = new Map<string, { alpha: number; sakit: number }>();
        for (const row of data) {
          if (!row.siswa_id) continue;
          const cur = counts.get(row.siswa_id) || { alpha: 0, sakit: 0 };
          if (row.status === "A") cur.alpha += 1;
          if (row.status === "S") cur.sakit += 1;
          counts.set(row.siswa_id, cur);
        }

        const siswaMap = new Map(dataSiswa.map((s) => [s.id, s]));
        const warnings: WarningItem[] = [];
        counts.forEach((c, siswaId) => {
          const total = c.alpha + c.sakit;
          if (c.alpha >= 2 || total >= 3) {
            const s = siswaMap.get(siswaId);
            if (!s) return;
            warnings.push({
              siswaId,
              nama: s.nama,
              kelas: s.kelas || "-",
              noWa: s.no_wa,
              alpha: c.alpha,
              sakit: c.sakit,
              total,
            });
          }
        });

        warnings.sort((a, b) => b.alpha - a.alpha || b.total - a.total);
        if (active) setItems(warnings.slice(0, 6));
      } catch {
        // Silently skip if absensi table is unavailable
      } finally {
        if (active) setLoading(false);
      }
    };

    if (dataSiswa.length > 0) load();
    else setLoading(false);

    return () => {
      active = false;
    };
  }, [dataSiswa]);

  const buildWaLink = (item: WarningItem) => {
    if (!item.noWa) return null;
    let phone = item.noWa.replace(/[^0-9]/g, "");
    if (phone.startsWith("0")) phone = "62" + phone.slice(1);
    else if (phone && !phone.startsWith("62")) phone = "62" + phone;
    const school = pengaturan?.nama_sekolah || SCHOOL.nama;
    const msg = `Yth. Bapak/Ibu Wali dari ${item.nama} (Kelas ${item.kelas}),\n\nBerdasarkan catatan absensi 14 hari terakhir, ananda tercatat ${item.alpha}x Alpha dan ${item.sakit}x Sakit. Mohon konfirmasi kondisi ananda.\n\nTerima kasih,\n${school}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="rounded-2xl p-5 sm:p-6 border border-white/[0.07] bg-white/[0.02]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <AlertTriangle size={17} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white/95">
              Early Warning Kehadiran (14 Hari)
            </h2>
            <p className="text-[11px] text-white/40">
              Siswa dengan Alpha ≥ 2 hari atau total tidak hadir ≥ 3 hari
            </p>
          </div>
        </div>
        <Link
          href="/rekap-absensi"
          className="text-xs font-semibold text-amber-400 hover:text-amber-300"
        >
          Rekap Lengkap
        </Link>
      </div>

      {loading ? (
        <div className="py-6 text-center text-xs text-white/35">
          Menganalisis absensi 14 hari terakhir...
        </div>
      ) : items.length === 0 ? (
        <div className="py-6 flex flex-col items-center gap-2 text-center">
          <CheckCircle2 size={22} className="text-emerald-400/80" />
          <p className="text-xs text-white/50">
            Kehadiran aman — tidak ada siswa yang perlu tindak lanjut khusus.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const waUrl = buildWaLink(item);
            return (
              <div
                key={item.siswaId}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]"
              >
                <div className="min-w-0">
                  <Link
                    href={`/siswa/${item.siswaId}`}
                    className="text-xs font-bold text-white/90 hover:text-white truncate block"
                  >
                    {item.nama}
                  </Link>
                  <div className="text-[11px] text-white/45 mt-0.5">
                    Kelas {item.kelas} ·{" "}
                    <span className="text-rose-400 font-semibold">
                      {item.alpha}A
                    </span>{" "}
                    ·{" "}
                    <span className="text-amber-400 font-semibold">
                      {item.sakit}S
                    </span>
                  </div>
                </div>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-[11px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/25 transition-colors"
                    title="Kirim Pengingat WA"
                  >
                    <MessageCircle size={13} /> WA
                  </a>
                ) : (
                  <span className="text-[10px] text-white/30 shrink-0">
                    No WA -
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
