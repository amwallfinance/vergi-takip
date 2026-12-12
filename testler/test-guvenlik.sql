-- Güvenlik sıkılaştırması testleri (psql ile, hata olursa durur)
do $$
declare n int;
begin
  -- anon hiçbir uygulama fonksiyonunu çağıramaz
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.prokind = 'f'
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
    and has_function_privilege('anon', p.oid, 'execute');
  if n > 0 then raise exception 'anon % fonksiyonu çağırabiliyor', n; end if;

  -- tetikleyici fonksiyonları RPC ile çağrılamaz
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.prorettype = 'trigger'::regtype and has_function_privilege('authenticated', p.oid, 'execute');
  if n > 0 then raise exception 'authenticated % tetikleyici fonksiyonu çağırabiliyor', n; end if;

  -- kota fonksiyonu yalnızca sunucuya açık
  if has_function_privilege('authenticated', 'public.ai_kota_kullan(text,integer)', 'execute') then
    raise exception 'ai_kota_kullan kullanıcıya açık';
  end if;

  -- RLS'siz tablo yok
  select count(*) into n from pg_class c join pg_namespace s on s.oid = c.relnamespace
  where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if n > 0 then raise exception '% tabloda RLS kapalı', n; end if;
end $$;

-- kota: müşteri 2 hakla sınırlı, 3. çağrı reddedilir; ekip sınırsız
do $$
declare m text; e text; r boolean;
begin
  select id into m from app_user where email = 'musteri2@vergi.test';
  select id into e from app_user where email = 'muhasebe@vergi.test';
  perform ai_kota_kullan(m, 2); perform ai_kota_kullan(m, 2);
  if ai_kota_kullan(m, 2) then raise exception 'kota aşımı engellenmedi'; end if;
  for i in 1..5 loop r := ai_kota_kullan(e, 2); end loop;
  if not r then raise exception 'ekip kotaya takıldı'; end if;
end $$;

-- kullanıcı kota tablosunu göremez
do $$
begin
  set local role authenticated;
  perform 1 from public.ai_kullanim;
  raise exception 'ai_kullanim kullanıcıya açık';
exception when insufficient_privilege then
  null;
end $$;
reset role;
select '✓ güvenlik testleri geçti' as sonuc;
