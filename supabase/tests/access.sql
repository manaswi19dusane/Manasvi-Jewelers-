-- Run against a development instance only. All fixture writes roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-af00-000000000003'),('00000000-0000-4000-af00-000000000004');
insert into public.admin_profiles(user_id,full_name,role,is_active) values
 ('00000000-0000-4000-af00-000000000003','Owner','owner',true);
do $$ begin
 begin
   insert into public.admin_profiles(user_id,full_name,role,is_active)
    values ('00000000-0000-4000-af00-000000000004','Other','owner',true);
   raise exception 'second owner accepted';
 exception when unique_violation then null; end;
end $$;
insert into auth.users(id) values ('00000000-0000-4000-af00-000000000001'),('00000000-0000-4000-af00-000000000002');
insert into public.admin_profiles(user_id,full_name,role,is_active) values
 ('00000000-0000-4000-af00-000000000001','Test Admin','admin',true),
 ('00000000-0000-4000-af00-000000000002','Inactive Admin','owner',false);
insert into public.categories(id,name,slug,is_active) values ('10000000-0000-4000-af00-000000000000','Test jewellery','rls-test',true);
insert into public.collections(id,name,slug,is_active) values
 ('20000000-0000-4000-af00-000000000001','Test ceremony','rls-ceremony',true),
 ('20000000-0000-4000-af00-000000000002','Test silver','rls-silver',true),
 ('20000000-0000-4000-af00-000000000003','Hidden','rls-hidden',false);
insert into public.products(id,design_id,slug,name,category_id,metal_type,publication_status,published_at) values
 ('30000000-0000-4000-af00-000000000001','MJ-TEST01','rls-visible','Test Jodve','10000000-0000-4000-af00-000000000000','Silver','published',now()),
 ('30000000-0000-4000-af00-000000000002','MJ-TEST02','rls-private','Draft','10000000-0000-4000-af00-000000000000','Gold','draft',null),
 ('30000000-0000-4000-af00-000000000003','MJ-TEST03','rls-later','Future','10000000-0000-4000-af00-000000000000','Gold','published',now()+interval '1 day');
insert into public.product_collections(product_id,collection_id)
 select '30000000-0000-4000-af00-000000000001',id from public.collections where slug like 'rls-%';
insert into public.product_images(product_id,storage_path,alt_text)
 select id,id::text||'/test.webp',name from public.products where slug like 'rls-%';
insert into public.custom_design_requests(customer_name,customer_phone,requirements) values ('RLS test','0000000000','Private');
insert into storage.objects(bucket_id,name) values ('custom-design-references','rls-test/private.jpg');
insert into storage.objects(bucket_id,name) values ('jewellery-images','30000000-0000-4000-af00-000000000001/test.webp');
set local role anon;
do $$
begin
 assert (select count(*)=1 from public.products where slug like 'rls-%'), 'guest product isolation';
 assert (select count(*)=1 from public.products where name ilike '%Jodve%' and design_id='MJ-TEST01');
 assert (select count(*)=2 from public.product_collections where product_id='30000000-0000-4000-af00-000000000001');
 assert (select count(*)=1 from public.product_images where storage_path like '30000000-%');
 assert not exists(select from storage.objects where bucket_id='custom-design-references');
 begin insert into storage.objects(bucket_id,name) values ('jewellery-images','30000000-0000-4000-af00-000000000001/guest.webp');
 raise exception 'guest upload'; exception when insufficient_privilege then null; end;
 begin update public.products set name='changed'; raise exception 'anonymous write'; exception when insufficient_privilege then null; end;
 begin perform * from public.custom_design_requests; raise exception 'request leak'; exception when insufficient_privilege then null; end;
 begin insert into public.custom_design_requests(customer_name,customer_phone,requirements) values ('test','0000000000','test'); raise exception 'anonymous submission'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
set local "request.jwt.claim.sub"='00000000-0000-4000-af00-000000000002';
do $$
begin
 assert not private.is_admin();
 assert not exists(select from public.custom_design_requests);
 assert not exists(select from storage.objects where bucket_id='custom-design-references');
 update public.products set name='unauthorised' where design_id='MJ-TEST01';
 assert not found, 'inactive admin could update';
 begin update public.admin_profiles set is_active=true; raise exception 'self promotion'; exception when insufficient_privilege then null; end;
 begin insert into public.store_settings(id,store_name) values (1,'test'); raise exception 'settings write'; exception when insufficient_privilege then null; end;
 begin insert into storage.objects(bucket_id,name) values ('brand-assets','test.png'); raise exception 'storage write'; exception when insufficient_privilege then null; end;
end $$;
set local "request.jwt.claim.sub"='00000000-0000-4000-af00-000000000001';
do $$
begin
 assert private.is_admin();
 assert exists(select from storage.objects where bucket_id='custom-design-references' and name='rls-test/private.jpg');
end $$;
do $$
declare subject text;
begin
 foreach subject in array array['1','2','4'] loop
   perform set_config('request.jwt.claim.sub','00000000-0000-4000-af00-00000000000'||subject,true);
   assert not private.is_owner();
   begin insert into storage.objects(bucket_id,name) values ('jewellery-images','30000000-0000-4000-af00-000000000001/new.webp');
   raise exception 'non-owner upload'; exception when insufficient_privilege then null; end;
   begin insert into public.product_images(product_id,storage_path,alt_text)
    values ('30000000-0000-4000-af00-000000000001','30000000-0000-4000-af00-000000000001/new.webp','test');
   raise exception 'non-owner link'; exception when insufficient_privilege then null; end;
   update public.product_images set alt_text='changed';
   assert not found;
   delete from storage.objects where bucket_id='jewellery-images';
   assert not found;
   delete from public.products where design_id='MJ-TEST01';
   assert not found;
 end loop;
end $$;
set local "request.jwt.claim.sub"='00000000-0000-4000-af00-000000000003';
do $$
begin
 assert private.is_owner();
 insert into public.products(id,design_id,slug,name,category_id,metal_type,publication_status)
 values ('30000000-0000-4000-af00-000000000004','MJ-OWNER','rls-owner','Owner ring','10000000-0000-4000-af00-000000000000','Gold','published');
 insert into storage.objects(bucket_id,name) values ('jewellery-images','30000000-0000-4000-af00-000000000004/ring.webp');
 insert into public.product_images(product_id,storage_path,alt_text)
 values ('30000000-0000-4000-af00-000000000004','30000000-0000-4000-af00-000000000004/ring.webp','Owner ring');
 update public.products set name='Allowed' where design_id='MJ-TEST02';
 assert found, 'active owner blocked';
 assert exists(select from storage.objects where bucket_id='custom-design-references' and name='rls-test/private.jpg');
 begin delete from public.admin_profiles; raise exception 'admin can delete profiles'; exception when insufficient_privilege then null; end;
 begin insert into public.product_collections(product_id,collection_id) values ('30000000-0000-4000-af00-000000000001','20000000-0000-4000-af00-000000000001'); raise exception 'duplicate accepted'; exception when unique_violation then null; end;
 begin update public.products set design_id='MJ-TEST01' where design_id='MJ-TEST02'; raise exception 'duplicate code accepted'; exception when unique_violation then null; end;
 begin insert into storage.objects(bucket_id,name) values ('jewellery-images','30000000-0000-4000-af00-000000000002/draft.webp'); raise exception 'unpublished upload'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role anon;
do $$ begin
 assert exists(select from public.product_images where alt_text='Owner ring');
 assert exists(select from storage.objects where name='30000000-0000-4000-af00-000000000004/ring.webp');
end $$;
reset role;
update public.admin_profiles set is_active=false where role='owner';
set local role authenticated;
set local "request.jwt.claim.sub"='00000000-0000-4000-af00-000000000003';
do $$ begin
 assert not private.is_owner();
 begin insert into storage.objects(bucket_id,name) values ('jewellery-images','30000000-0000-4000-af00-000000000004/revoked.webp');
 raise exception 'revoked owner upload'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
