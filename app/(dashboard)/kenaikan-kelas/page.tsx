"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  CheckSquare,
  GraduationCap,
  Loader2,
  Square,
  Users,
  AlertTriangle,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useAppStore } from "@/store/app.store";
import { SCHOOL } from "@/lib/school.config";
import { confirmDialog } from "@/components/shared/ConfirmDialog";
import { SISWA_QUERY_KEY } from "@/hooks/useSiswa";
import { ALUMNI_KEY } from "@/hooks/useAlumni";

function suggestNextKelas(kelas: string): { next: string; isGraduation: boolean } {
  const clean = kelas.trim();
  const upper = clean.toUpperCase();
  const romawiOrder = ["I", "II", "III", "IV", "V", "VI"];

  const romawiMatch = upper.match(/^(I|II|III|IV|V|VI)\b(.*)$/);
  if (romawiMatch) {
    const idx = romawiOrder.indexOf(romawiMatch[1]);
    const suffix = clean.slice(romawiMatch[1].length);
    if (idx === 5) return { next: "ALUMNI", isGraduation: true };
    if (idx >= 0) return { next: `${romawiOrder[idx + 1]}${suffix}`, isGraduation: false };
  }

  const numMatch = clean.match(/^([1-6])\b(.*)$/);
  if (numMatch) {
    const n = parseInt(numMatch[1], 10);
    const suffix = numMatch[2];
    if (n === 6) return { next: "ALUMNI", isGraduation: true };
    return { next: `${n + 1}${suffix}`, isGraduation: false };
  }

  return { next: "", isGraduation: false };
}

export default function KenaikanKelasPage() {
  const qc = useQueryClient();
  const { dataSiswa, pengaturan } = useAppStore();
  const [sourceKelas, setSourceKelas] = useState("");
  const [targetKelas, setTargetKelas] = useState("");
  const [isGraduation, setIsGraduation] = useState(false);
  const [tahunLulus, setTahunLulus] = useState(String(new Date().getFullYear()));
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [processing, setProcessing] = useState(false);
  const [doneCount, setDoneCount] = useState<number | null>(null);

  const kelasList = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of dataSiswa) {
      const k = s.kelas?.trim();
      if (!k) continue;
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], "id"));
  }, [dataSiswa]);

  const studentsInSource = useMemo(() => {
    if (!sourceKelas) return [];
    return dataSiswa
      .filter((s) => (s.kelas?.trim() || "") === sourceKelas)
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [dataSiswa, sourceKelas]);

  const selectedStudents = useMemo(
    () => studentsInSource.filter((s) => !excludedIds.has(s.id)),
    [studentsInSource, excludedIds],
  );

  const handleSelectSource = (kelas: string) => {
    setSourceKelas(kelas);
    setExcludedIds(new Set());
    setDoneCount(null);
    const suggestion = suggestNextKelas(kelas);
    setIsGraduation(suggestion.isGraduation);
    setTargetKelas(suggestion.isGraduation ? "ALUMNI" : suggestion.next);
  };

  const toggleStudent = (id: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (excludedIds.size === 0) {
      setExcludedIds(new Set(studentsInSource.map((s) => s.id)));
    } else {
      setExcludedIds(new Set());
    }
  };

  const handleExecute = async () => {
    if (!sourceKelas || selectedStudents.length === 0) {
      toast.warning("Pilih kelas asal dan minimal 1 siswa terlebih dahulu.");
      return;
    }
    if (!isGraduation && !targetKelas.trim()) {
      toast.warning("Isi nama kelas tujuan terlebih dahulu.");
      return;
    }

    const ok = await confirmDialog({
      title: isGraduation
        ? `Arsipkan ${selectedStudents.length} siswa ke Alumni?`
        : `Naikkan ${selectedStudents.length} siswa ke Kelas ${targetKelas.trim()}?`,
      description: isGraduation
        ? `Siswa terpilih dari Kelas ${sourceKelas} akan ditambahkan ke tabel Alumni (Tahun Lulus ${tahunLulus}) dan status kelulusannya diperbarui menjadi LULUS.`
        : `Siswa terpilih dari Kelas ${sourceKelas} akan dipindahkan ke Kelas ${targetKelas.trim()}. Siswa yang tidak dicentang tetap berada di Kelas ${sourceKelas}.`,
      confirmLabel: isGraduation ? "Ya, Arsipkan ke Alumni" : "Ya, Naikkan Kelas",
      variant: isGraduation ? "warning" : "info",
    });
    if (!ok) return;

    setProcessing(true);
    try {
      const supabase = createClient();
      const ids = selectedStudents.map((s) => s.id);

      if (isGraduation) {
        const alumniPayload = selectedStudents.map((s) => ({
          nama: s.nama,
          nisn: s.nisn || "",
          jk: s.jk || "L",
          kelas: sourceKelas,
          tahun_lulus: tahunLulus,
          tempat_lahir: s.tempat_lahir || null,
          tanggal_lahir: s.tanggal_lahir || null,
          nama_ayah: s.nama_ayah || null,
          nama_ibu: s.nama_ibu || null,
          alamat: s.alamat || null,
          no_ijazah: s.no_ijazah || null,
          no_wa: s.no_wa || null,
          foto_url: s.foto_url || null,
        }));

        const { error: insertErr } = await supabase.from("alumni").insert(alumniPayload);
        if (insertErr) throw insertErr;

        const { error: updateErr } = await supabase
          .from("siswa")
          .update({ status_kelulusan: "LULUS" })
          .in("id", ids);
        if (updateErr) throw updateErr;

        qc.invalidateQueries({ queryKey: ALUMNI_KEY });
        qc.invalidateQueries({ queryKey: SISWA_QUERY_KEY });
        toast.success(`${selectedStudents.length} siswa berhasil diarsipkan ke Alumni!`);
      } else {
        const { error } = await supabase
          .from("siswa")
          .update({ kelas: targetKelas.trim() })
          .in("id", ids);
        if (error) throw error;

        qc.invalidateQueries({ queryKey: SISWA_QUERY_KEY });
        toast.success(`${selectedStudents.length} siswa berhasil dinaikkan ke Kelas ${targetKelas.trim()}!`);
      }

      setDoneCount(selectedStudents.length);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memproses kenaikan kelas: " + (err instanceof Error ? err.message : "Error"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-violet-500/15 border border-violet-500/25 text-violet-300 mb-2">
            <ArrowUpCircle size={12} /> Year-End Wizard
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Kenaikan Kelas & Kelulusan
          </h1>
          <p className="text-sm text-white/50 mt-1">
            Pindahkan siswa antar rombel secara massal atau arsipkan Kelas 6 ke Alumni dalam satu langkah ({pengaturan?.tahun_ajaran || SCHOOL.tahunAjaran}).
          </p>
        </div>
      </div>

      {/* Step 1: Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl p-5 border border-white/[0.07] bg-white/[0.02] space-y-4">
          <h2 className="text-sm font-bold text-white/90">1. Pilih Kelas Asal</h2>
          {kelasList.length === 0 ? (
            <p className="text-xs text-white/40 py-6 text-center">Belum ada data kelas siswa.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {kelasList.map(([kelas, count]) => {
                const active = sourceKelas === kelas;
                return (
                  <button
                    key={kelas}
                    type="button"
                    onClick={() => handleSelectSource(kelas)}
                    className={`p-3 rounded-xl text-left border transition-all ${
                      active
                        ? "bg-violet-500/20 border-violet-500/40 text-white"
                        : "bg-white/[0.02] border-white/[0.06] text-white/65 hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="text-sm font-bold">Kelas {kelas}</div>
                    <div className="text-[11px] text-white/45 mt-0.5 flex items-center gap-1">
                      <Users size={11} /> {count} siswa
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {sourceKelas && (
            <div className="pt-3 border-t border-white/[0.06] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white/75">Mode Proses</span>
                <div className="inline-flex rounded-lg p-0.5 bg-white/[0.04] border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsGraduation(false);
                      const s = suggestNextKelas(sourceKelas);
                      setTargetKelas(s.isGraduation ? "" : s.next);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                      !isGraduation ? "bg-violet-500 text-white" : "text-white/50"
                    }`}
                  >
                    Naik Kelas
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsGraduation(true);
                      setTargetKelas("ALUMNI");
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                      isGraduation ? "bg-emerald-500 text-white" : "text-white/50"
                    }`}
                  >
                    Lulus → Alumni
                  </button>
                </div>
              </div>

              {isGraduation ? (
                <div>
                  <label className="block text-xs font-semibold text-white/60 mb-1.5">
                    Tahun Lulus
                  </label>
                  <input
                    type="text"
                    value={tahunLulus}
                    onChange={(e) => setTahunLulus(e.target.value)}
                    className="form-input"
                    placeholder="Contoh: 2026"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-white/60 mb-1.5">
                    Kelas Tujuan
                  </label>
                  <input
                    type="text"
                    value={targetKelas}
                    onChange={(e) => setTargetKelas(e.target.value)}
                    className="form-input"
                    placeholder="Contoh: II A"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 2: Preview & Select Students */}
        <div className="lg:col-span-7 rounded-2xl p-5 border border-white/[0.07] bg-white/[0.02] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-white/90">
                2. Pilih Siswa ({selectedStudents.length}/{studentsInSource.length})
              </h2>
              <p className="text-[11px] text-white/40 mt-0.5">
                Hapus centang untuk siswa yang tinggal kelas atau ditunda.
              </p>
            </div>
            {studentsInSource.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs font-bold text-violet-400 hover:text-violet-300"
              >
                {excludedIds.size === 0 ? "Batal Semua" : "Pilih Semua"}
              </button>
            )}
          </div>

          {!sourceKelas ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-white/35">
              <GraduationCap size={32} className="mb-2 opacity-40" />
              <p className="text-xs">Pilih kelas asal di sebelah kiri untuk melihat daftar siswa.</p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[360px] overflow-y-auto custom-scroll pr-1 flex-1">
              {studentsInSource.map((s) => {
                const checked = !excludedIds.has(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleStudent(s.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                      checked
                        ? "bg-white/[0.04] border-white/[0.09] text-white/90"
                        : "bg-white/[0.01] border-white/[0.04] text-white/35"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {checked ? (
                        <CheckSquare size={16} className="text-violet-400 shrink-0" />
                      ) : (
                        <Square size={16} className="text-white/25 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{s.nama}</div>
                        <div className="text-[10px] text-white/40 font-mono">
                          NISN: {s.nisn || "-"} · {s.jk || "-"}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold shrink-0">
                      {checked ? (isGraduation ? `→ Alumni ${tahunLulus}` : `→ ${targetKelas || "?"}`) : "Tetap"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {sourceKelas && (
            <div className="pt-4 mt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-white/55">
                {doneCount !== null ? (
                  <>
                    <CheckCircle2 size={15} className="text-emerald-400" />
                    <span className="text-emerald-300 font-semibold">
                      Selesai! {doneCount} siswa telah diproses.
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                    <span>
                      Kelas {sourceKelas} <ArrowRight size={12} className="inline mx-0.5" />{" "}
                      <strong>{isGraduation ? `Alumni ${tahunLulus}` : targetKelas || "-"}</strong>
                    </span>
                  </>
                )}
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={processing || selectedStudents.length === 0}
                onClick={handleExecute}
                className="btn-primary px-5 disabled:opacity-40"
              >
                {processing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Memproses...
                  </>
                ) : (
                  <>
                    <ArrowUpCircle size={15} />{" "}
                    {isGraduation ? "Arsipkan ke Alumni" : "Proses Naik Kelas"}
                  </>
                )}
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
