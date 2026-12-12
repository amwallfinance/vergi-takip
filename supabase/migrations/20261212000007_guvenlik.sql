-- Güvenlik sıkılaştırması
--  1) Fonksiyon yetkileri: oturum açmamış (anon) kimse hiçbir veritabanı fonksiyonunu çağıramaz;
--     tetikleyici fonksiyonları RPC ile hiç çağrılamaz.
--  2) Dosya yükleme: boyut ve tür sınırı.
--  3) Yapay zekâ kotası: herkese açık kayıtta maliyet kötüye kullanımını önlemek için müşteri başına günlük sınır.

-- ---------------------------------------------------------------- 1) fonksiyon yetkileri
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as imza, p.proname, p.prorettype = 'trigger'::regtype as tetikleyici
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')  -- eklenti fonksiyonları hariç
  loop
    execute format('revoke execute on function %s from public, anon', f.imza);
    if f.tetikleyici then
      execute format('revoke execute on function %s from authenticated', f.imza);
    end if;
  end loop;
end $$;

-- Kurallarda (RLS) ve uygulamada kullanılan yardımcılar yalnızca oturum açmış kullanıcıya açık
grant execute on function
  public.aktif_kullanici(), public.kullanici_id(), public.kullanici_rolu(), public.kullanici_eposta(),
  public.ic_ekip(), public.sirket_erisimi(text), public.kayit_erisimi(text, text),
  public.sirket_satiri_erisimi(text, jsonb), public.dosya_erisimi(text), public.giris_kaydet()
to authenticated;

-- Bundan sonra oluşturulacak fonksiyonlar da varsayılan olarak herkese açık olmasın
alter default privileges in schema public revoke execute on functions from public, anon;

-- ---------------------------------------------------------------- 2) dosya yükleme sınırları
update storage.buckets
set file_size_limit = 26214400,  -- 25 MB
    allowed_mime_types = array[
      'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/heic',
      'text/csv', 'text/plain', 'application/csv',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/xml', 'text/xml'
    ]
where id = 'ozel';

-- ---------------------------------------------------------------- 3) yapay zekâ kotası
create table if not exists public.ai_kullanim (
  kullanici text not null,
  gun date not null default (now() at time zone 'Europe/Istanbul')::date,
  sayi integer not null default 0,
  primary key (kullanici, gun)
);
alter table public.ai_kullanim enable row level security;  -- kural yok: yalnızca sunucu (service_role) erişir
revoke all on public.ai_kullanim from anon, authenticated;

-- Bir yapay zekâ çağrısı hakkı kullanır; sınır aşıldıysa false döner. AMWAL ekibi sınırsızdır.
create or replace function public.ai_kota_kullan(p_kullanici text, p_sinir integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_rol text;
  v_sayi integer;
begin
  select role into v_rol from public.app_user where id = p_kullanici;
  if v_rol in ('admin', 'accountant') then return true; end if;
  insert into public.ai_kullanim as k (kullanici, sayi) values (p_kullanici, 1)
  on conflict (kullanici, gun) do update set sayi = k.sayi + 1
  returning sayi into v_sayi;
  return v_sayi <= p_sinir;
end $$;
revoke execute on function public.ai_kota_kullan(text, integer) from public, anon, authenticated;
grant execute on function public.ai_kota_kullan(text, integer) to service_role;
