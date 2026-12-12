-- Yeni Supabase projelerinde public tablolar API rollerine otomatik açılmıyor.
-- Erişimi açıkça veriyoruz; hangi satırın görüleceğine yine RLS politikaları karar verir.
--   authenticated → oturum açmış personel (RLS ile sınırlı)
--   service_role  → sunucu fonksiyonları (RLS'i atlar, yalnızca yetki kontrolünden sonra kullanılır)
--   anon          → hiçbir tabloya erişemez
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
revoke all on all tables in schema public from anon;

alter default privileges in schema public grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public revoke all on tables from anon;

-- RLS politikalarında kullanılan yardımcı fonksiyonlar
grant execute on function public.kullanici_rolu(), public.aktif_kullanici(), public.kullanici_id() to authenticated, service_role;
