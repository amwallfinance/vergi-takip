-- Zamanlanmış görevler (Base44 iş akışlarının karşılığı).
-- pg_cron, Edge Function'ı pg_net ile sistem anahtarıyla (x-cron-secret) çağırır.
-- Vault'ta iki gizli değer kullanılır: cron_secret (otomatik oluşturulur) ve proje_url
-- (Supabase projesi oluşturulunca 06_proje_url.sql ile eklenir).
--   select vault.create_secret('https://<proje-ref>.supabase.co', 'proje_url');

create extension if not exists pg_net with schema extensions;

create or replace function public.cron_gizli_dogrula(gelen text) returns boolean
language sql stable security definer set search_path = public, vault as $$
  select coalesce(length(gelen) >= 32 and exists (
    select 1 from vault.decrypted_secrets where name = 'cron_secret' and decrypted_secret = gelen
  ), false)
$$;
revoke all on function public.cron_gizli_dogrula(text) from public, anon, authenticated;
grant execute on function public.cron_gizli_dogrula(text) to service_role;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_secret', 'Sistem çağrıları için Edge Function anahtarı');
  end if;
end $$;

create or replace function public.zamanli_cagir(fonksiyon text, govde jsonb default '{}'::jsonb)
returns bigint
language plpgsql security definer set search_path = public, extensions as $$
declare
  url text;
  gizli text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'proje_url' limit 1;
  select decrypted_secret into gizli from vault.decrypted_secrets where name = 'cron_secret' limit 1;
  if url is null or gizli is null then
    raise warning 'zamanli_cagir: Vault''ta proje_url / cron_secret tanımlı değil';
    return null;
  end if;
  return net.http_post(
    url := rtrim(url, '/') || '/functions/v1/' || fonksiyon,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', gizli),
    body := govde,
    timeout_milliseconds := 60000
  );
end $$;
revoke all on function public.zamanli_cagir(text, jsonb) from public, anon, authenticated;

create extension if not exists pg_cron;

-- MissingDeclarationsReminder: her ayın 28'i 09:00 (İstanbul) = 06:00 UTC
select cron.unschedule('eksik-beyan-hatirlatma') where exists (select 1 from cron.job where jobname = 'eksik-beyan-hatirlatma');
select cron.schedule('eksik-beyan-hatirlatma', '0 6 28 * *', $$select public.zamanli_cagir('sendMissingDeclarationsReminder')$$);
