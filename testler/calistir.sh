#!/usr/bin/env bash
# Yerel testler: şema + müşteri kapsamı yetkileri + veri katmanı.
# Gerekenler: PostgreSQL 15+ (PGHOST/PGPORT ile), Node 20+
#   PGHOST=/tmp PGPORT=5433 bash testler/calistir.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="psql -U ${PGUSER:-postgres} -h ${PGHOST:-/tmp} -p ${PGPORT:-5433}"
$DB -qc "drop database if exists vergitakip" -c "create database vergitakip"
$DB -d vergitakip -q -v ON_ERROR_STOP=1 \
  -f testler/supabase-stub.sql \
  -f supabase/migrations/20261212000001_sema.sql \
  -f testler/cron-stub.sql \
  -f supabase/migrations/20261212000002_kimlik.sql \
  -f supabase/migrations/20261212000003_yetkiler.sql \
  -f supabase/migrations/20261212000004_musteri_kapsami.sql \
  -f <(sed -e '/^create extension if not exists pg_net/d' -e '/^create extension if not exists pg_cron/d' supabase/migrations/20261212000005_zamanlanmis_gorevler.sql) \
  -f supabase/migrations/20261212000006_proje_url.sql \
  -f supabase/migrations/20261212000007_guvenlik.sql \
  -f supabase/migrations/20261212000008_search_path.sql \
  -f supabase/migrations/20261214000009_toplu_sorgu.sql >/dev/null
# Kullanıcılar: yönetici, muhasebeci, iki müşteri (yeni kayıt varsayılanı client)
$DB -d vergitakip -qc "insert into auth.users(id,email) values
  ('11111111-1111-1111-1111-111111111111','admin@vergi.test'),
  ('22222222-2222-2222-2222-222222222222','muhasebe@vergi.test'),
  ('33333333-3333-3333-3333-333333333333','musteri1@vergi.test'),
  ('44444444-4444-4444-4444-444444444444','musteri2@vergi.test');
  update app_user set role='admin' where email='admin@vergi.test';
  update app_user set role='accountant' where email='muhasebe@vergi.test';"
echo "== Veri katmanı ve yetkiler"; node testler/test-yetkiler.mjs
echo "== Güvenlik sıkılaştırması"; $DB -d vergitakip -v ON_ERROR_STOP=1 -q -f testler/test-guvenlik.sql
echo "== Toplu sorgulama"; $DB -d vergitakip -v ON_ERROR_STOP=1 -q -f testler/test-toplu-sorgu.sql
