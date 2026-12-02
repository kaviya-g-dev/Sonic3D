-- =============================================================================
-- Valence / Sonic 3D E-Commerce — Supabase PostgreSQL Schema & RLS Policies
-- Paste and run this script inside your Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. PROFILES TABLE (extends auth.users with customer / admin role)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default 'Listener',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Automatically create a customer profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Listener'),
    'customer'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Profiles RLS Policies & Column-Level Role Protection
drop policy if exists "Users can view own profile or admin views all" on public.profiles;
create policy "Users can view own profile or admin views all"
  on public.profiles
  for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own customer profile" on public.profiles;
create policy "Users can insert own customer profile"
  on public.profiles
  for insert
  with check (auth.uid() = id and role = 'customer');

drop policy if exists "Users can update own profile details" on public.profiles;
create policy "Users can update own profile details"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Prevent authenticated users from modifying their own role column via client API
revoke update on public.profiles from authenticated;
grant update (email, full_name, updated_at) on public.profiles to authenticated;


-- 2. PRODUCTS TABLE (Catalog & Inventory Management)
create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null check (category in ('Headphones', 'Earbuds', 'Amplification', 'Accessories')),
  edition text not null check (edition in ('Pro Series', 'Sport Edition', 'Limited')),
  availability text not null default 'In Stock' check (availability in ('In Stock', 'Limited')),
  stock integer not null default 20 check (stock >= 0),
  tags text[] not null default '{}',
  tagline text not null default '',
  price numeric(10, 2) not null check (price > 0),
  image text not null,
  badge text not null default 'Pro Series',
  description text not null default '',
  default_finish text not null default 'Matte Black',
  finishes text[] not null default '{"Matte Black","Titanium Silver"}',
  linked_3d_finish_id text,
  rating numeric(2, 1) not null default 4.9,
  review_count integer not null default 0,
  review_summary text not null default '',
  specs jsonb not null default '[]'::jsonb,
  reviews jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Anyone can browse products" on public.products;
create policy "Anyone can browse products"
  on public.products
  for select
  using (true);

drop policy if exists "Admins can create products" on public.products;
create policy "Admins can create products"
  on public.products
  for insert
  with check (public.is_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products
  for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products
  for delete
  using (public.is_admin());


-- 3. ORDERS TABLE (Persistent Customer Orders & Real-Time Admin Fulfillment)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  selected_finish text,
  items jsonb not null,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  tax numeric(10, 2) not null check (tax >= 0),
  shipping numeric(10, 2) not null check (shipping >= 0),
  total numeric(10, 2) not null check (total > 0),
  loyalty_points integer not null default 0 check (loyalty_points >= 0),
  status text not null default 'Pending' check (status in ('Pending', 'Processing', 'Shipped', 'Delivered')),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_created_at on public.orders (created_at desc);

alter table public.orders enable row level security;

drop policy if exists "Customers view own orders and admins view all orders" on public.orders;
create policy "Customers view own orders and admins view all orders"
  on public.orders
  for select
  using (public.is_admin() or auth.uid() = user_id);

drop policy if exists "Customers and guests can place orders" on public.orders;
create policy "Customers and guests can place orders"
  on public.orders
  for insert
  with check (
    status = 'Pending'
    and (user_id is null or auth.uid() = user_id)
  );

drop policy if exists "Admins can update order status" on public.orders;
create policy "Admins can update order status"
  on public.orders
  for update
  using (public.is_admin())
  with check (public.is_admin());


-- 4. ENABLE REALTIME FOR ORDERS & PRODUCTS
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
end $$;


-- 5. SEED STARTER PRODUCTS CATALOG
insert into public.products (
  id, name, category, edition, availability, stock, tags, tagline, price, image,
  badge, description, default_finish, finishes, linked_3d_finish_id,
  rating, review_count, review_summary, specs, reviews
) values
(
  'valence-one',
  'Valence One Wireless',
  'Headphones',
  'Pro Series',
  'In Stock',
  28,
  array['wireless', 'anc', 'beryllium', 'usb-c', 'lossless', 'flagship', 'studio'],
  'Flagship ANC · 40 mm Beryllium Drivers',
  399,
  '/src/assets/images/product_valence_one_1795964345714.jpg',
  'Pro Series',
  'Reference-grade wireless studio headphones milled from aerospace aluminum and acoustic polymer, delivering 54 hours of uninterrupted lossless listening.',
  'Matte Black',
  array['Matte Black', 'Neon Cyan', 'Crimson Red', 'Titanium Silver'],
  'matte-black',
  4.9,
  218,
  'Praised for neutral beryllium transient speed, deep -48 dB cabin isolation, and zero-fatigue clamping force.',
  '[{"label":"Transducer","value":"40 mm Beryllium Dome"},{"label":"Frequency Response","value":"10 Hz – 40,000 Hz"},{"label":"Noise Cancellation","value":"Hybrid 8-Mic (-48 dB)"},{"label":"Battery & USB-C","value":"54 hrs · 24-bit / 96 kHz"}]'::jsonb,
  '[{"id":"rev-v1-1","author":"Marcus Halvorsen","role":"Mastering Engineer","rating":5,"date":"Oct 2026","verifiedVariant":"Matte Black","comment":"USB-C lossless mode translates mix balances on flights cleanly without the bloated low-mid shelf typical of ANC cans."}]'::jsonb
),
(
  'valence-studio-pro',
  'Valence Studio Pro',
  'Headphones',
  'Limited',
  'Limited',
  7,
  array['planar', 'open-back', 'mastering', 'titanium', 'audiophile', 'wired'],
  'Open-Back Planar Magnetic Reference',
  549,
  '/src/assets/images/product_valence_studio_1795964346682.jpg',
  'Limited Run',
  'Designed for critical mastering rooms. Features a 98 mm ultra-thin planar diaphragm behind CNC-slotted titanium grilles for zero-resonance soundstage.',
  'Titanium Silver',
  array['Titanium Silver', 'Matte Black'],
  'titanium-silver',
  4.9,
  94,
  'Audiophiles highlight pinpoint stereo imaging, linear bass extension down to 12 Hz, and machined titanium rigidity.',
  '[{"label":"Transducer","value":"98 mm Planar Magnetic"},{"label":"Impedance","value":"32 Ω · 101 dB/mW"},{"label":"Cable Termination","value":"Dual Mini-XLR to 6.35 mm"},{"label":"Chassis Weight","value":"345 g Machined Titanium"}]'::jsonb,
  '[{"id":"rev-sp-1","author":"Daniel Okafor","role":"Acoustic Consultant","rating":5,"date":"Nov 2026","verifiedVariant":"Titanium Silver","comment":"Vocal reverb tails and room decay stand out effortlessly. Easy enough to drive from my portable DAC without giving up headroom."}]'::jsonb
),
(
  'valence-air-anc',
  'Valence Air ANC',
  'Earbuds',
  'Sport Edition',
  'In Stock',
  42,
  array['earbuds', 'iem', 'true wireless', 'sport', 'ip55', 'ldac', 'anc'],
  'True Wireless · Coaxial Dual Drivers',
  229,
  '/src/assets/images/product_valence_buds_1795964346535.jpg',
  'Sport Edition',
  'Pocket-sized precision acoustics pairing an 11 mm dynamic woofer with a balanced armature tweeter inside an anodized graphite charging vault.',
  'Graphite Cyan',
  array['Graphite Cyan', 'Matte Black'],
  'neon-cyan',
  4.7,
  163,
  'Runners and commuters note a locked-in IP55 seal, crisp coaxial treble separation, and rock-solid LDAC connection.',
  '[{"label":"Driver Array","value":"11 mm Dynamic + Planar Tweeter"},{"label":"Total Endurance","value":"36 hrs with Wireless Case"},{"label":"Ingress Rating","value":"IP55 Sweat & Dust Sealed"},{"label":"Wireless Codec","value":"LDAC · aptX Lossless · AAC"}]'::jsonb,
  '[{"id":"rev-air-1","author":"Trevor Park","role":"Marathon Runner & Sound Designer","rating":5,"date":"Oct 2026","verifiedVariant":"Graphite Cyan","comment":"Zero wind buffeting outdoors and they stay seated through tempo intervals. The anodized case still looks brand new."}]'::jsonb
),
(
  'valence-desk-stand',
  'Valence Desk Stand',
  'Accessories',
  'Limited',
  'Limited',
  9,
  array['stand', 'aluminum', 'cnc', 'desk', 'holder', 'accessory'],
  'CNC Anodized Aluminum · Weighted Base',
  89,
  '/src/assets/images/product_valence_stand_1795964347020.jpg',
  'Limited',
  'Milled from a single billet of 6061 aluminum with a contoured saddle radius engineered to preserve headband leather and cushion geometry.',
  'Gunmetal Slate',
  array['Gunmetal Slate', 'Titanium Silver'],
  null,
  4.9,
  78,
  'Owners love the 780 g micro-suction base stability and wide contoured saddle that prevents headband creasing.',
  '[{"label":"Material","value":"Bead-Blasted 6061 Aluminum"},{"label":"Base Mass","value":"780 g Micro-Suction Pad"},{"label":"Height","value":"272 mm Clearance"},{"label":"Saddle Width","value":"58 mm Contoured Arc"}]'::jsonb,
  '[{"id":"rev-st-1","author":"Hannah Becker","role":"Industrial Designer","rating":5,"date":"Oct 2026","verifiedVariant":"Gunmetal Slate","comment":"Zero wobble when lifting headphones off one-handed. The matte bead-blasted finish matches the Valence desk setup seamlessly."}]'::jsonb
),
(
  'valence-dac-amp',
  'Valence Portable DAC',
  'Amplification',
  'Pro Series',
  'In Stock',
  19,
  array['dac', 'amp', 'amplifier', 'usb-c', 'balanced', 'ess sabre', 'dsd'],
  'Dual ESS Sabre · Balanced 4.4 mm Output',
  179,
  '/src/assets/images/product_valence_dac_1795964347766.jpg',
  'Pro Series',
  'Pocketable USB-C DAC and Class-A headphone amplifier featuring a tactile 64-step knurled aluminum attenuator and bit-perfect DSD256 decoding.',
  'Brushed Titanium',
  array['Brushed Titanium'],
  null,
  4.8,
  112,
  'Reviewers praise the dead-silent 132 dB noise floor, tactile 64-step volume wheel, and effortless 4.4 mm planar drive.',
  '[{"label":"DAC Architecture","value":"Dual ES9039Q2M Reference"},{"label":"Output Power","value":"620 mW @ 32 Ω Balanced"},{"label":"Dynamic Range","value":"132 dB SNR"},{"label":"Inputs / Outputs","value":"USB-C · 3.5 mm & 4.4 mm"}]'::jsonb,
  '[{"id":"rev-dac-1","author":"Liam Gallagher-Cho","role":"Foley Recordist","rating":5,"date":"Nov 2026","verifiedVariant":"Brushed Titanium","comment":"Drives Studio Pro via the balanced 4.4 mm jack with authoritative sub-bass grip and zero hiss on sensitive IEMs."}]'::jsonb
),
(
  'valence-vault-case',
  'Valence Vault Case',
  'Accessories',
  'Sport Edition',
  'In Stock',
  34,
  array['case', 'travel', 'nylon', 'protective', 'waterproof', 'storage'],
  'Ballistic Nylon · Molded Velvet Shell',
  69,
  '/src/assets/images/product_valence_case_1795964347717.jpg',
  'Sport Edition',
  'Crush-resistant travel enclosure wrapped in 1680D ballistic nylon with a recessed magnetic cable tray and water-repellent YKK AquaGuard zipper.',
  'Obsidian Charcoal',
  array['Obsidian Charcoal'],
  null,
  4.8,
  139,
  'Frequent flyers commend the crush-resistant shell, AquaGuard weather sealing, and magnetic cable organizer tray.',
  '[{"label":"Exterior Shell","value":"EVA Core + 1680D Nylon"},{"label":"Interior Lining","value":"Micro-Velvet Acoustic Cradle"},{"label":"Dimensions","value":"225 × 190 × 68 mm"},{"label":"Weight","value":"215 g"}]'::jsonb,
  '[{"id":"rev-case-1","author":"Claire Tremblay","role":"Touring FOH Engineer","rating":5,"date":"Oct 2026","verifiedVariant":"Obsidian Charcoal","comment":"Tossed into overhead bins weekly alongside Pelican cases—the rigid EVA shell has kept my headphones spotless."}]'::jsonb
)
on conflict (id) do nothing;


-- 6. PROMOTE YOUR STORE OWNER ACCOUNT TO ADMIN:
-- After signing up a user in the app (e.g., owner@valence.audio), run:
--   update public.profiles set role = 'admin' where email = 'owner@valence.audio';
