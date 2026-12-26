-- DRAFTR ERP: foundational multi-tenant schema.
-- Run in a NEW Supabase project after review. Never expose service_role keys in the browser.
create extension if not exists pgcrypto;

create type public.member_role as enum ('owner','admin','manager','accountant','sales','warehouse','hr','viewer');
create type public.document_status as enum ('draft','pending','approved','paid','partially_paid','cancelled','overdue');

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  tax_number text,
  default_currency char(3) not null default 'EGP',
  locale text not null default 'ar',
  created_at timestamptz not null default now()
);
create table public.company_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'viewer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(company_id,user_id)
);
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  code text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(company_id,code)
);
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  name text not null,
  phone text,
  email text,
  tax_number text,
  address text,
  opening_balance numeric(18,2) not null default 0,
  created_at timestamptz not null default now()
);
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  tax_number text,
  address text,
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sku text,
  barcode text,
  name text not null,
  unit text not null default 'piece',
  cost_price numeric(18,2) not null default 0,
  selling_price numeric(18,2) not null default 0,
  tax_rate numeric(7,3) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(company_id,sku)
);
create table public.warehouses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  name text not null,
  created_at timestamptz not null default now()
);
create table public.stock_balances (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  warehouse_id uuid not null references public.warehouses(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity numeric(18,3) not null default 0,
  unique(warehouse_id,product_id)
);
create table public.sales_invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  invoice_no text not null,
  status public.document_status not null default 'draft',
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(18,2) not null default 0,
  tax_total numeric(18,2) not null default 0,
  discount_total numeric(18,2) not null default 0,
  grand_total numeric(18,2) not null default 0,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique(company_id,invoice_no)
);
create table public.sales_invoice_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null references public.sales_invoices(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  description text not null,
  quantity numeric(18,3) not null check(quantity > 0),
  unit_price numeric(18,2) not null check(unit_price >= 0),
  tax_rate numeric(7,3) not null default 0,
  line_total numeric(18,2) not null
);
create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  order_no text not null,
  status public.document_status not null default 'draft',
  order_date date not null default current_date,
  total numeric(18,2) not null default 0,
  created_at timestamptz not null default now(),
  unique(company_id,order_no)
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  category text not null,
  description text,
  amount numeric(18,2) not null check(amount >= 0),
  expense_date date not null default current_date,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  employee_no text,
  full_name text not null,
  email text,
  phone text,
  job_title text,
  hire_date date,
  employment_status text not null default 'active',
  created_at timestamptz not null default now(),
  unique(company_id,employee_no)
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name_ar text not null,
  name_en text not null,
  monthly_price numeric(18,2) not null default 0,
  yearly_price numeric(18,2) not null default 0,
  max_users integer not null default 3,
  max_branches integer not null default 1,
  is_active boolean not null default true
);
create table public.company_subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  status text not null default 'trial',
  billing_cycle text not null default 'monthly',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  external_payment_ref text,
  created_at timestamptz not null default now()
);

create or replace function public.is_company_member(target_company uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.company_members m where m.company_id=target_company and m.user_id=auth.uid() and m.is_active=true); $$;

create or replace function public.has_company_role(target_company uuid, allowed public.member_role[])
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.company_members m where m.company_id=target_company and m.user_id=auth.uid() and m.is_active=true and m.role=any(allowed)); $$;

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.branches enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.warehouses enable row level security;
alter table public.stock_balances enable row level security;
alter table public.sales_invoices enable row level security;
alter table public.sales_invoice_items enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.expenses enable row level security;
alter table public.employees enable row level security;
alter table public.audit_logs enable row level security;
alter table public.company_subscriptions enable row level security;
alter table public.subscription_plans enable row level security;

create policy "members read own companies" on public.companies for select using(public.is_company_member(id));
create policy "members read company members" on public.company_members for select using(public.is_company_member(company_id));
create policy "admins manage company members" on public.company_members for all using(public.has_company_role(company_id,array['owner','admin']::public.member_role[])) with check(public.has_company_role(company_id,array['owner','admin']::public.member_role[]));

do $$ declare t text; begin
  foreach t in array array['branches','customers','suppliers','products','warehouses','stock_balances','sales_invoices','sales_invoice_items','purchase_orders','expenses','employees','audit_logs','company_subscriptions'] loop
    execute format('create policy "company members read %1$s" on public.%1$I for select using(public.is_company_member(company_id))',t);
    execute format('create policy "company admins write %1$s" on public.%1$I for all using(public.has_company_role(company_id,array[''owner'',''admin'',''manager'']::public.member_role[])) with check(public.has_company_role(company_id,array[''owner'',''admin'',''manager'']::public.member_role[]))',t);
  end loop;
end $$;
create policy "active plans readable" on public.subscription_plans for select using(is_active);

insert into public.subscription_plans(code,name_ar,name_en,monthly_price,yearly_price,max_users,max_branches)
values ('starter','البداية','Starter',299,2990,3,1),('growth','النمو','Growth',699,6990,10,3),('business','الأعمال','Business',1499,14990,30,10)
on conflict(code) do nothing;

-- IMPORTANT SECURITY/COMPLETION NOTES:
-- 1) Company creation + first owner membership MUST happen in a trusted server-side transaction.
-- 2) Do not allow clients to self-assign owner/admin roles.
-- 3) Add granular permissions per module/action before production.
-- 4) Inventory movements, double-entry accounting journals, payroll, tax localization,
--    payment gateway webhooks, subscription enforcement and invoice numbering need server-side workflows.
-- 5) Test RLS with multiple test users/companies before launch.


-- Secure self-service onboarding: only creates a new company for the currently authenticated user.
create or replace function public.create_my_company(company_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare new_company_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(company_name)) < 2 then raise exception 'Company name is too short'; end if;
  insert into public.companies(name) values(trim(company_name)) returning id into new_company_id;
  insert into public.company_members(company_id,user_id,role) values(new_company_id,auth.uid(),'owner');
  insert into public.branches(company_id,name,code) values(new_company_id,'الفرع الرئيسي','MAIN');
  return new_company_id;
end;
$$;
revoke all on function public.create_my_company(text) from public;
grant execute on function public.create_my_company(text) to authenticated;

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  warehouse_id uuid not null references public.warehouses(id),
  product_id uuid not null references public.products(id),
  movement_type text not null check (movement_type in ('opening','purchase','sale','return_in','return_out','transfer_in','transfer_out','adjustment')),
  quantity_delta numeric(18,3) not null check (quantity_delta <> 0),
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.stock_movements enable row level security;
create policy "company members read stock movements" on public.stock_movements for select using(public.is_company_member(company_id));
create policy "company managers write stock movements" on public.stock_movements for all using(public.has_company_role(company_id,array['owner','admin','manager','warehouse']::public.member_role[])) with check(public.has_company_role(company_id,array['owner','admin','manager','warehouse']::public.member_role[]));

create table public.chart_of_accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  account_code text not null,
  account_name text not null,
  account_type text not null check(account_type in ('asset','liability','equity','revenue','expense')),
  parent_id uuid references public.chart_of_accounts(id),
  is_active boolean not null default true,
  unique(company_id,account_code)
);
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  entry_no text not null,
  entry_date date not null default current_date,
  description text not null,
  status text not null default 'draft' check(status in ('draft','posted','reversed')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique(company_id,entry_no)
);
create table public.journal_entry_lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  journal_entry_id uuid not null references public.journal_entries(id) on delete cascade,
  account_id uuid not null references public.chart_of_accounts(id),
  description text,
  debit numeric(18,2) not null default 0 check(debit >= 0),
  credit numeric(18,2) not null default 0 check(credit >= 0),
  check(not (debit > 0 and credit > 0))
);
alter table public.chart_of_accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_entry_lines enable row level security;
create policy "company members read chart" on public.chart_of_accounts for select using(public.is_company_member(company_id));
create policy "company admins write chart" on public.chart_of_accounts for all using(public.has_company_role(company_id,array['owner','admin','accountant']::public.member_role[])) with check(public.has_company_role(company_id,array['owner','admin','accountant']::public.member_role[]));
create policy "company members read journals" on public.journal_entries for select using(public.is_company_member(company_id));
create policy "accountants write journals" on public.journal_entries for all using(public.has_company_role(company_id,array['owner','admin','accountant']::public.member_role[])) with check(public.has_company_role(company_id,array['owner','admin','accountant']::public.member_role[]));
create policy "company members read journal lines" on public.journal_entry_lines for select using(public.is_company_member(company_id));
create policy "accountants write journal lines" on public.journal_entry_lines for all using(public.has_company_role(company_id,array['owner','admin','accountant']::public.member_role[])) with check(public.has_company_role(company_id,array['owner','admin','accountant']::public.member_role[]));

-- A journal can only be posted through a trusted transaction after checking balanced debit/credit totals.
-- Do not expose a direct client-side status update to 'posted' until this validation function is implemented.
