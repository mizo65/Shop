-- =========================================================
-- Mizo Shop — Supabase Schema, RLS Policies & Storage Setup
-- Project ref: zghwupkqlokkrvhzmmgb
-- Run this whole file in: Supabase Dashboard → SQL Editor
-- =========================================================

create extension if not exists "pgcrypto";

-- =========================================================
-- 1) TABLES
-- =========================================================

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'EGP',
  category text,
  created_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  image_path text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_owner on public.products(owner_id);
create index if not exists idx_products_category on public.products(category);
create index if not exists idx_product_images_product on public.product_images(product_id);
create index if not exists idx_product_images_owner on public.product_images(owner_id);

-- =========================================================
-- 2) ROW LEVEL SECURITY
-- =========================================================

alter table public.products enable row level security;
alter table public.product_images enable row level security;

-- ---- products ----

drop policy if exists "products_select_all" on public.products;
create policy "products_select_all"
on public.products for select
to public
using (true);

drop policy if exists "products_insert_own" on public.products;
create policy "products_insert_own"
on public.products for insert
to authenticated
with check (owner_id = auth.uid());

drop policy if exists "products_update_own" on public.products;
create policy "products_update_own"
on public.products for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "products_delete_own" on public.products;
create policy "products_delete_own"
on public.products for delete
to authenticated
using (owner_id = auth.uid());

-- ---- product_images ----

drop policy if exists "product_images_select_all" on public.product_images;
create policy "product_images_select_all"
on public.product_images for select
to public
using (true);

-- insert allowed only if the caller owns both the image row AND the parent product
drop policy if exists "product_images_insert_own" on public.product_images;
create policy "product_images_insert_own"
on public.product_images for insert
to authenticated
with check (
  owner_id = auth.uid()
  and exists (
    select 1 from public.products p
    where p.id = product_id
      and p.owner_id = auth.uid()
  )
);

drop policy if exists "product_images_update_own" on public.product_images;
create policy "product_images_update_own"
on public.product_images for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "product_images_delete_own" on public.product_images;
create policy "product_images_delete_own"
on public.product_images for delete
to authenticated
using (owner_id = auth.uid());

-- =========================================================
-- 3) STORAGE BUCKET: "Mizo" (public read)
-- =========================================================

insert into storage.buckets (id, name, public)
values ('Mizo', 'Mizo', true)
on conflict (id) do update set public = true;

-- =========================================================
-- 4) STORAGE POLICIES on storage.objects
--    Path convention: <user_id>/<filename>
--    (storage.foldername(name))[1] must equal auth.uid()
-- =========================================================

-- INSERT: authenticated users may upload only inside their own folder
drop policy if exists "mizo_insert_own_folder" on storage.objects;
create policy "mizo_insert_own_folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'Mizo'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- UPDATE: authenticated users may modify only files inside their own folder
drop policy if exists "mizo_update_own_folder" on storage.objects;
create policy "mizo_update_own_folder"
on storage.objects for update
to authenticated
using (
  bucket_id = 'Mizo'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'Mizo'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- DELETE: (not explicitly required, but needed so users can remove their own
-- images when they delete a product — safe to keep, restricted to own folder)
drop policy if exists "mizo_delete_own_folder" on storage.objects;
create policy "mizo_delete_own_folder"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'Mizo'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Note: no SELECT policy is needed on storage.objects because the "Mizo"
-- bucket is public — public read is served directly via the public URL
-- (https://<project>.supabase.co/storage/v1/object/public/Mizo/<path>)
-- regardless of RLS on storage.objects.
