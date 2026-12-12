#!/usr/bin/env python3
"""
sema/varliklar/*.jsonc  ->  supabase/migrations/*_sema.sql  +  src/api/varliklar.json  +  supabase/functions/_shared/varliklar.json

Varlık (entity) tanımlarından PostgreSQL tablolarını, indeksleri ve RLS politikalarını üretir.
Çalıştırma:  python3 scripts/sema-uret.py
"""
import json, glob, os, re, sys

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENT_DIR = os.path.join(KOK, "sema", "varliklar")
MIG = os.path.join(KOK, "supabase", "migrations", "20261212000001_sema.sql")
META_OUT = [os.path.join(KOK, "src", "api", "varliklar.json"),
            os.path.join(KOK, "supabase", "functions", "_shared", "varliklar.json")]

SISTEM_ALANLARI = {"id", "created_date", "updated_date", "created_by", "created_by_id", "_extra"}


def tablo_adi(ad: str) -> str:
    """Sirket -> sirket, YevmiyeSatiri -> yevmiye_satiri, EFaturaBilgi -> e_fatura_bilgi"""
    s = re.sub(r"(?<=[a-z0-9])([A-Z])", r"_\1", ad)
    s = re.sub(r"(?<=[A-Z])([A-Z][a-z])", r"_\1", s)
    return s.lower()


def kolon_tipi(tanim: dict) -> str:
    t = tanim.get("type")
    if isinstance(t, list):
        t = next((x for x in t if x != "null"), "string")
    if t == "number" or t == "integer":
        return "numeric"
    if t == "boolean":
        return "boolean"
    if t in ("array", "object"):
        return "jsonb"
    return "text"


def q(ident: str) -> str:
    return '"' + ident.replace('"', '""') + '"'


def lit(v) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    if isinstance(v, (list, dict)):
        return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    return "'" + str(v).replace("'", "''") + "'"


def kosul_sql(kural):
    """Base44 RLS kuralını SQL ifadesine çevirir. None = politika yok (yalnızca sunucu)."""
    if kural is False:
        return None
    if kural is True or kural == {}:
        return "public.aktif_kullanici()"
    if isinstance(kural, dict):
        if "$or" in kural:
            parcalar = [kosul_sql(k) for k in kural["$or"]]
            parcalar = [p for p in parcalar if p]
            roller = []
            digerleri = []
            for k in kural["$or"]:
                uc = k.get("user_condition") if isinstance(k, dict) else None
                if uc and set(uc) == {"role"} and isinstance(uc["role"], str):
                    roller.append(uc["role"])
                else:
                    digerleri.append(kosul_sql(k))
            ifadeler = []
            if roller:
                ifadeler.append("public.kullanici_rolu() in (" + ", ".join(lit(r) for r in roller) + ")")
            ifadeler += [d for d in digerleri if d]
            return "(" + " or ".join(ifadeler) + ")" if ifadeler else None
        if set(kural) == {"user_condition"}:
            uc = kural["user_condition"]
            if set(uc) == {"role"} and isinstance(uc["role"], str):
                return f"public.kullanici_rolu() = {lit(uc['role'])}"
        if kural == {"created_by_id": "{{user.id}}"}:
            return "created_by_id = public.kullanici_id()"
        if len(kural) == 1:
            (anahtar, deger), = kural.items()
            if anahtar.startswith("data.") and deger == "{{user.id}}":
                return f"{q(anahtar[5:])} = public.kullanici_id()"
            if anahtar.startswith("data.") and deger == "{{user.email}}":
                return f"lower({q(anahtar[5:])}) = public.kullanici_eposta()"
    raise SystemExit(f"Desteklenmeyen RLS kuralı: {json.dumps(kural, ensure_ascii=False)}")


def main():
    dosyalar = sorted(glob.glob(os.path.join(ENT_DIR, "*.jsonc")))
    meta = {}
    sql = [
        "-- Vergi Takip — otomatik üretildi: scripts/sema-uret.py",
        "-- Elle düzenlemeyin; sema/varliklar/*.jsonc değiştirip betiği yeniden çalıştırın.",
        "",
        "create extension if not exists pgcrypto;",
        "",
        "-- ---------------------------------------------------------------- kullanıcılar",
        "create table if not exists public.app_user (",
        "  id text primary key default gen_random_uuid()::text,",
        "  auth_id uuid unique references auth.users(id) on delete set null,",
        "  email text unique not null,",
        "  full_name text,",
        "  disabled boolean not null default false,",
        "  aktif boolean not null default true,",
        "  created_date timestamptz not null default now(),",
        "  updated_date timestamptz not null default now(),",
        "  _extra jsonb not null default '{}'::jsonb",
        ");",
        "",
    ]

    user_tanim = None
    for f in dosyalar:
        d = json.load(open(f, encoding="utf-8"))
        if d["name"] == "User":
            user_tanim = d
    # User özel alanları
    user_kolonlar = {"email": "text", "full_name": "text", "disabled": "boolean"}
    for alan, t in user_tanim["properties"].items():
        tip = kolon_tipi(t)
        user_kolonlar[alan] = tip
        varsayilan = f" default {lit(t['default'])}" if "default" in t else ""
        sql.append(f"alter table public.app_user add column if not exists {q(alan)} {tip}{varsayilan};")
    sql += [
        "",
        "-- Oturumdaki kullanıcının app_user kaydı ve rolü (RLS içinde kullanılır)",
        "create or replace function public.kullanici_rolu() returns text",
        "language sql stable security definer set search_path = public as $$",
        "  select role from public.app_user where auth_id = auth.uid() and not disabled and coalesce(aktif, true) limit 1",
        "$$;",
        "",
        "create or replace function public.aktif_kullanici() returns boolean",
        "language sql stable security definer set search_path = public as $$",
        "  select exists(select 1 from public.app_user where auth_id = auth.uid() and not disabled and coalesce(aktif, true))",
        "$$;",
        "",
        "create or replace function public.kullanici_eposta() returns text",
        "language sql stable security definer set search_path = public as $$",
        "  select lower(email) from public.app_user where auth_id = auth.uid() limit 1",
        "$$;",
        "",
        "create or replace function public.kullanici_id() returns text",
        "language sql stable security definer set search_path = public as $$",
        "  select id from public.app_user where auth_id = auth.uid() limit 1",
        "$$;",
        "",
        "-- updated_date otomatik",
        "create or replace function public.guncelleme_zamani() returns trigger",
        "language plpgsql as $$ begin new.updated_date := now(); return new; end $$;",
        "",
        "-- created_by / created_by_id otomatik (istemci göndermezse)",
        "create or replace function public.olusturan_ata() returns trigger",
        "language plpgsql security definer set search_path = public as $$",
        "declare u record;",
        "begin",
        "  if new.created_by is null or new.created_by_id is null then",
        "    select id, email into u from public.app_user where auth_id = auth.uid() limit 1;",
        "    if found then",
        "      new.created_by := coalesce(new.created_by, u.email);",
        "      new.created_by_id := coalesce(new.created_by_id, u.id);",
        "    end if;",
        "  end if;",
        "  return new;",
        "end $$;",
        "",
        "create trigger app_user_guncelleme before update on public.app_user",
        "  for each row execute function public.guncelleme_zamani();",
        "",
        "alter table public.app_user enable row level security;",
        "create policy app_user_okuma on public.app_user for select to authenticated using (public.aktif_kullanici() or auth_id = auth.uid());",
        "-- Kullanıcı yalnızca kendi kaydını günceller; rol/aktif/disabled değişikliği tetikleyici ile engellenir",
        "create policy app_user_kendi on public.app_user for update to authenticated using (auth_id = auth.uid()) with check (auth_id = auth.uid());",
        "create policy app_user_yonetim on public.app_user for all to authenticated",
        "  using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');",
        "",
        "create or replace function public.app_user_koruma() returns trigger",
        "language plpgsql security definer set search_path = public as $$",
        "begin",
        "  -- servis rolü (sunucu fonksiyonları) her şeyi değiştirebilir",
        "  if auth.uid() is null then return new; end if;",
        "  if public.kullanici_rolu() = 'admin' then return new; end if;",
        "  if new.role is distinct from old.role or new.aktif is distinct from old.aktif",
        "     or new.disabled is distinct from old.disabled or new.email is distinct from old.email",
        "     or new.auth_id is distinct from old.auth_id then",
        "    raise exception 'Bu alanları değiştirme yetkiniz yok';",
        "  end if;",
        "  return new;",
        "end $$;",
        "create trigger app_user_koruma before update on public.app_user",
        "  for each row execute function public.app_user_koruma();",
        "",
    ]
    meta["User"] = {"tablo": "app_user", "kolonlar": user_kolonlar}

    for f in dosyalar:
        d = json.load(open(f, encoding="utf-8"))
        ad = d["name"]
        if ad == "User":
            continue
        tablo = tablo_adi(ad)
        kolonlar = {}
        satirlar = [
            "  id text primary key default gen_random_uuid()::text",
            "  created_date timestamptz not null default now()",
            "  updated_date timestamptz not null default now()",
            "  created_by text",
            "  created_by_id text",
        ]
        for alan, t in d["properties"].items():
            if alan in SISTEM_ALANLARI:
                continue
            tip = kolon_tipi(t)
            kolonlar[alan] = tip
            varsayilan = ""
            if "default" in t and t["default"] is not None:
                varsayilan = f" default {lit(t['default'])}"
            satirlar.append(f"  {q(alan)} {tip}{varsayilan}")
        satirlar.append("  _extra jsonb not null default '{}'::jsonb")
        sql.append(f"-- ---------------------------------------------------------------- {ad}")
        sql.append(f"create table if not exists public.{q(tablo)} (")
        sql.append(",\n".join(satirlar))
        sql.append(");")
        sql.append(f"comment on table public.{q(tablo)} is {lit('Base44 varlığı: ' + ad)};")
        # indeksler
        idx = ["created_date", "updated_date"]
        for alan in kolonlar:
            if alan.endswith("_id") or alan in ("durum", "tarih", "donem", "yil", "ay", "rol", "modul", "anahtar", "hesap_kodu", "sirket_id", "vade_tarihi"):
                if kolonlar[alan] != "jsonb":
                    idx.append(alan)
        for alan in dict.fromkeys(idx):
            sql.append(f"create index if not exists {q(tablo + '_' + alan + '_idx')} on public.{q(tablo)} ({q(alan)});")
        sql.append(f"create trigger {q(tablo + '_guncelleme')} before update on public.{q(tablo)} for each row execute function public.guncelleme_zamani();")
        sql.append(f"create trigger {q(tablo + '_olusturan')} before insert on public.{q(tablo)} for each row execute function public.olusturan_ata();")
        # RLS
        sql.append(f"alter table public.{q(tablo)} enable row level security;")
        # admin her tabloda tam yetkili (Base44'te admin rolü RLS'e takılmaz; izinKontrol.ts de admin'i her zaman onaylar)
        sql.append(f"create policy {q(tablo + '_admin')} on public.{q(tablo)} for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');")
        rls = d.get("rls", {}) or {}
        for islem, pg in (("read", "select"), ("create", "insert"), ("update", "update"), ("delete", "delete")):
            kural = rls.get(islem, {})  # tanımsız = oturum açmış aktif kullanıcı
            ifade = kosul_sql(kural)
            if ifade is None:
                sql.append(f"-- {islem}: yalnızca sunucu fonksiyonları (servis rolü)")
                continue
            pol = q(f"{tablo}_{islem}")
            if pg == "select" or pg == "delete":
                sql.append(f"create policy {pol} on public.{q(tablo)} for {pg} to authenticated using ({ifade});")
            elif pg == "insert":
                sql.append(f"create policy {pol} on public.{q(tablo)} for {pg} to authenticated with check ({ifade});")
            else:
                sql.append(f"create policy {pol} on public.{q(tablo)} for {pg} to authenticated using ({ifade}) with check ({ifade});")
        sql.append("")
        meta[ad] = {"tablo": tablo, "kolonlar": kolonlar}

    sql += [
        "-- ---------------------------------------------------------------- dosya deposu",
        "-- Özel dosyalar (beyannameler, mizanlar, şirket belgeleri): bucket gizli; okuma kuralları 04_musteri_kapsami.sql içinde",
        "insert into storage.buckets (id, name, public) values ('ozel', 'ozel', false) on conflict (id) do nothing;",
        "",
    ]

    os.makedirs(os.path.dirname(MIG), exist_ok=True)
    open(MIG, "w", encoding="utf-8").write("\n".join(sql) + "\n")
    for p in META_OUT:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        json.dump(meta, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(meta)} varlık -> {os.path.relpath(MIG, KOK)}")


if __name__ == "__main__":
    main()
