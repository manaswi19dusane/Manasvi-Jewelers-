-- Only a trusted database operator can assign the single active owner.
create unique index single_active_owner on public.admin_profiles(role)
 where role = 'owner' and is_active;

create function private.is_owner() returns boolean language sql stable security invoker
 set search_path = '' as $$
 select exists(select 1 from public.admin_profiles
   where user_id = (select auth.uid()) and is_active and role='owner')
$$;
revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

-- Protect the catalogue too. Otherwise a non-owner could switch an image URL,
-- publish a draft or remove images indirectly by deleting a product.
do $$
declare t text;
begin
 foreach t in array array['categories','collections','products','product_collections','product_images','store_settings'] loop
   execute format('alter policy admin_manage on public.%I using ((select private.is_owner())) with check ((select private.is_owner()))',t);
 end loop;
end $$;

alter policy vault_manage_assets on storage.objects using (
 bucket_id in ('jewellery-images','collection-images','brand-assets') and (select private.is_owner())
) with check (
 (select private.is_owner()) and (
   (bucket_id='jewellery-images' and exists(
      select 1 from public.products p where p.id::text=split_part(objects.name,'/',1)
      and p.publication_status='published' and p.published_at<=now()
      and objects.name ~ '^[a-f0-9-]+/[a-zA-Z0-9_-]+[.](avif|webp)$'
   )) or
   (bucket_id='collection-images' and name ~ '^[a-z0-9_-]+/[a-zA-Z0-9_-]+[.](avif|webp)$') or
   (bucket_id='brand-assets' and name ~ '^[a-zA-Z0-9_-]+[.](avif|webp|png)$')
 )
);

-- Use database time when the owner publishes from a phone with an inaccurate clock.
create function private.set_publication_time() returns trigger
 language plpgsql set search_path = '' as $$
begin
 if new.publication_status='published' and new.published_at is null then
   new.published_at := now();
 end if;
 return new;
end $$;
create trigger publish_now before insert on public.products
 for each row execute function private.set_publication_time();
