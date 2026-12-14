-- Toplu Sorgulama (E-Mükellef'teki toplu sorgulamanın karşılığı, sunucu tarafında çalışır)
--
--   Kullanıcı sayfadan bir iş başlatır  → toplu_sorgu_baslat()  (şirket × gün başına bir görev açar)
--   Edge Function topluSorguIsle          → sorgu_gorev_al() ile görevleri sırayla alır, GİB'e (şimdilik deneme
--                                            bağdaştırıcısı) sorar, faturaları sorgu_fatura'ya upsert eder,
--                                            sorgu_gorev_bitir() ile sonucu yazar
--   İlerleme                              → sorgu_isi satırındaki sayaçlar (tetikleyici) + Realtime
-- Tarayıcı kapansa da iş devam eder; pg_cron her dakika bekleyen iş varsa işleyiciyi uyandırır.

-- ---------------------------------------------------------------- tablolar
create table if not exists public.sorgu_isi (
  id text primary key default gen_random_uuid()::text,
  tur text not null check (tur in ('earsiv_gelen', 'earsiv_giden', 'efatura_gelen', 'efatura_giden')),
  baslangic date not null,
  bitis date not null,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'calisiyor', 'tamamlandi', 'iptal')),
  sirket_sayisi integer not null default 0,
  toplam integer not null default 0,      -- görev sayısı (şirket × gün)
  biten integer not null default 0,       -- başarılı
  hatali integer not null default 0,      -- hata / yetki yok
  atlanan integer not null default 0,     -- yetki hatası yüzünden atlanan günler
  fatura_sayisi integer not null default 0,
  created_by_id text,
  created_by text,
  created_date timestamptz not null default now(),
  bitis_zamani timestamptz,
  check (bitis >= baslangic)
);

create table if not exists public.sorgu_gorevi (
  id bigint generated always as identity primary key,
  is_id text not null references public.sorgu_isi(id) on delete cascade,
  company text not null references public.company(id) on delete cascade,
  gun date not null,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'calisiyor', 'tamam', 'hata', 'yetki_yok', 'atlandi')),
  deneme integer not null default 0,
  fatura_sayisi integer not null default 0,
  hata text,
  updated_at timestamptz not null default now(),
  unique (is_id, company, gun)
);
create index if not exists sorgu_gorevi_bekleyen_idx on public.sorgu_gorevi (durum, id) where durum in ('bekliyor', 'calisiyor');
create index if not exists sorgu_gorevi_is_idx on public.sorgu_gorevi (is_id);
create index if not exists sorgu_isi_olusturan_idx on public.sorgu_isi (created_by_id, created_date desc);

create table if not exists public.sorgu_fatura (
  id text primary key default gen_random_uuid()::text,
  company text not null references public.company(id) on delete cascade,
  yon text not null check (yon in ('gelen', 'giden')),
  belge_turu text not null check (belge_turu in ('earsiv', 'efatura')),
  karsi_vkn text not null,          -- gelen: satıcı VKN, giden: alıcı VKN/TCKN
  karsi_unvan text,
  belge_no text not null,
  ettn text,
  tarih date not null,
  matrah numeric(18, 2),
  kdv numeric(18, 2),
  toplam numeric(18, 2),
  para_birimi text default 'TRY',
  durum text,                       -- GİB'deki durum (ör. iptal)
  kaynak text not null default 'gib' check (kaynak in ('gib', 'deneme')),
  detay jsonb,
  son_is_id text references public.sorgu_isi(id) on delete set null,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  unique (company, belge_turu, yon, karsi_vkn, belge_no)
);
create index if not exists sorgu_fatura_sirket_tarih_idx on public.sorgu_fatura (company, tarih desc);

-- ---------------------------------------------------------------- yetkiler (RLS)
alter table public.sorgu_isi enable row level security;
alter table public.sorgu_gorevi enable row level security;
alter table public.sorgu_fatura enable row level security;

-- Yazma yalnızca aşağıdaki fonksiyonlar ve sunucu (service_role) üzerinden
revoke all on public.sorgu_isi, public.sorgu_gorevi, public.sorgu_fatura from anon, authenticated;
grant select on public.sorgu_isi, public.sorgu_gorevi, public.sorgu_fatura to authenticated;
grant all on public.sorgu_isi, public.sorgu_gorevi, public.sorgu_fatura to service_role;

-- İş: başlatan kişi ve AMWAL ekibi görür
create policy sorgu_isi_okuma on public.sorgu_isi for select to authenticated
  using (public.ic_ekip() or (public.aktif_kullanici() and created_by_id = public.kullanici_id()));
-- Görev: işi görebilen ve şirkete erişimi olan görür
create policy sorgu_gorevi_okuma on public.sorgu_gorevi for select to authenticated
  using (public.sirket_erisimi(company) and exists (
    select 1 from public.sorgu_isi i where i.id = is_id
      and (public.ic_ekip() or i.created_by_id = public.kullanici_id())));
-- Fatura: şirkete erişimi olan herkes görür
create policy sorgu_fatura_okuma on public.sorgu_fatura for select to authenticated
  using (public.sirket_erisimi(company));

-- ---------------------------------------------------------------- iş başlatma / iptal (kullanıcı)
create or replace function public.toplu_sorgu_baslat(p_tur text, p_sirketler text[], p_baslangic date, p_bitis date)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_id text;
  v_kullanici text := public.kullanici_id();
  v_eposta text := public.kullanici_eposta();
  v_sirketler text[];
  v_gun_sayisi integer;
  v_aktif integer;
begin
  if not public.aktif_kullanici() then raise exception 'Oturum gerekli'; end if;
  if p_tur not in ('earsiv_gelen', 'earsiv_giden', 'efatura_gelen', 'efatura_giden') then
    raise exception 'Geçersiz sorgu türü';
  end if;
  if p_baslangic is null or p_bitis is null or p_bitis < p_baslangic then raise exception 'Tarih aralığı geçersiz'; end if;
  if p_bitis > (now() at time zone 'Europe/Istanbul')::date then raise exception 'Bitiş tarihi bugünden sonra olamaz'; end if;
  v_gun_sayisi := p_bitis - p_baslangic + 1;
  if v_gun_sayisi > 31 then raise exception 'Tarih aralığı en fazla 31 gün olabilir'; end if;

  -- Yalnızca erişilebilen, tekrarsız şirketler
  select array_agg(distinct s) into v_sirketler
  from unnest(coalesce(p_sirketler, '{}')) s
  where public.sirket_erisimi(s);
  if v_sirketler is null or cardinality(v_sirketler) = 0 then raise exception 'Seçili şirket yok'; end if;
  if cardinality(v_sirketler) <> (select count(distinct s) from unnest(p_sirketler) s) then
    raise exception 'Erişiminiz olmayan şirket seçildi';
  end if;
  if cardinality(v_sirketler) > 300 then raise exception 'Bir işte en fazla 300 şirket sorgulanabilir'; end if;
  if cardinality(v_sirketler) * v_gun_sayisi > 5000 then raise exception 'İş çok büyük: şirket × gün en fazla 5000 olabilir'; end if;

  -- Müşteri aynı anda en fazla 2 açık iş başlatabilir
  if not public.ic_ekip() then
    select count(*) into v_aktif from public.sorgu_isi
    where created_by_id = v_kullanici and durum in ('bekliyor', 'calisiyor');
    if v_aktif >= 2 then raise exception 'Devam eden işleriniz bitmeden yeni iş başlatılamaz'; end if;
  end if;

  insert into public.sorgu_isi (tur, baslangic, bitis, sirket_sayisi, toplam, created_by_id, created_by)
  values (p_tur, p_baslangic, p_bitis, cardinality(v_sirketler), cardinality(v_sirketler) * v_gun_sayisi, v_kullanici, v_eposta)
  returning id into v_id;

  insert into public.sorgu_gorevi (is_id, company, gun)
  select v_id, s, g::date
  from unnest(v_sirketler) s
  cross join generate_series(p_baslangic, p_bitis, interval '1 day') g;

  -- İşleyiciyi hemen uyandır (Vault ayarlı değilse cron bir dakika içinde alır)
  begin
    perform public.zamanli_cagir('topluSorguIsle', jsonb_build_object('is_id', v_id));
  exception when others then null;
  end;
  return v_id;
end $$;

create or replace function public.toplu_sorgu_iptal(p_is_id text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.sorgu_isi where id = p_is_id
                 and (public.ic_ekip() or (public.aktif_kullanici() and created_by_id = public.kullanici_id()))) then
    raise exception 'İş bulunamadı';
  end if;
  -- Önce iş kapatılır (aksi halde sayaç tetikleyicisi işi "tamamlandi" yapar)
  update public.sorgu_isi set durum = 'iptal', bitis_zamani = now()
  where id = p_is_id and durum in ('bekliyor', 'calisiyor');
  update public.sorgu_gorevi set durum = 'atlandi', hata = 'İptal edildi', updated_at = now()
  where is_id = p_is_id and durum = 'bekliyor';
end $$;

-- ---------------------------------------------------------------- işleyici (yalnızca sunucu)
-- Sıradaki görevleri kilitleyerek alır. 5 dakikadan uzun "calisiyor" kalan görev (çöken işleyici) yeniden alınır.
-- Aynı şirketin günleri art arda gelir; böylece işleyici bir şirkette yetki sorununu bir kez görür.
create or replace function public.sorgu_gorev_al(p_adet integer default 10)
returns table (id bigint, is_id text, tur text, company text, vkn text, sirket_adi text, gun date, deneme integer)
language plpgsql security definer set search_path = public as $$
begin
  return query
  with secilen as (
    select g.id from public.sorgu_gorevi g
    join public.sorgu_isi i on i.id = g.is_id
    where i.durum in ('bekliyor', 'calisiyor')
      and (g.durum = 'bekliyor' or (g.durum = 'calisiyor' and g.updated_at < now() - interval '5 minutes'))
      and g.deneme < 3
    order by g.is_id, g.company, g.gun
    limit greatest(1, least(p_adet, 50))
    for update of g skip locked
  ), guncel as (
    update public.sorgu_gorevi g set durum = 'calisiyor', deneme = g.deneme + 1, updated_at = now()
    from secilen s where g.id = s.id
    returning g.id, g.is_id, g.company, g.gun, g.deneme
  )
  select u.id, u.is_id, i.tur, u.company, c.vkn, c.name, u.gun, u.deneme
  from guncel u
  join public.sorgu_isi i on i.id = u.is_id
  join public.company c on c.id = u.company
  order by u.is_id, u.company, u.gun;

  update public.sorgu_isi i set durum = 'calisiyor'
  where i.durum = 'bekliyor' and exists (select 1 from public.sorgu_gorevi g where g.is_id = i.id and g.durum = 'calisiyor');

  -- 3 denemede de bitemeyen görevler hata sayılır
  update public.sorgu_gorevi g set durum = 'hata', hata = coalesce(g.hata, 'Zaman aşımı'), updated_at = now()
  where g.durum = 'calisiyor' and g.deneme >= 3 and g.updated_at < now() - interval '5 minutes';
end $$;

-- Görev sonucu. p_durum: tamam | hata | yetki_yok | bekliyor (geçici hata → yeniden denenecek)
-- yetki_yok olduğunda aynı işteki o şirketin kalan günleri "atlandi" olur (E-Mükellef'teki checkauth davranışı).
create or replace function public.sorgu_gorev_bitir(p_id bigint, p_durum text, p_fatura_sayisi integer default 0, p_hata text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_gorev public.sorgu_gorevi;
begin
  if p_durum not in ('tamam', 'hata', 'yetki_yok', 'bekliyor') then raise exception 'Geçersiz durum'; end if;
  update public.sorgu_gorevi set
    durum = case when p_durum = 'bekliyor' and deneme >= 3 then 'hata' else p_durum end,
    fatura_sayisi = coalesce(p_fatura_sayisi, 0),
    hata = left(p_hata, 500),
    updated_at = now()
  where id = p_id and durum = 'calisiyor'
  returning * into v_gorev;
  if not found then return; end if;

  if p_durum = 'yetki_yok' then
    update public.sorgu_gorevi set durum = 'atlandi', hata = 'Yetki yok', updated_at = now()
    where is_id = v_gorev.is_id and company = v_gorev.company and durum = 'bekliyor';
  end if;
end $$;

-- İş sayaçları: görev durumu değişince işin sayaçlarını yeniden hesaplar ve bittiyse kapatır
create or replace function public.sorgu_isi_sayac() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_is text := coalesce(new.is_id, old.is_id);
begin
  update public.sorgu_isi i set
    biten = s.biten, hatali = s.hatali, atlanan = s.atlanan, fatura_sayisi = s.fatura,
    durum = case when i.durum in ('bekliyor', 'calisiyor') and s.acik = 0 then 'tamamlandi' else i.durum end,
    bitis_zamani = case when i.durum in ('bekliyor', 'calisiyor') and s.acik = 0 then now() else i.bitis_zamani end
  from (
    select count(*) filter (where durum = 'tamam') biten,
           count(*) filter (where durum in ('hata', 'yetki_yok')) hatali,
           count(*) filter (where durum = 'atlandi') atlanan,
           count(*) filter (where durum in ('bekliyor', 'calisiyor')) acik,
           coalesce(sum(fatura_sayisi), 0) fatura
    from public.sorgu_gorevi where is_id = v_is
  ) s
  where i.id = v_is;
  return null;
end $$;

drop trigger if exists sorgu_gorevi_sayac on public.sorgu_gorevi;
create trigger sorgu_gorevi_sayac after update of durum on public.sorgu_gorevi
  for each row when (old.durum is distinct from new.durum) execute function public.sorgu_isi_sayac();

-- Fonksiyon yetkileri: başlat/iptal kullanıcıya; işleyici fonksiyonları yalnızca sunucuya
revoke all on function public.toplu_sorgu_baslat(text, text[], date, date) from public, anon;
revoke all on function public.toplu_sorgu_iptal(text) from public, anon;
grant execute on function public.toplu_sorgu_baslat(text, text[], date, date), public.toplu_sorgu_iptal(text) to authenticated;
revoke all on function public.sorgu_gorev_al(integer) from public, anon, authenticated;
revoke all on function public.sorgu_gorev_bitir(bigint, text, integer, text) from public, anon, authenticated;
revoke all on function public.sorgu_isi_sayac() from public, anon, authenticated;
grant execute on function public.sorgu_gorev_al(integer), public.sorgu_gorev_bitir(bigint, text, integer, text) to service_role;

-- ---------------------------------------------------------------- canlı ilerleme (Realtime)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'sorgu_isi') then
    execute 'alter publication supabase_realtime add table public.sorgu_isi';
  end if;
end $$;

-- ---------------------------------------------------------------- zamanlayıcı
-- Her dakika: bekleyen görev varsa işleyiciyi çağır (yoksa hiçbir istek atılmaz)
select cron.unschedule('toplu-sorgu-isle') where exists (select 1 from cron.job where jobname = 'toplu-sorgu-isle');
select cron.schedule('toplu-sorgu-isle', '* * * * *', $$
  select public.zamanli_cagir('topluSorguIsle')
  where exists (select 1 from public.sorgu_gorevi g join public.sorgu_isi i on i.id = g.is_id
                where i.durum in ('bekliyor', 'calisiyor') and g.durum in ('bekliyor', 'calisiyor'))
$$);
