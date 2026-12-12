-- Müşteri kapsamı (sistem herkese açık; yeni hesaplar "client" rolüyle açılır)
--
--   admin       → her şey
--   accountant  → AMWAL ekibi: Base44'teki yetkiler aynen (tüm şirketler)
--   client      → sistemin tüm sayfalarını kullanır ama YALNIZCA kendi eklediği şirketleri
--                 (created_by_id) veya client_users listesinde olduğu şirketleri ve bunlara bağlı
--                 kayıtları görür. Haklar: muhasebecinin hakları, kendi şirketleriyle sınırlı.
--   Referans tabloları (vergi ayarları, kurallar, takvim, SGK oranları): herkes okur, yalnızca admin yazar.
--   Settings: herkes okur; admin ve muhasebeci yazar (Base44'te kuralsızdı, müşteriler de yazabiliyordu).

-- ---------------------------------------------------------------- yardımcılar
create or replace function public.ic_ekip() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.kullanici_rolu() in ('admin', 'accountant'), false)
$$;

-- Oturumdaki kullanıcı bu şirkete erişebilir mi?
create or replace function public.sirket_erisimi(sirket text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ic_ekip() or (
    sirket is not null and public.aktif_kullanici() and exists (
      select 1 from public.company c
      where c.id = sirket
        and (c.created_by_id = public.kullanici_id()
             or coalesce(c.client_users, '[]'::jsonb) ? public.kullanici_id())
    )
  )
$$;

-- Şirkete bağlı bir kayıt: şirketi erişilebilir olmalı; şirketsiz kayıt (henüz atanmamış yükleme) yalnızca yükleyene görünür
create or replace function public.kayit_erisimi(sirket text, olusturan text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ic_ekip()
      or (public.aktif_kullanici() and (
            (sirket is null and olusturan = public.kullanici_id())
         or (sirket is not null and public.sirket_erisimi(sirket))))
$$;

grant execute on function public.ic_ekip(), public.sirket_erisimi(text), public.kayit_erisimi(text, text) to authenticated, service_role;

-- ---------------------------------------------------------------- eski (Base44'ten üretilen) politikaları kaldır
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('company','company_workplace','company_document','document','document_line','audit_finding',
                        'edit_log','employee','extracted_data','rent_contract','task','tax_document','tax_obligation',
                        'trial_balance','settings','mizan_balance_rule','report_setting','rule_definition','sgk_rate',
                        'tax_calendar','tax_setting','tesvik_rule')
      and policyname not like '%\_admin' escape '\'
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------- şirketler
-- Not: şirket tablosunun kendi kuralları satırın kolonlarına bakar (sirket_erisimi() aynı tabloyu sorguladığından
-- ekleme sırasında yeni satırı göremez).
create or replace function public.sirket_satiri_erisimi(olusturan text, musteriler jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ic_ekip() or (public.aktif_kullanici() and (
    olusturan = public.kullanici_id() or coalesce(musteriler, '[]'::jsonb) ? public.kullanici_id()))
$$;
grant execute on function public.sirket_satiri_erisimi(text, jsonb) to authenticated, service_role;

create policy company_okuma on public.company for select to authenticated using (public.sirket_satiri_erisimi(created_by_id, client_users));
create policy company_ekleme on public.company for insert to authenticated with check (public.aktif_kullanici());
create policy company_guncelleme on public.company for update to authenticated
  using (public.sirket_satiri_erisimi(created_by_id, client_users)) with check (public.sirket_satiri_erisimi(created_by_id, client_users));
-- Müşteri yalnızca kendi eklediği şirketi silebilir (client_users ile paylaşılanı değil)
create policy company_silme on public.company for delete to authenticated
  using (public.ic_ekip() or (public.aktif_kullanici() and created_by_id = public.kullanici_id()));

-- Müşteri şirketin sahibini değiştiremez, başkası adına şirket açamaz, kendini muhasebeci olarak atayamaz
create or replace function public.company_sahip_koruma() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.ic_ekip() then return new; end if;
  if tg_op = 'INSERT' then
    select id, email into new.created_by_id, new.created_by from public.app_user where auth_id = auth.uid();
    new.assigned_accountant := null;
  else
    if new.created_by_id is distinct from old.created_by_id or new.created_by is distinct from old.created_by
       or new.assigned_accountant is distinct from old.assigned_accountant then
      raise exception 'Bu alanları değiştirme yetkiniz yok';
    end if;
  end if;
  return new;
end $$;
create trigger company_sahip_koruma before insert or update on public.company
  for each row execute function public.company_sahip_koruma();

-- Diğer tablolarda da müşteri created_by alanlarını taklit edemez
create or replace function public.olusturan_zorla() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.ic_ekip() then return new; end if;
  if tg_op = 'INSERT' then
    select id, email into new.created_by_id, new.created_by from public.app_user where auth_id = auth.uid();
  elsif new.created_by_id is distinct from old.created_by_id or new.created_by is distinct from old.created_by then
    raise exception 'Bu alanları değiştirme yetkiniz yok';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------- şirkete bağlı tablolar
-- Haklar Base44'teki muhasebeci haklarıyla aynı; silme Base44'te admin'e özelse yine öyle kalır.
do $$
declare
  t record;
begin
  for t in select * from (values
      -- tablo,               şirket kolonu,  muhasebeci silebilir mi
      ('company_workplace',   'company_id',   false),
      ('company_document',    'company',      false),
      ('document',            'company',      false),
      ('document_line',       'company',      false),
      ('audit_finding',       'company',      true),
      ('edit_log',            'company',      false),
      ('employee',            'company',      false),
      ('extracted_data',      'company',      false),
      ('rent_contract',       'company',      true),
      ('task',                'company',      false),
      ('tax_document',        'company',      false),
      ('tax_obligation',      'company',      false),
      ('trial_balance',       'company',      false)
    ) as v(tablo, kolon, silme)
  loop
    execute format('create policy %I on public.%I for select to authenticated using (public.kayit_erisimi(%I, created_by_id))',
                   t.tablo || '_okuma', t.tablo, t.kolon);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.kayit_erisimi(%I, coalesce(created_by_id, public.kullanici_id())))',
                   t.tablo || '_ekleme', t.tablo, t.kolon);
    execute format('create policy %I on public.%I for update to authenticated using (public.kayit_erisimi(%I, created_by_id)) with check (public.kayit_erisimi(%I, created_by_id))',
                   t.tablo || '_guncelleme', t.tablo, t.kolon, t.kolon);
    if t.silme then
      execute format('create policy %I on public.%I for delete to authenticated using (public.kayit_erisimi(%I, created_by_id))',
                     t.tablo || '_silme', t.tablo, t.kolon);
    end if;
    execute format('create index if not exists %I on public.%I (%I)', t.tablo || '_' || t.kolon || '_idx', t.tablo, t.kolon);
    execute format('create index if not exists %I on public.%I (created_by_id)', t.tablo || '_created_by_id_idx', t.tablo);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.olusturan_zorla()',
                   t.tablo || '_olusturan_zorla', t.tablo);
  end loop;
end $$;

-- Düzenleme günlüğü: yalnızca admin değiştirir (Base44'teki gibi), ama kayıt ekleme yukarıdaki kurala tabi
drop policy edit_log_guncelleme on public.edit_log;

create index if not exists company_created_by_id_idx on public.company (created_by_id);
create index if not exists tax_document_period_idx on public.tax_document (company, period_year, period_month);
create index if not exists document_line_document_idx on public.document_line (document);
create index if not exists extracted_data_document_idx on public.extracted_data (document);
create index if not exists audit_finding_document_idx on public.audit_finding (document);

-- ---------------------------------------------------------------- ayarlar ve referans tabloları
create policy settings_okuma on public.settings for select to authenticated using (public.aktif_kullanici());
create policy settings_yazma on public.settings for all to authenticated using (public.ic_ekip()) with check (public.ic_ekip());

do $$
declare t text;
begin
  foreach t in array array['mizan_balance_rule','report_setting','rule_definition','sgk_rate','tax_calendar','tax_setting','tesvik_rule']
  loop
    execute format('create policy %I on public.%I for select to authenticated using (public.aktif_kullanici())', t || '_okuma', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- kullanıcılar
-- Herkese açık sistemde müşteriler birbirinin e-postasını görmemeli:
-- ekip herkesi görür; müşteri kendini ve AMWAL ekibini (atanan muhasebecinin adı için) görür.
drop policy app_user_okuma on public.app_user;
create policy app_user_okuma on public.app_user for select to authenticated using (
  auth_id = auth.uid() or public.ic_ekip() or (public.aktif_kullanici() and role in ('admin', 'accountant'))
);

-- ---------------------------------------------------------------- dosyalar
-- Yükleyen kendi dosyasını, ekip tüm dosyaları okur. Silme yalnızca admin.
-- Ekibin bir müşteri şirketi için yüklediği dosyayı müşteri de açabilsin: dosya, erişebildiği bir kayda bağlıysa okunur.
create or replace function public.dosya_erisimi(yol text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ic_ekip() or exists (
    select 1 from (
      select company, created_by_id from public.tax_document     where file_uri = 'ozel/' || yol
      union all select company, created_by_id from public.document         where file_uri = 'ozel/' || yol
      union all select company, created_by_id from public.trial_balance    where file_uri = 'ozel/' || yol
      union all select company, created_by_id from public.company_document where file_uri = 'ozel/' || yol
      union all select company, created_by_id from public.tax_obligation   where payment_file_uri = 'ozel/' || yol
    ) k where public.kayit_erisimi(k.company, k.created_by_id)
  )
$$;
grant execute on function public.dosya_erisimi(text) to authenticated;
create index if not exists tax_document_file_uri_idx on public.tax_document (file_uri);
create index if not exists document_file_uri_idx on public.document (file_uri);

create policy ozel_okuma on storage.objects for select to authenticated
  using (bucket_id = 'ozel' and (owner = auth.uid() or public.dosya_erisimi(name)));
create policy ozel_yukleme on storage.objects for insert to authenticated
  with check (bucket_id = 'ozel' and public.aktif_kullanici());
create policy ozel_silme on storage.objects for delete to authenticated
  using (bucket_id = 'ozel' and public.kullanici_rolu() = 'admin');
