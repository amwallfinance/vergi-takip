-- Toplu sorgulama testleri (psql ile, hata olursa durur). calistir.sh kullanıcıları oluşturduktan sonra çalışır.
\set ON_ERROR_STOP 1

-- yardımcı: oturumu bir kullanıcıya geçir
create or replace function pg_temp.oturum(eposta text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', (select id::text from auth.users where email = eposta), true);
  set local role authenticated;
end $$;

-- hazırlık: iki müşteri birer şirket açar
begin;
select pg_temp.oturum('musteri1@vergi.test') \gset x_
insert into company (id, name, vkn, company_type) values ('ts-a', 'Müşteri1 A', '1111111111', 'kurumlar'),
                                                       ('ts-c', 'Müşteri1 C', '2222222220', 'kurumlar');
commit;
begin;
select pg_temp.oturum('musteri2@vergi.test') \gset x_
insert into company (id, name, vkn, company_type) values ('ts-b', 'Müşteri2 B', '3333333333', 'kurumlar');
commit;

-- 1) müşteri kendi şirketleri için iş başlatır; görevler şirket × gün; işleyici uyandırılır
begin;
select pg_temp.oturum('musteri1@vergi.test') \gset x_
do $$
declare v text; n int;
begin
  v := toplu_sorgu_baslat('earsiv_gelen', array['ts-a', 'ts-c', 'ts-a'], date '2026-12-01', date '2026-12-03');
  select toplam, sirket_sayisi into n from sorgu_isi where id = v;
  if n <> 6 then raise exception 'toplam görev 6 olmalı, %', n; end if;
  select count(*) into n from sorgu_gorevi where is_id = v;
  if n <> 6 then raise exception 'müşteri kendi görevlerini görmeli, %', n; end if;
  perform set_config('test.is1', v, false);
end $$;
commit;
reset role;
do $$ begin
  if not exists (select 1 from net.istekler where url like '%/functions/v1/topluSorguIsle' and body->>'is_id' = current_setting('test.is1')) then
    raise exception 'işleyici uyandırılmadı';
  end if;
end $$;

-- 2) başkasının şirketi, büyük aralık, gelecek tarih, geçersiz tür reddedilir
begin;
select pg_temp.oturum('musteri1@vergi.test') \gset x_
do $$
declare hatalar text[] := '{}';
begin
  begin perform toplu_sorgu_baslat('earsiv_gelen', array['ts-a', 'ts-b'], date '2026-12-01', date '2026-12-02');
  exception when others then hatalar := hatalar || sqlerrm; end;
  begin perform toplu_sorgu_baslat('earsiv_gelen', array['ts-a'], date '2026-10-01', date '2026-12-01');
  exception when others then hatalar := hatalar || sqlerrm; end;
  begin perform toplu_sorgu_baslat('earsiv_gelen', array['ts-a'], date '2026-12-01', current_date + 5);
  exception when others then hatalar := hatalar || sqlerrm; end;
  begin perform toplu_sorgu_baslat('kotu_tur', array['ts-a'], date '2026-12-01', date '2026-12-02');
  exception when others then hatalar := hatalar || sqlerrm; end;
  if cardinality(hatalar) <> 4 then raise exception 'reddedilmesi gereken % istekten % tanesi reddedildi', 4, cardinality(hatalar); end if;
end $$;
commit;

-- 3) müşteri tablolara doğrudan yazamaz, işleyici fonksiyonlarını çağıramaz; diğer müşteri işi göremez
begin;
select pg_temp.oturum('musteri1@vergi.test') \gset x_
do $$
begin
  begin insert into sorgu_isi (tur, baslangic, bitis) values ('earsiv_gelen', '2026-12-01', '2026-12-01');
        raise exception 'doğrudan iş eklendi';
  exception when insufficient_privilege then null; end;
  begin insert into sorgu_fatura (company, yon, belge_turu, karsi_vkn, belge_no, tarih) values ('ts-a', 'gelen', 'earsiv', '1', '1', '2026-12-01');
        raise exception 'doğrudan fatura eklendi';
  exception when insufficient_privilege then null; end;
  begin perform sorgu_gorev_al(5); raise exception 'müşteri görev aldı';
  exception when insufficient_privilege then null; end;
  begin perform sorgu_gorev_bitir(1, 'tamam', 1, null); raise exception 'müşteri görev bitirdi';
  exception when insufficient_privilege then null; end;
end $$;
commit;
begin;
select pg_temp.oturum('musteri2@vergi.test') \gset x_
do $$ begin
  if exists (select 1 from sorgu_isi) or exists (select 1 from sorgu_gorevi) then raise exception 'diğer müşterinin işi görünüyor'; end if;
end $$;
commit;

-- 4) işleyici: görev alır, sonuç yazar; yetki yoksa şirketin kalan günleri atlanır; iş kendiliğinden kapanır
begin;
set local role service_role;
do $$
declare g record; i record; is1 text := current_setting('test.is1');
begin
  -- ilk görev (ts-a, 1 Aralık): 2 fatura
  select * into g from sorgu_gorev_al(1);
  if g.company <> 'ts-a' or g.gun <> date '2026-12-01' or g.vkn <> '1111111111' then raise exception 'sıra yanlış: %', row_to_json(g); end if;
  insert into sorgu_fatura (company, yon, belge_turu, karsi_vkn, belge_no, tarih, toplam, kaynak, son_is_id)
  values ('ts-a', 'gelen', 'earsiv', '9999999999', 'EAR1', '2026-12-01', 120, 'deneme', is1),
         ('ts-a', 'gelen', 'earsiv', '9999999999', 'EAR2', '2026-12-01', 240, 'deneme', is1);
  perform sorgu_gorev_bitir(g.id, 'tamam', 2, null);
  select * into i from sorgu_isi where id = is1;
  if i.durum <> 'calisiyor' or i.biten <> 1 or i.fatura_sayisi <> 2 then raise exception 'sayaç yanlış: %', row_to_json(i); end if;

  -- aynı fatura tekrar gelirse çoğalmaz
  insert into sorgu_fatura (company, yon, belge_turu, karsi_vkn, belge_no, tarih, toplam, kaynak)
  values ('ts-a', 'gelen', 'earsiv', '9999999999', 'EAR1', '2026-12-01', 130, 'deneme')
  on conflict (company, belge_turu, yon, karsi_vkn, belge_no) do update set toplam = excluded.toplam;
  if (select count(*) from sorgu_fatura where company = 'ts-a') <> 2 then raise exception 'fatura çoğaldı'; end if;

  -- geçici hata: görev tekrar kuyruğa döner
  select * into g from sorgu_gorev_al(1);
  perform sorgu_gorev_bitir(g.id, 'bekliyor', 0, 'zaman aşımı');
  if (select durum from sorgu_gorevi where id = g.id) <> 'bekliyor' then raise exception 'geçici hata tekrar kuyruğa dönmedi'; end if;
  select * into g from sorgu_gorev_al(1);
  perform sorgu_gorev_bitir(g.id, 'tamam', 0, null);
  perform sorgu_gorev_bitir(g.id, 'hata', 0, 'ikinci kez');  -- bitmiş görev değişmez
  if (select durum from sorgu_gorevi where id = g.id) <> 'tamam' then raise exception 'bitmiş görev değişti'; end if;

  -- 3) ts-a son gün
  select * into g from sorgu_gorev_al(1);
  perform sorgu_gorev_bitir(g.id, 'tamam', 0, null);
  -- ts-c ilk gün: yetki yok → kalan 2 gün atlanır, iş tamamlanır
  select * into g from sorgu_gorev_al(1);
  if g.company <> 'ts-c' then raise exception 'ts-c bekleniyordu: %', g.company; end if;
  perform sorgu_gorev_bitir(g.id, 'yetki_yok', 0, 'sözleşme yok');
  select * into i from sorgu_isi where id = is1;
  if i.durum <> 'tamamlandi' or i.biten <> 3 or i.hatali <> 1 or i.atlanan <> 2 or i.bitis_zamani is null then
    raise exception 'iş kapanmadı: %', row_to_json(i);
  end if;
  if exists (select 1 from sorgu_gorev_al(10)) then raise exception 'bitmiş işten görev alındı'; end if;
end $$;
commit;

-- 5) faturaları şirkete erişen görür, başkası görmez; ekip hepsini görür
begin;
select pg_temp.oturum('musteri1@vergi.test') \gset x_
do $$ begin if (select count(*) from sorgu_fatura) <> 2 then raise exception 'müşteri1 faturalarını görmüyor'; end if; end $$;
commit;
begin;
select pg_temp.oturum('musteri2@vergi.test') \gset x_
do $$ begin if exists (select 1 from sorgu_fatura) then raise exception 'müşteri2 başkasının faturasını görüyor'; end if; end $$;
commit;
begin;
select pg_temp.oturum('muhasebe@vergi.test') \gset x_
do $$ begin
  if (select count(*) from sorgu_fatura) <> 2 or (select count(*) from sorgu_isi) < 1 then raise exception 'ekip görmüyor'; end if;
end $$;
commit;

-- 6) iptal: bekleyen görevler atlanır, işleyici artık görev almaz; müşteri en fazla 2 açık iş
begin;
select pg_temp.oturum('musteri1@vergi.test') \gset x_
do $$
declare v1 text; v2 text;
begin
  v1 := toplu_sorgu_baslat('efatura_giden', array['ts-a'], date '2026-12-01', date '2026-12-05');
  v2 := toplu_sorgu_baslat('efatura_gelen', array['ts-a'], date '2026-12-01', date '2026-12-05');
  begin perform toplu_sorgu_baslat('earsiv_giden', array['ts-a'], date '2026-12-01', date '2026-12-02');
        raise exception 'üçüncü açık iş başlatıldı';
  exception when raise_exception then if sqlerrm like 'üçüncü%' then raise; end if; end;
  perform toplu_sorgu_iptal(v1);
  perform toplu_sorgu_iptal(v2);
  if (select count(*) from sorgu_isi where id in (v1, v2) and durum = 'iptal' and atlanan = 5) <> 2 then
    raise exception 'iptal sayaçları yanlış';
  end if;
end $$;
commit;
begin;
select pg_temp.oturum('musteri2@vergi.test') \gset x_
do $$ begin
  begin perform toplu_sorgu_iptal(current_setting('test.is1')); raise exception 'başkasının işi iptal edildi';
  exception when raise_exception then if sqlerrm like 'başkasının%' then raise; end if; end;
end $$;
commit;
begin;
set local role service_role;
do $$ begin if exists (select 1 from sorgu_gorev_al(10)) then raise exception 'iptal edilen işten görev alındı'; end if; end $$;
commit;

-- 7) zamanlayıcı kayıtlı, fonksiyon yetkileri doğru
do $$ begin
  if not exists (select 1 from cron.job where jobname = 'toplu-sorgu-isle') then raise exception 'cron görevi yok'; end if;
  if has_function_privilege('authenticated', 'public.sorgu_gorev_al(integer)', 'execute') then raise exception 'sorgu_gorev_al açık'; end if;
  if has_function_privilege('anon', 'public.toplu_sorgu_baslat(text,text[],date,date)', 'execute') then raise exception 'anon iş başlatabiliyor'; end if;
end $$;

select '✓ toplu sorgulama testleri geçti' as sonuc;
