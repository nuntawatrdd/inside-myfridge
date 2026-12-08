-- Run this once in Supabase: SQL Editor → New query → paste → Run.

create table users (
  username     text primary key,          -- 'bambam' | 'nano'
  display_emoji text not null default '🙂'
);

insert into users (username, display_emoji) values
  ('bambam', '😎'),
  ('nano',   '🙂');

-- Each user has their own fridge. qty is stored in a base unit: grams or pieces.
create table items (
  id        bigint generated always as identity primary key,
  owner     text not null references users(username),
  name      text not null,
  qty       numeric not null check (qty >= 0),
  unit      text not null check (unit in ('g', 'piece')),
  storage   text not null default 'fridge' check (storage in ('fridge', 'freezer')),
  added_at  timestamptz not null default now()
);

-- Kitchen equipment is shared by both users.
create table equipment (
  type text primary key   -- 'microwave', 'air_fryer', 'sous_vide', 'induction', ...
);

insert into equipment (type) values
  ('microwave'), ('ceramic_pan'), ('stainless_pan'), ('induction'),
  ('air_fryer'), ('sous_vide'), ('waffle_maker'), ('blender');

-- source = 'own'       → your recipes: Thai names, exact qty + unit, equipment, level.
-- source = 'themealdb' → imported: English names, measure is free text ("2 cloves"),
--                         matched by "have it or not" through ingredient_aliases.
create table recipes (
  id             bigint generated always as identity primary key,
  name           text not null,
  level          text not null check (level in ('easy', 'advanced', 'unknown')),
  equipment      text[] not null default '{}',     -- must all exist in equipment
  ingredients    jsonb  not null default '[]',     -- own: [{ "name": "หมูบด", "qty": 200, "unit": "g" }]
                                                   -- themealdb: [{ "name": "minced pork", "measure": "500g" }]
  dishes_to_wash int,                              -- null = unknown
  source         text not null default 'own' check (source in ('own', 'themealdb')),
  external_id    text unique,
  area           text,                             -- cuisine, e.g. 'Thai', 'Japanese'
  image_url      text,
  instructions   text
);

-- Your Thai item name → TheMealDB ingredient names (lowercase). One Thai name can map to many.
create table ingredient_aliases (
  thai    text not null,
  english text not null,
  primary key (thai, english)
);

insert into ingredient_aliases (thai, english) values
  ('หมูบด', 'minced pork'), ('หมูบด', 'ground pork'), ('หมูบด', 'pork'),
  ('หมู', 'pork'), ('หมูสามชั้น', 'pork'), ('หมูสับ', 'minced pork'),
  ('ไก่', 'chicken'), ('อกไก่', 'chicken breast'), ('อกไก่', 'chicken breasts'), ('อกไก่', 'chicken'),
  ('สะโพกไก่', 'chicken thighs'), ('น่องไก่', 'chicken legs'),
  ('ไข่', 'eggs'), ('ไข่', 'egg'),
  ('เนื้อวัว', 'beef'), ('เนื้อบด', 'minced beef'), ('เนื้อบด', 'ground beef'),
  ('กุ้ง', 'prawns'), ('กุ้ง', 'king prawns'), ('กุ้ง', 'tiger prawns'), ('กุ้ง', 'raw king prawns'),
  ('แซลมอน', 'salmon'), ('ปลาทูน่า', 'tuna'), ('ปลาหมึก', 'squid'),
  ('ข้าว', 'rice'), ('ข้าว', 'jasmine rice'), ('ข้าวหอมมะลิ', 'jasmine rice'),
  ('หอมใหญ่', 'onion'), ('หอมใหญ่', 'onions'), ('หอมแดง', 'shallots'),
  ('กระเทียม', 'garlic'), ('กระเทียม', 'garlic clove'), ('กระเทียม', 'minced garlic'),
  ('มะเขือเทศ', 'tomato'), ('มะเขือเทศ', 'tomatoes'),
  ('แครอท', 'carrots'), ('มันฝรั่ง', 'potatoes'), ('กะหล่ำปลี', 'cabbage'),
  ('บรอกโคลี', 'broccoli'), ('เห็ด', 'mushrooms'), ('แตงกวา', 'cucumber'),
  ('ต้นหอม', 'spring onions'), ('ต้นหอม', 'scallions'), ('ขิง', 'ginger'),
  ('มะนาว', 'lime'), ('พริก', 'chilli'), ('พริก', 'red chilli'), ('พริก', 'green chilli'),
  ('โหระพา', 'basil'), ('โหระพา', 'basil leaves'), ('ผักชี', 'coriander'), ('ผักชี', 'cilantro'),
  ('ถั่วงอก', 'bean sprouts'), ('เต้าหู้', 'tofu'),
  ('นม', 'milk'), ('เนย', 'butter'), ('ชีส', 'cheese'), ('กะทิ', 'coconut milk'),
  ('แป้ง', 'flour'), ('แป้ง', 'plain flour'),
  ('เส้นก๋วยเตี๋ยว', 'rice noodles'), ('เส้นหมี่', 'rice vermicelli'), ('สปาเก็ตตี้', 'spaghetti'),
  ('กะเพรา', 'basil'), ('กะเพรา', 'basil leaves'), ('กล้วย', 'banana'),
  ('บะหมี่กึ่งสำเร็จรูป', 'noodles'), ('มาม่า', 'noodles');

-- Things you always have. Imported recipes don't count these as missing. Edit freely.
create table pantry_staples (
  name text primary key   -- lowercase English, as TheMealDB writes it
);

insert into pantry_staples (name) values
  ('salt'), ('sea salt'), ('kosher salt'), ('pepper'), ('black pepper'),
  ('water'), ('cold water'), ('warm water'), ('boiling water'),
  ('oil'), ('vegetable oil'), ('olive oil'), ('extra virgin olive oil'), ('sunflower oil'),
  ('sugar'), ('soy sauce'), ('fish sauce'), ('thai fish sauce'), ('oyster sauce');

-- History: who cooked what, and how much was taken from which item.
create table cook_logs (
  id         bigint generated always as identity primary key,
  recipe_id  bigint not null references recipes(id),
  cooked_by  text   not null references users(username),
  combined   boolean not null default false,
  cooked_at  timestamptz not null default now()
);

create table cook_log_items (
  cook_log_id bigint  not null references cook_logs(id) on delete cascade,
  item_id     bigint  not null references items(id),
  qty_used    numeric not null check (qty_used > 0),
  unit        text    not null check (unit in ('g', 'piece'))
);

-- RLS on with no policies = the public anon API can't touch these tables.
-- The server uses the service role key, which bypasses RLS.
alter table users          enable row level security;
alter table items          enable row level security;
alter table equipment      enable row level security;
alter table recipes        enable row level security;
alter table cook_logs      enable row level security;
alter table cook_log_items enable row level security;
alter table ingredient_aliases enable row level security;
alter table pantry_staples     enable row level security;
