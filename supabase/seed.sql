-- Development taxonomy only. Never seed sample products into a hosted catalogue.
insert into public.categories(name,slug,display_order,is_active) values
('Necklaces','necklaces',1,true),
('Earrings','earrings',2,true),
('Bangles','bangles',3,true),
('Mangalsutras','mangalsutras',4,true),
('Rings','rings',5,true),
('Naths','naths',6,true),
('Jodve','jodve',7,true),
('Jewellery sets','jewellery-sets',8,true),
('Pendants','pendants',9,true),
('Chains','chains',10,true),
('Bracelets','bracelets',11,true),
('Payal','payal',12,true),
('Baby jewellery','baby-jewellery',13,true),
('Pooja articles','pooja-articles',14,true)
on conflict (slug) do nothing;

insert into public.collections(name,slug,display_order,is_featured,is_active) values
('Wedding Collection','wedding',1,true,true),
('Traditional Maharashtrian Collection','maharashtrian',2,true,true),
('Gold Collection','gold',3,true,true),
('Silver Collection','silver',4,true,true),
('Men’s Collection','men',5,false,true),
('Kids Collection','kids',6,false,true),
('Daily Wear Collection','daily-wear',7,false,true),
('Festival Collection','festival',8,false,true),
('Gift Collection','gifts',9,false,true),
('New Arrivals','new-arrivals',10,false,true)
on conflict (slug) do nothing;
