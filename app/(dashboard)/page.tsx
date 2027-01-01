"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Cake,
  Calendar,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  MessageSquare,
  Printer,
  Search,
  ShieldAlert,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { useAppStore } from "@/store/app.store";
import { SCHOOL } from "@/lib/school.config";
import { getGreeting, getKelasColor } from "@/lib/utils";
import { AnimatedCounter } from "@/components/shared/AnimatedCounter";
import { AttendanceEarlyWarning } from "@/components/shared/AttendanceEarlyWarning";

interface StatCardProps {
  label: string;
  value: number;
  sublabel?: string;
  icon: typeof Users;
  accent: string;
  href?: string;
  delay?: number;
}

function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent,
  href,
  delay = 0,
}: StatCardProps) {
  const card = (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="group relative overflow-hidden rounded-2xl p-5 border border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.045] hover:border-white/[0.14] transition-all h-full"
    >
      <div
        className="absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-20 group-hover:opacity-35 transition-opacity pointer-events-none"
        style={{ background: accent }}
      />
      <div className="flex items-start justify-between relative z-10">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/10"
          style={{ background: `${accent}1a`, color: accent }}
        >
          <Icon size={18} />
        </div>
        {href && (
          <ArrowRight
            size={15}
            className="text-white/25 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all"
          />
        )}
      </div>
      <div className="mt-4 relative z-10">
        <div className="text-3xl font-black text-white tracking-tight leading-none">
          <AnimatedCounter value={value} duration={900} />
        </div>
        <div className="text-xs font-semibold text-white/60 mt-1.5">{label}</div>
        {sublabel && (
          <div className="text-[11px] text-white/35 mt-0.5">{sublabel}</div>
        )}
      </div>
    </motion.div>
  );

  return href ? <Link href={href}>{card}</Link> : card;
}

export default function CommandCenterDashboard() {
  const {
    user,
    pengaturan,
    dataSiswa,
    dataGuru,
    dataKelas,
    dataPrestasi,
    dataIzin,
    toggleSearch,
    setWaBlastOpen,
  } = useAppStore();

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = useMemo(() => {
    const laki = dataSiswa.filter((s) => s.jk === "L").length;
    const peremp = dataSiswa.filter((s) => s.jk === "P").length;
    const currentMonth = new Date().getMonth() + 1;
    const currentDay = new Date().getDate();

    const bdaysMonth = dataSiswa.filter((s) => {
      if (!s.tanggal_lahir) return false;
      return new Date(s.tanggal_lahir).getMonth() + 1 === currentMonth;
    });

    const bdaysToday = bdaysMonth.filter((s) => {
      if (!s.tanggal_lahir) return false;
      return new Date(s.tanggal_lahir).getDate() === currentDay;
    });

    const incompleteCount = dataSiswa.filter(
      (s) => !s.nik || !s.no_kk || !s.foto_url,
    ).length;

    const pendingIzin = dataIzin.filter((i) =>
      String(i.status || "").toLowerCase().includes("menunggu"),
    ).length;

    // Distribusi per kelas
    const byKelas = new Map<string, number>();
    for (const s of dataSiswa) {
      const k = s.kelas?.trim() || "Belum Diatur";
      byKelas.set(k, (byKelas.get(k) || 0) + 1);
    }
    const kelasDistribution = Array.from(byKelas.entries())
      .sort((a, b) => a[0].localeCompare(b[0], "id"))
      .map(([kelas, count]) => ({
        kelas,
        count,
        color: getKelasColor(kelas),
      }));
    const maxKelasCount = Math.max(1, ...kelasDistribution.map((k) => k.count));

    return {
      total: dataSiswa.length,
      laki,
      peremp,
      guru: dataGuru.length,
      kelas: dataKelas.length,
      prestasi: dataPrestasi.length,
      incompleteCount,
      pendingIzin,
      bdaysMonth,
      bdaysToday,
      kelasDistribution,
      maxKelasCount,
    };
  }, [dataSiswa, dataGuru, dataKelas, dataPrestasi, dataIzin]);

  const schoolName = pengaturan?.nama_sekolah || SCHOOL.nama;

  const quickActions = [
    {
      label: "Tambah Siswa",
      desc: "Input data baru",
      href: "/siswa/tambah",
      icon: UserPlus,
      color: "#8b5cf6",
    },
    {
      label: "Absensi Harian",
      desc: "Catat kehadiran",
      href: "/absensi",
      icon: ClipboardCheck,
      color: "#10b981",
    },
    {
      label: "Laporan & Analitik",
      desc: "Grafik & ekspor XLSX",
      href: "/laporan",
      icon: BarChart3,
      color: "#22d3ee",
    },
    {
      label: "Radar Anomali",
      desc: "Cek data kosong/ganda",
      href: "/utility/radar",
      icon: ShieldAlert,
      color: "#f59e0b",
    },
    {
      label: "Kelulusan & SKL",
      desc: "Atur status kelas 6",
      href: "/kelulusan",
      icon: GraduationCap,
      color: "#a78bfa",
    },
    {
      label: "Print Center",
      desc: "Cetak dokumen resmi",
      href: "/cetak",
      icon: Printer,
      color: "#60a5fa",
    },
    {
      label: "Kalender Akademik",
      desc: "Agenda & kegiatan",
      href: "/kalender",
      icon: Calendar,
      color: "#f472b6",
    },
    {
      label: "WhatsApp Blast",
      desc: "Kirim info ke wali",
      action: () => setWaBlastOpen(true),
      icon: MessageSquare,
      color: "#34d399",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl p-6 sm:p-7 border border-white/[0.08] bg-gradient-to-br from-violet-600/15 via-[#0d1221] to-cyan-500/10"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-violet-500/15 border border-violet-500/25 text-violet-300 mb-3">
              <Sparkles size={12} /> {schoolName}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {getGreeting(user?.name)}
            </h1>
            <p className="text-sm text-white/55 mt-1.5 max-w-xl">
              Ringkasan operasional kesiswaan, data yang perlu ditindak lanjuti,
              dan akses cepat ke modul utama.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleSearch}
              className="flex items-center gap-2.5 h-11 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-sm text-white/65 hover:text-white transition-all"
            >
              <Search size={15} />
              <span>Cari Cepat</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] rounded bg-white/10 text-white/60 font-mono">
                Ctrl+K
              </kbd>
            </button>

            <div className="flex items-center gap-2.5 h-11 px-4 rounded-xl bg-black/30 border border-white/[0.08]">
              <Clock size={15} className="text-cyan-400" />
              <div className="leading-tight">
                <div className="font-mono text-sm font-bold text-white/90">
                  {now ? format(now, "HH:mm:ss") : "--:--:--"}
                </div>
                <div className="text-[10px] text-white/40">
                  {now
                    ? format(now, "EEEE, d MMM yyyy", { locale: idLocale })
                    : "Memuat..."}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Siswa"
          value={stats.total}
          sublabel={`${stats.laki} L · ${stats.peremp} P`}
          icon={Users}
          accent="#22d3ee"
          href="/siswa"
          delay={0.05}
        />
        <StatCard
          label="GTK Aktif"
          value={stats.guru}
          sublabel="Pendidik & Tendik"
          icon={Activity}
          accent="#f59e0b"
          href="/gtk/pendidik"
          delay={0.1}
        />
        <StatCard
          label="Rombongan Belajar"
          value={stats.kelas}
          sublabel={`TA ${pengaturan?.tahun_ajaran || SCHOOL.tahunAjaran}`}
          icon={GraduationCap}
          accent="#10b981"
          href="/master-kelas"
          delay={0.15}
        />
        <StatCard
          label="Prestasi"
          value={stats.prestasi}
          sublabel="Tercatat"
          icon={Trophy}
          accent="#8b5cf6"
          href="/prestasi"
          delay={0.2}
        />
        <StatCard
          label="Data Belum Lengkap"
          value={stats.incompleteCount}
          sublabel="NIK / KK / Foto kosong"
          icon={ShieldAlert}
          accent="#f43f5e"
          href="/utility/radar"
          delay={0.25}
        />
        <StatCard
          label="Izin Menunggu"
          value={stats.pendingIzin}
          sublabel="Perlu verifikasi"
          icon={FileText}
          accent="#60a5fa"
          href="/surat"
          delay={0.3}
        />
      </div>

      {/* Middle Section: Quick Actions + Birthdays */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Actions */}
        <div className="lg:col-span-8 rounded-2xl p-5 sm:p-6 border border-white/[0.07] bg-white/[0.02]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white/95">Aksi Cepat</h2>
              <p className="text-xs text-white/40 mt-0.5">
                Pintasan menuju modul harian yang paling sering digunakan
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickActions.map((item) => {
              const Icon = item.icon;
              const inner = (
                <div className="group flex flex-col gap-2.5 p-4 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.14] transition-all h-full text-left cursor-pointer">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center"
                    style={{ background: `${item.color}1c`, color: item.color }}
                  >
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white/90 group-hover:text-white">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-white/40 mt-0.5">
                      {item.desc}
                    </div>
                  </div>
                </div>
              );

              if (item.action) {
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.action}
                    className="h-full"
                  >
                    {inner}
                  </button>
                );
              }
              return (
                <Link key={item.label} href={item.href!} className="h-full">
                  {inner}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Birthday & Attention Card */}
        <div className="lg:col-span-4 rounded-2xl p-5 sm:p-6 border border-white/[0.07] bg-white/[0.02] flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-pink-500/15 border border-pink-500/25 flex items-center justify-center text-pink-400">
              <Cake size={17} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white/95">
                Ulang Tahun Bulan Ini
              </h2>
              <p className="text-[11px] text-white/40">
                {stats.bdaysToday.length > 0
                  ? `${stats.bdaysToday.length} siswa berulang tahun hari ini`
                  : `${stats.bdaysMonth.length} siswa di bulan ini`}
              </p>
            </div>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto custom-scroll pr-1">
            {stats.bdaysMonth.length === 0 ? (
              <div className="py-8 text-center text-xs text-white/35">
                Tidak ada siswa yang berulang tahun bulan ini.
              </div>
            ) : (
              stats.bdaysMonth.slice(0, 6).map((s) => {
                const isToday = stats.bdaysToday.some((t) => t.id === s.id);
                return (
                  <Link
                    key={s.id}
                    href={`/siswa/${s.id}`}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.05] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white/90 truncate">
                        {s.nama}
                      </div>
                      <div className="text-[10px] text-white/40">
                        Kelas {s.kelas || "-"}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isToday
                          ? "bg-pink-500/20 text-pink-300 border border-pink-500/30"
                          : "bg-white/[0.06] text-white/55"
                      }`}
                    >
                      {isToday
                        ? "Hari Ini"
                        : s.tanggal_lahir
                          ? format(new Date(s.tanggal_lahir), "d MMM", {
                              locale: idLocale,
                            })
                          : "-"}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Early Warning Kehadiran */}
      <AttendanceEarlyWarning />

      {/* Distribution per Class */}
      <div className="rounded-2xl p-5 sm:p-6 border border-white/[0.07] bg-white/[0.02]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-white/95">
              Sebaran Siswa per Kelas
            </h2>
            <p className="text-xs text-white/40 mt-0.5">
              Visualisasi jumlah siswa aktif di setiap rombongan belajar
            </p>
          </div>
          <Link
            href="/kelas"
            className="text-xs font-semibold text-violet-400 hover:text-violet-300 flex items-center gap-1"
          >
            Lihat Detail <ArrowRight size={13} />
          </Link>
        </div>

        {stats.kelasDistribution.length === 0 ? (
          <div className="py-8 text-center text-xs text-white/35">
            Belum ada data siswa untuk ditampilkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
            {stats.kelasDistribution.map((item) => {
              const pct = Math.round((item.count / stats.maxKelasCount) * 100);
              return (
                <div key={item.kelas} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white/80">
                      Kelas {item.kelas}
                    </span>
                    <span className="font-mono text-white/55">
                      {item.count} siswa
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ background: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
