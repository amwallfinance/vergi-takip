-- Supabase Auth ile app_user eşleştirmesi
-- Yeni bir auth kullanıcısı oluştuğunda (davet kabulü, Google girişi, taşınan kullanıcı):
--   * aynı e-postada app_user varsa (taşınan veya önceden hazırlanmış) auth_id bağlanır,
--   * yoksa "client" (müşteri) rolüyle bir app_user oluşturulur — yalnızca kendi eklediği şirketleri görür.
create or replace function public.auth_kullanici_bagla() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.app_user (email, auth_id, full_name, role)
  values (lower(new.email), new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
          'client')
  on conflict (email) do update set auth_id = excluded.auth_id
    where public.app_user.auth_id is null;
  return new;
end $$;

drop trigger if exists auth_kullanici_bagla on auth.users;
create trigger auth_kullanici_bagla after insert on auth.users
  for each row execute function public.auth_kullanici_bagla();

-- e-postalar küçük harfle saklanır
create or replace function public.eposta_kucuk() returns trigger language plpgsql as $$
begin new.email := lower(new.email); return new; end $$;
create trigger app_user_eposta before insert or update of email on public.app_user
  for each row execute function public.eposta_kucuk();

-- Son giriş zamanı (istemci oturum açınca çağırır)
create or replace function public.giris_kaydet() returns void
language sql security definer set search_path = public as $$
  update public.app_user set _extra = _extra || jsonb_build_object('son_giris', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) where auth_id = auth.uid();
$$;
grant execute on function public.giris_kaydet() to authenticated;
