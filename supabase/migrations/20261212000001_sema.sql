-- Vergi Takip — otomatik üretildi: scripts/sema-uret.py
-- Elle düzenlemeyin; sema/varliklar/*.jsonc değiştirip betiği yeniden çalıştırın.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- kullanıcılar
create table if not exists public.app_user (
  id text primary key default gen_random_uuid()::text,
  auth_id uuid unique references auth.users(id) on delete set null,
  email text unique not null,
  full_name text,
  disabled boolean not null default false,
  aktif boolean not null default true,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  _extra jsonb not null default '{}'::jsonb
);

alter table public.app_user add column if not exists "role" text default 'client';
alter table public.app_user add column if not exists "language" text default 'ar';

-- Oturumdaki kullanıcının app_user kaydı ve rolü (RLS içinde kullanılır)
create or replace function public.kullanici_rolu() returns text
language sql stable security definer set search_path = public as $$
  select role from public.app_user where auth_id = auth.uid() and not disabled and coalesce(aktif, true) limit 1
$$;

create or replace function public.aktif_kullanici() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.app_user where auth_id = auth.uid() and not disabled and coalesce(aktif, true))
$$;

create or replace function public.kullanici_eposta() returns text
language sql stable security definer set search_path = public as $$
  select lower(email) from public.app_user where auth_id = auth.uid() limit 1
$$;

create or replace function public.kullanici_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.app_user where auth_id = auth.uid() limit 1
$$;

-- updated_date otomatik
create or replace function public.guncelleme_zamani() returns trigger
language plpgsql as $$ begin new.updated_date := now(); return new; end $$;

-- created_by / created_by_id otomatik (istemci göndermezse)
create or replace function public.olusturan_ata() returns trigger
language plpgsql security definer set search_path = public as $$
declare u record;
begin
  if new.created_by is null or new.created_by_id is null then
    select id, email into u from public.app_user where auth_id = auth.uid() limit 1;
    if found then
      new.created_by := coalesce(new.created_by, u.email);
      new.created_by_id := coalesce(new.created_by_id, u.id);
    end if;
  end if;
  return new;
end $$;

create trigger app_user_guncelleme before update on public.app_user
  for each row execute function public.guncelleme_zamani();

alter table public.app_user enable row level security;
create policy app_user_okuma on public.app_user for select to authenticated using (public.aktif_kullanici() or auth_id = auth.uid());
-- Kullanıcı yalnızca kendi kaydını günceller; rol/aktif/disabled değişikliği tetikleyici ile engellenir
create policy app_user_kendi on public.app_user for update to authenticated using (auth_id = auth.uid()) with check (auth_id = auth.uid());
create policy app_user_yonetim on public.app_user for all to authenticated
  using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');

create or replace function public.app_user_koruma() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- servis rolü (sunucu fonksiyonları) her şeyi değiştirebilir
  if auth.uid() is null then return new; end if;
  if public.kullanici_rolu() = 'admin' then return new; end if;
  if new.role is distinct from old.role or new.aktif is distinct from old.aktif
     or new.disabled is distinct from old.disabled or new.email is distinct from old.email
     or new.auth_id is distinct from old.auth_id then
    raise exception 'Bu alanları değiştirme yetkiniz yok';
  end if;
  return new;
end $$;
create trigger app_user_koruma before update on public.app_user
  for each row execute function public.app_user_koruma();

-- ---------------------------------------------------------------- AuditFinding
create table if not exists public."audit_finding" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "document" text,
  "company" text,
  "doc_type" text,
  "period_year" numeric,
  "period_month" numeric,
  "rule_code" text,
  "phase" text default 'draft',
  "severity" text default 'warn',
  "title_tr" text,
  "message_tr" text,
  "field_code" text,
  "status" text default 'open',
  "resolution_note" text,
  "resolved_by" text,
  "resolved_at" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."audit_finding" is 'Base44 varlığı: AuditFinding';
create index if not exists "audit_finding_created_date_idx" on public."audit_finding" ("created_date");
create index if not exists "audit_finding_updated_date_idx" on public."audit_finding" ("updated_date");
create trigger "audit_finding_guncelleme" before update on public."audit_finding" for each row execute function public.guncelleme_zamani();
create trigger "audit_finding_olusturan" before insert on public."audit_finding" for each row execute function public.olusturan_ata();
alter table public."audit_finding" enable row level security;
create policy "audit_finding_admin" on public."audit_finding" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "audit_finding_read" on public."audit_finding" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "audit_finding_create" on public."audit_finding" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "audit_finding_update" on public."audit_finding" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "audit_finding_delete" on public."audit_finding" for delete to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));

-- ---------------------------------------------------------------- Company
create table if not exists public."company" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "name" text,
  "vkn" text,
  "tax_office" text,
  "company_type" text default 'kurumlar',
  "sgk_workplace_no" text,
  "muhtasar_period" text default 'monthly',
  "activity_code" text,
  "capital_amount" numeric,
  "partners" jsonb,
  "assigned_accountant" text,
  "client_users" jsonb,
  "status" text default 'active',
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."company" is 'Base44 varlığı: Company';
create index if not exists "company_created_date_idx" on public."company" ("created_date");
create index if not exists "company_updated_date_idx" on public."company" ("updated_date");
create trigger "company_guncelleme" before update on public."company" for each row execute function public.guncelleme_zamani();
create trigger "company_olusturan" before insert on public."company" for each row execute function public.olusturan_ata();
alter table public."company" enable row level security;
create policy "company_admin" on public."company" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "company_read" on public."company" for select to authenticated using (public.aktif_kullanici());
create policy "company_create" on public."company" for insert to authenticated with check (public.aktif_kullanici());
create policy "company_update" on public."company" for update to authenticated using (public.aktif_kullanici()) with check (public.aktif_kullanici());
create policy "company_delete" on public."company" for delete to authenticated using (public.aktif_kullanici());

-- ---------------------------------------------------------------- CompanyDocument
create table if not exists public."company_document" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "title" text,
  "category" text default 'ticaret_sicil',
  "file_uri" text,
  "file_name" text,
  "file_size" numeric,
  "issue_date" text,
  "expiry_date" text,
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."company_document" is 'Base44 varlığı: CompanyDocument';
create index if not exists "company_document_created_date_idx" on public."company_document" ("created_date");
create index if not exists "company_document_updated_date_idx" on public."company_document" ("updated_date");
create trigger "company_document_guncelleme" before update on public."company_document" for each row execute function public.guncelleme_zamani();
create trigger "company_document_olusturan" before insert on public."company_document" for each row execute function public.olusturan_ata();
alter table public."company_document" enable row level security;
create policy "company_document_admin" on public."company_document" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "company_document_read" on public."company_document" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "company_document_create" on public."company_document" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "company_document_update" on public."company_document" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "company_document_delete" on public."company_document" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- CompanyWorkplace
create table if not exists public."company_workplace" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company_id" text,
  "sicil_no_raw" text,
  "sicil_no_digits" text,
  "unvan" text,
  "sgm" text,
  "address" text,
  "active" boolean default true,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."company_workplace" is 'Base44 varlığı: CompanyWorkplace';
create index if not exists "company_workplace_created_date_idx" on public."company_workplace" ("created_date");
create index if not exists "company_workplace_updated_date_idx" on public."company_workplace" ("updated_date");
create index if not exists "company_workplace_company_id_idx" on public."company_workplace" ("company_id");
create trigger "company_workplace_guncelleme" before update on public."company_workplace" for each row execute function public.guncelleme_zamani();
create trigger "company_workplace_olusturan" before insert on public."company_workplace" for each row execute function public.olusturan_ata();
alter table public."company_workplace" enable row level security;
create policy "company_workplace_admin" on public."company_workplace" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "company_workplace_read" on public."company_workplace" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "company_workplace_create" on public."company_workplace" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "company_workplace_update" on public."company_workplace" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "company_workplace_delete" on public."company_workplace" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- Document
create table if not exists public."document" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "doc_type" text default 'other',
  "doc_date" text,
  "period_month" numeric,
  "period_year" numeric,
  "doc_number" text,
  "counterparty_name" text,
  "counterparty_vkn" text,
  "net_amount" numeric,
  "kdv_rate" numeric,
  "kdv_amount" numeric,
  "stopaj_amount" numeric,
  "total_amount" numeric,
  "extra_fields" jsonb,
  "declaration_fields" jsonb,
  "line_items" jsonb,
  "file_uri" text,
  "file_name" text,
  "file_hash" text,
  "status" text default 'uploaded',
  "confidence" numeric,
  "extraction_notes" text,
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."document" is 'Base44 varlığı: Document';
create index if not exists "document_created_date_idx" on public."document" ("created_date");
create index if not exists "document_updated_date_idx" on public."document" ("updated_date");
create trigger "document_guncelleme" before update on public."document" for each row execute function public.guncelleme_zamani();
create trigger "document_olusturan" before insert on public."document" for each row execute function public.olusturan_ata();
alter table public."document" enable row level security;
create policy "document_admin" on public."document" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "document_read" on public."document" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "document_create" on public."document" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "document_update" on public."document" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "document_delete" on public."document" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- DocumentLine
create table if not exists public."document_line" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "document" text,
  "company" text,
  "doc_type" text,
  "line_type" text default 'line',
  "index" numeric,
  "page" numeric,
  "raw_text" text,
  "confidence" numeric,
  "values" jsonb,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."document_line" is 'Base44 varlığı: DocumentLine';
create index if not exists "document_line_created_date_idx" on public."document_line" ("created_date");
create index if not exists "document_line_updated_date_idx" on public."document_line" ("updated_date");
create trigger "document_line_guncelleme" before update on public."document_line" for each row execute function public.guncelleme_zamani();
create trigger "document_line_olusturan" before insert on public."document_line" for each row execute function public.olusturan_ata();
alter table public."document_line" enable row level security;
create policy "document_line_admin" on public."document_line" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "document_line_read" on public."document_line" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "document_line_create" on public."document_line" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "document_line_update" on public."document_line" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "document_line_delete" on public."document_line" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- EditLog
create table if not exists public."edit_log" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "document" text,
  "company" text,
  "field_code" text,
  "field_label" text,
  "old_value" text,
  "new_value" text,
  "reason" text,
  "user_id" text,
  "user_email" text,
  "edited_at" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."edit_log" is 'Base44 varlığı: EditLog';
create index if not exists "edit_log_created_date_idx" on public."edit_log" ("created_date");
create index if not exists "edit_log_updated_date_idx" on public."edit_log" ("updated_date");
create index if not exists "edit_log_user_id_idx" on public."edit_log" ("user_id");
create trigger "edit_log_guncelleme" before update on public."edit_log" for each row execute function public.guncelleme_zamani();
create trigger "edit_log_olusturan" before insert on public."edit_log" for each row execute function public.olusturan_ata();
alter table public."edit_log" enable row level security;
create policy "edit_log_admin" on public."edit_log" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "edit_log_read" on public."edit_log" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "edit_log_create" on public."edit_log" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "edit_log_update" on public."edit_log" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "edit_log_delete" on public."edit_log" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- Employee
create table if not exists public."employee" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "full_name" text,
  "tckn" text,
  "position" text,
  "hire_date" text,
  "gross_salary" numeric,
  "income_tax_rate" numeric default 15,
  "stamp_tax_rate" numeric default 0.759,
  "incentive_5510" boolean default false,
  "work_permit_expiry" text,
  "status" text default 'active',
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."employee" is 'Base44 varlığı: Employee';
create index if not exists "employee_created_date_idx" on public."employee" ("created_date");
create index if not exists "employee_updated_date_idx" on public."employee" ("updated_date");
create trigger "employee_guncelleme" before update on public."employee" for each row execute function public.guncelleme_zamani();
create trigger "employee_olusturan" before insert on public."employee" for each row execute function public.olusturan_ata();
alter table public."employee" enable row level security;
create policy "employee_admin" on public."employee" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "employee_read" on public."employee" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "employee_create" on public."employee" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "employee_update" on public."employee" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "employee_delete" on public."employee" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- ExtractedData
create table if not exists public."extracted_data" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "document" text,
  "company" text,
  "doc_type" text,
  "period_year" numeric,
  "period_month" numeric,
  "version" numeric default 1,
  "fields" jsonb,
  "confidence" numeric,
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."extracted_data" is 'Base44 varlığı: ExtractedData';
create index if not exists "extracted_data_created_date_idx" on public."extracted_data" ("created_date");
create index if not exists "extracted_data_updated_date_idx" on public."extracted_data" ("updated_date");
create trigger "extracted_data_guncelleme" before update on public."extracted_data" for each row execute function public.guncelleme_zamani();
create trigger "extracted_data_olusturan" before insert on public."extracted_data" for each row execute function public.olusturan_ata();
alter table public."extracted_data" enable row level security;
create policy "extracted_data_admin" on public."extracted_data" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "extracted_data_read" on public."extracted_data" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "extracted_data_create" on public."extracted_data" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "extracted_data_update" on public."extracted_data" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "extracted_data_delete" on public."extracted_data" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- MizanBalanceRule
create table if not exists public."mizan_balance_rule" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "code" text,
  "account" text,
  "label_tr" text,
  "expected_side" text default 'debit',
  "note_tr" text,
  "active" boolean default true,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."mizan_balance_rule" is 'Base44 varlığı: MizanBalanceRule';
create index if not exists "mizan_balance_rule_created_date_idx" on public."mizan_balance_rule" ("created_date");
create index if not exists "mizan_balance_rule_updated_date_idx" on public."mizan_balance_rule" ("updated_date");
create trigger "mizan_balance_rule_guncelleme" before update on public."mizan_balance_rule" for each row execute function public.guncelleme_zamani();
create trigger "mizan_balance_rule_olusturan" before insert on public."mizan_balance_rule" for each row execute function public.olusturan_ata();
alter table public."mizan_balance_rule" enable row level security;
create policy "mizan_balance_rule_admin" on public."mizan_balance_rule" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "mizan_balance_rule_read" on public."mizan_balance_rule" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "mizan_balance_rule_create" on public."mizan_balance_rule" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "mizan_balance_rule_update" on public."mizan_balance_rule" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "mizan_balance_rule_delete" on public."mizan_balance_rule" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- RentContract
create table if not exists public."rent_contract" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "landlord_name" text,
  "landlord_type" text,
  "monthly_rent_amount" numeric,
  "payment_frequency" text default 'monthly',
  "declaration_frequency" text default 'monthly',
  "subject_to_stopaj" boolean,
  "subject_to_kdv" boolean,
  "start_date" text,
  "end_date" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."rent_contract" is 'Base44 varlığı: RentContract';
create index if not exists "rent_contract_created_date_idx" on public."rent_contract" ("created_date");
create index if not exists "rent_contract_updated_date_idx" on public."rent_contract" ("updated_date");
create trigger "rent_contract_guncelleme" before update on public."rent_contract" for each row execute function public.guncelleme_zamani();
create trigger "rent_contract_olusturan" before insert on public."rent_contract" for each row execute function public.olusturan_ata();
alter table public."rent_contract" enable row level security;
create policy "rent_contract_admin" on public."rent_contract" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "rent_contract_read" on public."rent_contract" for select to authenticated using (public.aktif_kullanici());
create policy "rent_contract_create" on public."rent_contract" for insert to authenticated with check (public.aktif_kullanici());
create policy "rent_contract_update" on public."rent_contract" for update to authenticated using (public.aktif_kullanici()) with check (public.aktif_kullanici());
create policy "rent_contract_delete" on public."rent_contract" for delete to authenticated using (public.aktif_kullanici());

-- ---------------------------------------------------------------- ReportSetting
create table if not exists public."report_setting" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "key" text,
  "value" numeric,
  "unit" text default 'count',
  "description_ar" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."report_setting" is 'Base44 varlığı: ReportSetting';
create index if not exists "report_setting_created_date_idx" on public."report_setting" ("created_date");
create index if not exists "report_setting_updated_date_idx" on public."report_setting" ("updated_date");
create trigger "report_setting_guncelleme" before update on public."report_setting" for each row execute function public.guncelleme_zamani();
create trigger "report_setting_olusturan" before insert on public."report_setting" for each row execute function public.olusturan_ata();
alter table public."report_setting" enable row level security;
create policy "report_setting_admin" on public."report_setting" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "report_setting_read" on public."report_setting" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "report_setting_create" on public."report_setting" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "report_setting_update" on public."report_setting" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "report_setting_delete" on public."report_setting" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- RuleDefinition
create table if not exists public."rule_definition" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "code" text,
  "doc_type" text,
  "phase" text default 'draft',
  "severity" text default 'warn',
  "title_tr" text,
  "description_tr" text,
  "active" boolean default true,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."rule_definition" is 'Base44 varlığı: RuleDefinition';
create index if not exists "rule_definition_created_date_idx" on public."rule_definition" ("created_date");
create index if not exists "rule_definition_updated_date_idx" on public."rule_definition" ("updated_date");
create trigger "rule_definition_guncelleme" before update on public."rule_definition" for each row execute function public.guncelleme_zamani();
create trigger "rule_definition_olusturan" before insert on public."rule_definition" for each row execute function public.olusturan_ata();
alter table public."rule_definition" enable row level security;
create policy "rule_definition_admin" on public."rule_definition" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "rule_definition_read" on public."rule_definition" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "rule_definition_create" on public."rule_definition" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "rule_definition_update" on public."rule_definition" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "rule_definition_delete" on public."rule_definition" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- Settings
create table if not exists public."settings" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "kdv_rates" jsonb default '[1, 10, 20]'::jsonb,
  "corporate_tax_rate" numeric default 25,
  "domestic_min_corp_tax" numeric default 10,
  "gkv_rate_sahis" numeric default 15,
  "rent_stopaj_rate" numeric default 20,
  "sgk_short_term" numeric default 2.25,
  "sgk_myo" numeric default 21,
  "sgk_gss" numeric default 12.5,
  "sgk_unemployment" numeric default 3,
  "employee_share" numeric default 15,
  "sgk_5510_incentive" numeric default 2,
  "tolerance" numeric default 1,
  "work_permit_alert_days" jsonb default '[60, 30]'::jsonb,
  "deadline_kdv" numeric default 28,
  "deadline_muhtasar" numeric default 26,
  "deadline_sgk" text default 'last day of following month',
  "deadline_gkv" text default '17th of second month after quarter',
  "deadline_kurumlar" text default '30 April',
  "deadline_gelir" text default '31 March',
  "threshold_green" numeric default 90,
  "threshold_yellow" numeric default 70,
  "threshold_red" numeric default 70,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."settings" is 'Base44 varlığı: Settings';
create index if not exists "settings_created_date_idx" on public."settings" ("created_date");
create index if not exists "settings_updated_date_idx" on public."settings" ("updated_date");
create trigger "settings_guncelleme" before update on public."settings" for each row execute function public.guncelleme_zamani();
create trigger "settings_olusturan" before insert on public."settings" for each row execute function public.olusturan_ata();
alter table public."settings" enable row level security;
create policy "settings_admin" on public."settings" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "settings_read" on public."settings" for select to authenticated using (public.aktif_kullanici());
create policy "settings_create" on public."settings" for insert to authenticated with check (public.aktif_kullanici());
create policy "settings_update" on public."settings" for update to authenticated using (public.aktif_kullanici()) with check (public.aktif_kullanici());
create policy "settings_delete" on public."settings" for delete to authenticated using (public.aktif_kullanici());

-- ---------------------------------------------------------------- SgkRate
create table if not exists public."sgk_rate" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "employee_pct" numeric,
  "employee_unemployment_pct" numeric,
  "employer_pct" numeric,
  "employer_unemployment_pct" numeric,
  "valid_from" text,
  "valid_to" text,
  "note" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."sgk_rate" is 'Base44 varlığı: SgkRate';
create index if not exists "sgk_rate_created_date_idx" on public."sgk_rate" ("created_date");
create index if not exists "sgk_rate_updated_date_idx" on public."sgk_rate" ("updated_date");
create trigger "sgk_rate_guncelleme" before update on public."sgk_rate" for each row execute function public.guncelleme_zamani();
create trigger "sgk_rate_olusturan" before insert on public."sgk_rate" for each row execute function public.olusturan_ata();
alter table public."sgk_rate" enable row level security;
create policy "sgk_rate_admin" on public."sgk_rate" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "sgk_rate_read" on public."sgk_rate" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "sgk_rate_create" on public."sgk_rate" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "sgk_rate_update" on public."sgk_rate" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "sgk_rate_delete" on public."sgk_rate" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- Subscription
create table if not exists public."subscription" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "user_id" text,
  "user_email" text,
  "plan" text default 'starter',
  "billing_cycle" text default 'monthly',
  "status" text default 'incomplete',
  "amount" numeric,
  "currency" text default 'try',
  "stripe_customer_id" text,
  "stripe_subscription_id" text,
  "current_period_end" text,
  "cancel_at_period_end" boolean default false,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."subscription" is 'Base44 varlığı: Subscription';
create index if not exists "subscription_created_date_idx" on public."subscription" ("created_date");
create index if not exists "subscription_updated_date_idx" on public."subscription" ("updated_date");
create index if not exists "subscription_user_id_idx" on public."subscription" ("user_id");
create index if not exists "subscription_stripe_customer_id_idx" on public."subscription" ("stripe_customer_id");
create index if not exists "subscription_stripe_subscription_id_idx" on public."subscription" ("stripe_subscription_id");
create trigger "subscription_guncelleme" before update on public."subscription" for each row execute function public.guncelleme_zamani();
create trigger "subscription_olusturan" before insert on public."subscription" for each row execute function public.olusturan_ata();
alter table public."subscription" enable row level security;
create policy "subscription_admin" on public."subscription" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "subscription_read" on public."subscription" for select to authenticated using ((public.kullanici_rolu() in ('admin') or "user_id" = public.kullanici_id()));
create policy "subscription_create" on public."subscription" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "subscription_update" on public."subscription" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "subscription_delete" on public."subscription" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- Task
create table if not exists public."task" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "title" text,
  "description" text,
  "company" text,
  "due_date" text,
  "priority" text default 'medium',
  "status" text default 'open',
  "assigned_accountant" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."task" is 'Base44 varlığı: Task';
create index if not exists "task_created_date_idx" on public."task" ("created_date");
create index if not exists "task_updated_date_idx" on public."task" ("updated_date");
create trigger "task_guncelleme" before update on public."task" for each row execute function public.guncelleme_zamani();
create trigger "task_olusturan" before insert on public."task" for each row execute function public.olusturan_ata();
alter table public."task" enable row level security;
create policy "task_admin" on public."task" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "task_read" on public."task" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "task_create" on public."task" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "task_update" on public."task" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "task_delete" on public."task" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- TaxCalendar
create table if not exists public."tax_calendar" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "doc_type" text,
  "title_tr" text,
  "periodicity" text default 'monthly',
  "due_day" numeric,
  "due_month" numeric,
  "offset_months" numeric default 1,
  "valid_from" text,
  "valid_to" text,
  "active" boolean default true,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."tax_calendar" is 'Base44 varlığı: TaxCalendar';
create index if not exists "tax_calendar_created_date_idx" on public."tax_calendar" ("created_date");
create index if not exists "tax_calendar_updated_date_idx" on public."tax_calendar" ("updated_date");
create trigger "tax_calendar_guncelleme" before update on public."tax_calendar" for each row execute function public.guncelleme_zamani();
create trigger "tax_calendar_olusturan" before insert on public."tax_calendar" for each row execute function public.olusturan_ata();
alter table public."tax_calendar" enable row level security;
create policy "tax_calendar_admin" on public."tax_calendar" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tax_calendar_read" on public."tax_calendar" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_calendar_create" on public."tax_calendar" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "tax_calendar_update" on public."tax_calendar" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tax_calendar_delete" on public."tax_calendar" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- TaxDocument
create table if not exists public."tax_document" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "company_vkn" text,
  "company_name" text,
  "doc_type" text default 'UNKNOWN',
  "status" text default 'uploaded',
  "period_year" numeric,
  "period_month" numeric,
  "period_quarter" numeric,
  "bank" text,
  "member_merchant_no" text,
  "card_sales_total" numeric,
  "isyeri_sicil_no" text,
  "sicil_no_digits" text,
  "workplace" text,
  "proposed_company" text,
  "belge_cesidi" text,
  "mahiyet" text,
  "kanun" text,
  "fis_no" text,
  "tahakkuk_no" text,
  "vergi_dairesi" text,
  "ana_vergi_kodu" text,
  "ana_vergi_adi" text,
  "due_date" text,
  "linked_document" text,
  "period_key" text,
  "mizan_basis" text default 'cumulative',
  "mizan_account_count" numeric,
  "is_correction" boolean default false,
  "confidence" numeric,
  "evidence" text,
  "file_uri" text,
  "file_name" text,
  "file_hash" text,
  "file_mime" text,
  "version" numeric default 1,
  "supersedes" text,
  "superseded_by" text,
  "duplicate_of" text,
  "duplicate_action" text default '',
  "extracted_id" text,
  "approved_by" text,
  "approved_at" text,
  "approval_note" text,
  "error" text,
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."tax_document" is 'Base44 varlığı: TaxDocument';
create index if not exists "tax_document_created_date_idx" on public."tax_document" ("created_date");
create index if not exists "tax_document_updated_date_idx" on public."tax_document" ("updated_date");
create index if not exists "tax_document_extracted_id_idx" on public."tax_document" ("extracted_id");
create trigger "tax_document_guncelleme" before update on public."tax_document" for each row execute function public.guncelleme_zamani();
create trigger "tax_document_olusturan" before insert on public."tax_document" for each row execute function public.olusturan_ata();
alter table public."tax_document" enable row level security;
create policy "tax_document_admin" on public."tax_document" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tax_document_read" on public."tax_document" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_document_create" on public."tax_document" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_document_update" on public."tax_document" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_document_delete" on public."tax_document" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- TaxObligation
create table if not exists public."tax_obligation" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "obligation_type" text default 'kdv',
  "period_month" numeric,
  "period_year" numeric,
  "due_date" text,
  "amount_due" numeric,
  "penalty_amount" numeric,
  "paid_amount" numeric,
  "paid_date" text,
  "status" text default 'pending',
  "payment_file_uri" text,
  "payment_file_name" text,
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."tax_obligation" is 'Base44 varlığı: TaxObligation';
create index if not exists "tax_obligation_created_date_idx" on public."tax_obligation" ("created_date");
create index if not exists "tax_obligation_updated_date_idx" on public."tax_obligation" ("updated_date");
create trigger "tax_obligation_guncelleme" before update on public."tax_obligation" for each row execute function public.guncelleme_zamani();
create trigger "tax_obligation_olusturan" before insert on public."tax_obligation" for each row execute function public.olusturan_ata();
alter table public."tax_obligation" enable row level security;
create policy "tax_obligation_admin" on public."tax_obligation" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tax_obligation_read" on public."tax_obligation" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_obligation_create" on public."tax_obligation" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_obligation_update" on public."tax_obligation" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_obligation_delete" on public."tax_obligation" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- TaxSetting
create table if not exists public."tax_setting" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "key" text,
  "label_tr" text,
  "group" text default 'rates',
  "value" numeric,
  "value_text" text,
  "unit" text default 'percent',
  "brackets" jsonb,
  "valid_from" text,
  "valid_to" text,
  "note" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."tax_setting" is 'Base44 varlığı: TaxSetting';
create index if not exists "tax_setting_created_date_idx" on public."tax_setting" ("created_date");
create index if not exists "tax_setting_updated_date_idx" on public."tax_setting" ("updated_date");
create trigger "tax_setting_guncelleme" before update on public."tax_setting" for each row execute function public.guncelleme_zamani();
create trigger "tax_setting_olusturan" before insert on public."tax_setting" for each row execute function public.olusturan_ata();
alter table public."tax_setting" enable row level security;
create policy "tax_setting_admin" on public."tax_setting" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tax_setting_read" on public."tax_setting" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tax_setting_create" on public."tax_setting" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "tax_setting_update" on public."tax_setting" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tax_setting_delete" on public."tax_setting" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- TesvikRule
create table if not exists public."tesvik_rule" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "kanun_no" text,
  "description" text,
  "method" text default 'percent_points_of_PEK',
  "value" numeric,
  "cap" numeric,
  "valid_from" text,
  "valid_to" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."tesvik_rule" is 'Base44 varlığı: TesvikRule';
create index if not exists "tesvik_rule_created_date_idx" on public."tesvik_rule" ("created_date");
create index if not exists "tesvik_rule_updated_date_idx" on public."tesvik_rule" ("updated_date");
create trigger "tesvik_rule_guncelleme" before update on public."tesvik_rule" for each row execute function public.guncelleme_zamani();
create trigger "tesvik_rule_olusturan" before insert on public."tesvik_rule" for each row execute function public.olusturan_ata();
alter table public."tesvik_rule" enable row level security;
create policy "tesvik_rule_admin" on public."tesvik_rule" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tesvik_rule_read" on public."tesvik_rule" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "tesvik_rule_create" on public."tesvik_rule" for insert to authenticated with check (public.kullanici_rolu() = 'admin');
create policy "tesvik_rule_update" on public."tesvik_rule" for update to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "tesvik_rule_delete" on public."tesvik_rule" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- TrialBalance
create table if not exists public."trial_balance" (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by text,
  created_by_id text,
  "company" text,
  "period_month" numeric,
  "period_year" numeric,
  "file_uri" text,
  "file_name" text,
  "status" text default 'uploaded',
  "accounts" jsonb,
  "account_count" numeric,
  "total_debit" numeric,
  "total_credit" numeric,
  "difference" numeric,
  "checks" jsonb,
  "score" numeric,
  "signal" text default 'red',
  "opinion" text,
  "notes" text,
  _extra jsonb not null default '{}'::jsonb
);
comment on table public."trial_balance" is 'Base44 varlığı: TrialBalance';
create index if not exists "trial_balance_created_date_idx" on public."trial_balance" ("created_date");
create index if not exists "trial_balance_updated_date_idx" on public."trial_balance" ("updated_date");
create trigger "trial_balance_guncelleme" before update on public."trial_balance" for each row execute function public.guncelleme_zamani();
create trigger "trial_balance_olusturan" before insert on public."trial_balance" for each row execute function public.olusturan_ata();
alter table public."trial_balance" enable row level security;
create policy "trial_balance_admin" on public."trial_balance" for all to authenticated using (public.kullanici_rolu() = 'admin') with check (public.kullanici_rolu() = 'admin');
create policy "trial_balance_read" on public."trial_balance" for select to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "trial_balance_create" on public."trial_balance" for insert to authenticated with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "trial_balance_update" on public."trial_balance" for update to authenticated using ((public.kullanici_rolu() in ('admin', 'accountant'))) with check ((public.kullanici_rolu() in ('admin', 'accountant')));
create policy "trial_balance_delete" on public."trial_balance" for delete to authenticated using (public.kullanici_rolu() = 'admin');

-- ---------------------------------------------------------------- dosya deposu
-- Özel dosyalar (beyannameler, mizanlar, şirket belgeleri): bucket gizli; okuma kuralları 04_musteri_kapsami.sql içinde
insert into storage.buckets (id, name, public) values ('ozel', 'ozel', false) on conflict (id) do nothing;

