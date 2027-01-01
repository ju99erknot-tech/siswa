-- ============================================================
-- 017_missing_tables.sql
-- Idempotent migration for tables referenced by hooks & types
-- that previously lacked SQL migration files in this repository.
-- Safe to run on existing databases (uses IF NOT EXISTS).
-- ============================================================

-- 1. buku_pip (Program Indonesia Pintar)
create table if not exists public.buku_pip (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nama text not null,
  nisn text not null,
  kelas text,
  tahun text,
  tahap text,
  status text default 'Diusulkan',
  nominal text,
  keterangan text
);
create index if not exists idx_buku_pip_nisn on public.buku_pip (nisn);
alter table public.buku_pip enable row level security;
drop policy if exists "staff_all_buku_pip" on public.buku_pip;
create policy "staff_all_buku_pip" on public.buku_pip
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 2. buku_uks (Buku Kesehatan Siswa)
create table if not exists public.buku_uks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tanggal date,
  nama text not null,
  kelas text,
  nisn text not null,
  tinggi text,
  berat text,
  lingkar_kepala text,
  keterangan text
);
create index if not exists idx_buku_uks_nisn on public.buku_uks (nisn);
alter table public.buku_uks enable row level security;
drop policy if exists "staff_all_buku_uks" on public.buku_uks;
create policy "staff_all_buku_uks" on public.buku_uks
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 3. buku_izin (Buku Izin / Sakit / Alpha)
create table if not exists public.buku_izin (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tanggal date,
  jenis text not null default 'Izin',
  nama text not null,
  kelas text,
  nisn text not null,
  alasan text,
  surat_url text,
  keterangan text,
  status text not null default 'Menunggu'
);
create index if not exists idx_buku_izin_nisn on public.buku_izin (nisn);
alter table public.buku_izin enable row level security;
drop policy if exists "staff_all_buku_izin" on public.buku_izin;
create policy "staff_all_buku_izin" on public.buku_izin
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 4. buku_eskul (Ekstrakurikuler)
create table if not exists public.buku_eskul (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nama text not null,
  kelas text,
  nisn text not null,
  nama_eskul text not null,
  tanggal_daftar date,
  keterangan text
);
create index if not exists idx_buku_eskul_nisn on public.buku_eskul (nisn);
alter table public.buku_eskul enable row level security;
drop policy if exists "staff_all_buku_eskul" on public.buku_eskul;
create policy "staff_all_buku_eskul" on public.buku_eskul
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 5. leger_rapor (Nilai Rapor / Leger)
create table if not exists public.leger_rapor (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  siswa_id uuid,
  nisn text not null,
  nama text not null,
  kelas text,
  mapel text not null,
  nilai numeric default 0,
  kktp numeric default 70,
  semester text,
  tahun_ajaran text
);
create index if not exists idx_leger_rapor_siswa_id on public.leger_rapor (siswa_id);
create index if not exists idx_leger_rapor_nisn on public.leger_rapor (nisn);
alter table public.leger_rapor enable row level security;
drop policy if exists "staff_all_leger_rapor" on public.leger_rapor;
create policy "staff_all_leger_rapor" on public.leger_rapor
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 6. catatan_rapor
create table if not exists public.catatan_rapor (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  siswa_id uuid,
  nisn text not null,
  kelas text,
  semester text,
  catatan_akademik text,
  catatan_p5 text,
  hafalan text,
  ekskul text,
  tinggi_badan text,
  berat_badan text,
  lingkar_kepala text,
  penyakit text,
  saran text
);
create index if not exists idx_catatan_rapor_siswa_id on public.catatan_rapor (siswa_id);
create index if not exists idx_catatan_rapor_nisn on public.catatan_rapor (nisn);
alter table public.catatan_rapor enable row level security;
drop policy if exists "staff_all_catatan_rapor" on public.catatan_rapor;
create policy "staff_all_catatan_rapor" on public.catatan_rapor
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 7. buku_agenda
create table if not exists public.buku_agenda (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  judul text not null,
  isi text,
  tanggal date,
  waktu text,
  tempat text,
  keterangan text
);
alter table public.buku_agenda enable row level security;
drop policy if exists "staff_all_buku_agenda" on public.buku_agenda;
create policy "staff_all_buku_agenda" on public.buku_agenda
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 8. buku_pengumuman
create table if not exists public.buku_pengumuman (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  judul text not null,
  isi text,
  tanggal date,
  penting boolean default false,
  keterangan text
);
alter table public.buku_pengumuman enable row level security;
drop policy if exists "staff_all_buku_pengumuman" on public.buku_pengumuman;
create policy "staff_all_buku_pengumuman" on public.buku_pengumuman
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 9. survei_kepuasan
create table if not exists public.survei_kepuasan (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nama text not null,
  peran text,
  rating numeric default 5,
  komentar text,
  keterangan text
);
alter table public.survei_kepuasan enable row level security;
drop policy if exists "staff_all_survei_kepuasan" on public.survei_kepuasan;
create policy "staff_all_survei_kepuasan" on public.survei_kepuasan
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 10. vault_akreditasi
create table if not exists public.vault_akreditasi (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nama_dokumen text not null,
  kategori text,
  tahun text,
  file_url text,
  keterangan text
);
alter table public.vault_akreditasi enable row level security;
drop policy if exists "staff_all_vault_akreditasi" on public.vault_akreditasi;
create policy "staff_all_vault_akreditasi" on public.vault_akreditasi
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- 11. kapsul_waktu
create table if not exists public.kapsul_waktu (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  siswa_id uuid,
  nisn text not null,
  judul text not null,
  deskripsi text,
  foto_url text,
  kategori text default 'Momen',
  kelas_saat_itu text,
  tanggal_momen date,
  ditambahkan_oleh text
);
create index if not exists idx_kapsul_waktu_nisn on public.kapsul_waktu (nisn);
alter table public.kapsul_waktu enable row level security;
drop policy if exists "staff_all_kapsul_waktu" on public.kapsul_waktu;
create policy "staff_all_kapsul_waktu" on public.kapsul_waktu
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
