-- ============================================================
-- 016_security_rls_hardening.sql
-- Hardening RLS Policies (Review carefully before running in Supabase!)
-- ============================================================
-- NOTE:
-- 1. Before running, ensure your admin emails are configured properly
--    or adjust the `is_admin()` helper below to match your auth setup.
-- 2. Public endpoints (/api/spmb/*, /api/kelulusan/*, /api/foto-siswa/*)
--    use server-side SUPABASE_SERVICE_ROLE_KEY, so removing anon SELECT/UPDATE
--    policies will NOT break those API routes (once SERVICE_ROLE_KEY is set).
-- 3. Do NOT re-run 011_spmb_smp.sql or 013_login_logs.sql on production
--    because those contain DROP TABLE ... CASCADE.

-- Helper function: checks if current authenticated user is staff/admin
create or replace function public.is_staff()
returns boolean
language sql
stable
as $$
  select
    coalesce(auth.jwt() ->> 'email', '') like '%@admin.sd.belajar.id'
    or coalesce(auth.jwt() ->> 'email', '') like '%@guru.sd.belajar.id'
    or exists (
      select 1
      from public.pengaturan p
      where p.admin_emails is not null
        and lower(coalesce(auth.jwt() ->> 'email', '')) = any(
          select trim(lower(e)) from unnest(p.admin_emails) as e
        )
    );
$$;

-- 1. Remove overly permissive anon policies on siswa & alumni
drop policy if exists "public_read_siswa" on public.siswa;
drop policy if exists "Allow public read siswa" on public.siswa;
drop policy if exists "public_read_alumni" on public.alumni;

-- 2. Remove dangerous anon SELECT & UPDATE policies on spmb_smp
drop policy if exists "public_read_spmb_smp" on public.spmb_smp;
drop policy if exists "public_update_spmb_smp" on public.spmb_smp;

-- 3. Remove public read on pengaturan (exposes admin_emails & gas_web_app_url)
drop policy if exists "Allow public read pengaturan" on public.pengaturan;
drop policy if exists "public_read_pengaturan" on public.pengaturan;

-- 4. Restrict vault_guru strictly to staff/admin (never all authenticated users)
drop policy if exists "auth_all_vault" on public.vault_guru;
create policy "staff_only_vault_guru"
  on public.vault_guru
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 5. Scope storage UPDATE/DELETE policies to avatars bucket only
drop policy if exists "Allow users to update their own avatars" on storage.objects;
drop policy if exists "Allow users to delete their own avatars" on storage.objects;
create policy "avatars_update_own"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'avatars' and auth.uid() = owner);
create policy "avatars_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'avatars' and auth.uid() = owner);

-- 6. Add missing helpful indexes
create index if not exists idx_spmb_smp_created_at on public.spmb_smp (created_at desc);
create index if not exists idx_master_kelas_wali on public.master_kelas (wali_kelas_id);
