-- Veritabanı tetikleyicilerinin ve pg_cron görevlerinin Edge Function çağrıları için proje adresi (herkese açık bir değerdir)
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'proje_url') then
    perform vault.create_secret('https://ttvfqgaxdnooptluhyiu.supabase.co', 'proje_url', 'Edge Function çağrıları için proje adresi');
  end if;
end $$;
