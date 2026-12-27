-- The public schema is exposed via the Data API. Every grant below is explicit.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.categories (
 id uuid primary key default gen_random_uuid(),
 name text not null check (btrim(name) <> ''),
 name_marathi text,
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 parent_id uuid references public.categories(id) on delete restrict check (parent_id <> id),
 image_url text,
 display_order integer not null default 0,
 is_active boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.collections (
 id uuid primary key default gen_random_uuid(),
 name text not null check (btrim(name) <> ''),
 name_marathi text,
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 description text, cover_image_url text,
 is_featured boolean not null default false,
 display_order integer not null default 0,
 is_active boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.products (
 id uuid primary key default gen_random_uuid(),
 design_id text unique not null check (design_id ~ '^MJ-[A-Z0-9-]+$'),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 name text not null check (btrim(name) <> ''),
 name_marathi text, description text not null default '',
 category_id uuid not null references public.categories(id) on delete restrict,
 metal_type text not null check (btrim(metal_type) <> ''),
 availability_status text not null default 'on_request' check (availability_status in ('available','on_request','unavailable')),
 is_featured boolean not null default false,
 is_new_arrival boolean not null default false,
 publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
 published_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (publication_status <> 'published' or published_at is not null)
);
create table public.product_collections (
 product_id uuid references public.products(id) on delete cascade,
 collection_id uuid references public.collections(id) on delete cascade,
 -- Per-membership facets such as Wedding rings and Couple rings
 filters text[] not null default '{}',
 primary key(product_id,collection_id)
);
create table public.product_images (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 storage_path text not null unique,
 alt_text text not null check (btrim(alt_text) <> ''),
 is_primary boolean not null default false,
 display_order integer not null default 0,
 created_at timestamptz not null default now(),
 check (storage_path ~ ('^' || product_id::text || '/[a-zA-Z0-9_-]+[.](avif|webp)$'))
);
create unique index product_one_primary on public.product_images(product_id) where is_primary;
create table public.custom_design_requests (
 id uuid primary key default gen_random_uuid(),
 customer_name text not null check (btrim(customer_name) <> ''),
 customer_phone text not null check (customer_phone ~ '^[+]?[0-9]{8,15}$'),
 category_id uuid references public.categories(id) on delete set null,
 reference_product_id uuid references public.products(id) on delete set null,
 requirements text not null check (btrim(requirements) <> ''),
 status text not null default 'pending' check (status in ('pending','reviewing','closed','cancelled')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.custom_request_images (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.custom_design_requests(id) on delete cascade,
 storage_path text not null unique,
 created_at timestamptz not null default now(),
 check (storage_path ~ ('^' || request_id::text || '/[a-zA-Z0-9_-]+[.](jpe?g|png|avif|webp)$'))
);
create table public.admin_profiles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references auth.users(id) on delete cascade,
 full_name text not null check (btrim(full_name) <> ''),
 role text not null check (role in ('admin','owner')),
 is_active boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.store_settings (
 id integer primary key default 1 check (id = 1),
 store_name text not null,
 store_name_marathi text, logo_url text, phone_number text, whatsapp_number text,
 address text, google_maps_url text check (google_maps_url ~ '^https://(www[.])?(maps[.]google[.]com/|google[.]com/maps|maps[.]app[.]goo[.]gl/)'),
 opening_date date, business_hours text,
 updated_at timestamptz not null default now()
);

create index categories_parent on public.categories(parent_id);
create index categories_visible on public.categories(display_order, id) where is_active;
create index collections_visible on public.collections(display_order, id) where is_active;
create index product_categories on public.products(category_id,id);
create index published_catalogue on public.products(published_at desc,id) where publication_status='published';
create index published_featured on public.products(id) where is_featured and publication_status='published';
create index published_arrivals on public.products(id) where is_new_arrival and publication_status='published';
create index collection_products on public.product_collections(collection_id,product_id);
create index ordered_images on public.product_images(product_id,display_order);
create index request_products on public.custom_design_requests(reference_product_id);
create index request_categories on public.custom_design_requests(category_id);
create index request_photos on public.custom_request_images(request_id);

create function private.touch_updated_at() returns trigger
 language plpgsql set search_path = '' as $$
begin
 new.updated_at := clock_timestamp();
 return new;
end; $$;
create trigger touch_product before update on public.products for each row execute function private.touch_updated_at();
create trigger touch_request before update on public.custom_design_requests for each row execute function private.touch_updated_at();
create trigger touch_store before update on public.store_settings for each row execute function private.touch_updated_at();

-- Invoker lookup reads only the caller's active profile. No client can assign roles.
alter table public.admin_profiles enable row level security;
revoke all on public.admin_profiles from public, anon, authenticated;
grant select on public.admin_profiles to authenticated;
create policy own_admin_profile on public.admin_profiles for select to authenticated
 using (is_active and user_id = (select auth.uid()));
create function private.is_admin() returns boolean language sql stable security invoker
 set search_path = '' as $$
 select exists (select 1 from public.admin_profiles where user_id = (select auth.uid())
 and is_active and role in ('admin','owner'))
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

do $$
declare t text;
begin
 foreach t in array array['categories','collections','products','product_collections','product_images','store_settings','custom_design_requests','custom_request_images'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated',t);
   if t in ('custom_design_requests','custom_request_images') then
     execute format('grant select on public.%I to authenticated',t);
     execute format('create policy admin_inspection on public.%I for select to authenticated using ((select private.is_admin()))',t);
   else
     execute format('grant select on public.%I to anon, authenticated',t);
     execute format('grant insert,update,delete on public.%I to authenticated',t);
     execute format('create policy admin_manage on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',t);
   end if;
 end loop;
end $$;
create policy active_categories on public.categories for select to anon,authenticated using (is_active);
create policy active_collections on public.collections for select to anon,authenticated using (is_active);
create policy public_store on public.store_settings for select to anon,authenticated using (true);
create policy released_products on public.products for select to anon,authenticated using (
 publication_status='published' and published_at <= now() and
 exists(select 1 from public.categories c where c.id=category_id and c.is_active)
);
create policy visible_memberships on public.product_collections for select to anon,authenticated using (
 exists(select 1 from public.products p where p.id=product_id) and
 exists(select 1 from public.collections c where c.id=collection_id)
);
create policy released_photographs on public.product_images for select to anon,authenticated using (
 exists(select 1 from public.products p where p.id=product_id)
);

-- Public buckets hold ONLY released artwork. Private references have no client write policy.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('jewellery-images','jewellery-images',true,5242880,array['image/webp','image/avif']),
 ('collection-images','collection-images',true,8388608,array['image/webp','image/avif']),
 ('brand-assets','brand-assets',true,5242880,array['image/webp','image/avif','image/png']),
 ('custom-design-references','custom-design-references',false,10485760,array['image/jpeg','image/png','image/webp','image/avif']);

create policy vault_approved_assets on storage.objects for select to anon,authenticated using (
 bucket_id in ('collection-images','brand-assets') or
 (bucket_id='jewellery-images' and exists(select 1 from public.product_images i where i.storage_path=objects.name))
);
create policy vault_private_admin on storage.objects for select to authenticated using (
 bucket_id='custom-design-references' and (select private.is_admin())
);
create policy vault_manage_assets on storage.objects for all to authenticated using (
 bucket_id in ('jewellery-images','collection-images','brand-assets') and (select private.is_admin())
) with check (
 (select private.is_admin()) and (
   (bucket_id='jewellery-images' and exists(
      select 1 from public.products p where p.id::text=split_part(objects.name,'/',1)
      and p.publication_status='published' and p.published_at<=now()
      and objects.name ~ '^[a-f0-9-]+/[a-zA-Z0-9_-]+[.](avif|webp)$'
   )) or
   (bucket_id='collection-images' and name ~ '^[a-z0-9_-]+/[a-zA-Z0-9_-]+[.](avif|webp)$') or
   (bucket_id='brand-assets' and name ~ '^[a-zA-Z0-9_-]+[.](avif|webp|png)$')
 )
);
