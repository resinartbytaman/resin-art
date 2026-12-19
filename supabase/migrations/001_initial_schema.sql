-- =============================================================================
-- Resin Art By TAMAN — Complete Production PostgreSQL Schema & RLS Policies
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Helper: Updated-at trigger
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles(email);
create index if not exists idx_profiles_role on public.profiles(role);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.email, ''),
    new.raw_user_meta_data->>'phone',
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin check helper (security definer avoids recursive RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Prevent non-admin users from escalating their own role
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only administrators can change user roles.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories(slug);
create index if not exists idx_categories_order on public.categories(display_order);

-- -----------------------------------------------------------------------------
-- 3. PRODUCTS
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  short_description text not null default '',
  description text not null default '',
  price_inr integer not null check (price_inr >= 0),
  original_price_inr integer check (original_price_inr is null or original_price_inr >= price_inr),
  sku text unique,
  stock_quantity integer not null default 10 check (stock_quantity >= 0),
  is_bestseller boolean not null default false,
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  is_customizable boolean not null default true,
  allow_reference_upload boolean not null default false,
  available_colors text[] not null default '{}',
  available_sizes text[] not null default '{}',
  materials text not null default 'UV-stabilised crystal clear epoxy resin, real dried botanicals, 24k imitation gold leaf',
  care_instructions text not null default 'Wipe gently with a soft damp microfibre cloth. Keep out of prolonged direct harsh sunlight and avoid abrasive cleaners or dishwashers.',
  specifications jsonb not null default '{}'::jsonb,
  delivery_days_min integer not null default 5,
  delivery_days_max integer not null default 8,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_bestseller on public.products(is_bestseller) where is_active = true;
create index if not exists idx_products_featured on public.products(is_featured) where is_active = true;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 4. PRODUCT IMAGES
-- -----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  display_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id, display_order);

-- -----------------------------------------------------------------------------
-- 5. ADDRESSES
-- -----------------------------------------------------------------------------
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text default '',
  city text not null,
  state text not null,
  pin_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_addresses_user on public.addresses(user_id);

-- -----------------------------------------------------------------------------
-- 6. ORDERS
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  subtotal_inr integer not null check (subtotal_inr >= 0),
  shipping_inr integer not null default 0 check (shipping_inr >= 0),
  discount_inr integer not null default 0 check (discount_inr >= 0),
  coupon_code text,
  total_inr integer not null check (total_inr >= 0),
  payment_method text not null default 'upi' check (payment_method in ('upi', 'cod', 'razorpay')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  order_status text not null default 'order_placed' check (
    order_status in (
      'order_placed',
      'payment_confirmed',
      'crafting_in_progress',
      'quality_check',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled'
    )
  ),
  upi_app text,
  upi_utr_number text,
  payment_screenshot_url text,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  tracking_number text,
  tracking_carrier text,
  tracking_url text,
  estimated_delivery_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_status on public.orders(order_status);
create index if not exists idx_orders_created on public.orders(created_at desc);

alter table public.orders add column if not exists upi_app text;
alter table public.orders add column if not exists upi_utr_number text;
alter table public.orders add column if not exists payment_screenshot_url text;
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('upi', 'cod', 'razorpay'));

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 7. ORDER ITEMS
-- -----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_image text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price_inr integer not null check (unit_price_inr >= 0),
  selected_color text,
  selected_size text,
  personalization_text text,
  custom_instructions text,
  reference_image_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- -----------------------------------------------------------------------------
-- 8. CART ITEMS
-- -----------------------------------------------------------------------------
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  selected_color text,
  selected_size text,
  personalization_text text,
  reference_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cart_items_user on public.cart_items(user_id);

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 9. WISHLISTS
-- -----------------------------------------------------------------------------
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_wishlists_user on public.wishlists(user_id);

-- -----------------------------------------------------------------------------
-- 10. CUSTOM REQUESTS
-- -----------------------------------------------------------------------------
create table if not exists public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  email text not null,
  whatsapp_number text not null,
  category_name text not null,
  desired_dimensions text,
  preferred_color text,
  personalization_details text not null,
  budget_range text,
  required_delivery_date date,
  reference_images text[] not null default '{}',
  additional_instructions text,
  status text not null default 'new' check (
    status in ('new', 'reviewing', 'quoted', 'accepted', 'in_crafting', 'completed', 'declined')
  ),
  quoted_price_inr integer,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_custom_requests_code on public.custom_requests(request_code);
create index if not exists idx_custom_requests_user on public.custom_requests(user_id);
create index if not exists idx_custom_requests_status on public.custom_requests(status);

drop trigger if exists trg_custom_requests_updated_at on public.custom_requests;
create trigger trg_custom_requests_updated_at
  before update on public.custom_requests
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 11. REVIEWS
-- -----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  review_text text not null,
  review_images text[] not null default '{}',
  is_verified_purchase boolean not null default false,
  is_sample boolean not null default false,
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_product on public.reviews(product_id);
create index if not exists idx_reviews_approved on public.reviews(is_approved);

-- -----------------------------------------------------------------------------
-- 12. COUPONS
-- -----------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null default '',
  discount_type text not null check (discount_type in ('percentage', 'flat')),
  discount_value integer not null check (discount_value > 0),
  min_order_inr integer not null default 0,
  max_discount_inr integer,
  is_active boolean not null default true,
  expires_at timestamptz,
  usage_count integer not null default 0,
  usage_limit integer,
  created_at timestamptz not null default now()
);

create index if not exists idx_coupons_code on public.coupons(upper(code));

-- -----------------------------------------------------------------------------
-- 13. NEWSLETTER SUBSCRIBERS
-- -----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  subscribed_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 14. STORE SETTINGS & CONTACT ENQUIRIES (Operational config)
-- -----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Resin Art By TAMAN',
  tagline text not null default 'Every Creation Holds a Memory.',
  cod_enabled boolean not null default false,
  shipping_charge_inr integer not null default 99,
  free_shipping_threshold_inr integer not null default 1499,
  whatsapp_number text not null default '+91-8926160600',
  support_email text not null default 'resinartbytaman@gmail.com',
  instagram_url text not null default 'https://instagram.com/resinartbytaman',
  studio_address text not null default 'Near GYM, B-Block Tilkanagar, Bondamunda, Rourkela 770032, Odisha',
  upi_id text not null default '',
  upi_payee_name text not null default 'SHILA DEVI',
  upi_qr_url text not null default '/images/phonepe-qr.png',
  landing_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.store_settings add column if not exists upi_id text not null default '';
alter table public.store_settings add column if not exists upi_payee_name text not null default 'SHILA DEVI';
alter table public.store_settings add column if not exists upi_qr_url text not null default '/images/phonepe-qr.png';
alter table public.store_settings add column if not exists landing_config jsonb not null default '{}'::jsonb;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'replied', 'archived')),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.custom_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.coupons enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.store_settings enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_admin());

-- Categories (public read active, admin full)
drop policy if exists "Public can view active categories" on public.categories;
create policy "Public can view active categories" on public.categories
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Products (public read active, admin full)
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products" on public.products
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- Product Images
drop policy if exists "Public can view product images" on public.product_images;
create policy "Public can view product images" on public.product_images
  for select using (true);
drop policy if exists "Admins can manage product images" on public.product_images;
create policy "Admins can manage product images" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

-- Addresses
drop policy if exists "Users manage own addresses" on public.addresses;
create policy "Users manage own addresses" on public.addresses
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- Orders (users read own orders; customers can place pending UPI/COD orders; admins manage all)
drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Customers can place pending orders" on public.orders;
create policy "Customers can place pending orders" on public.orders
  for insert with check (
    (user_id is null or auth.uid() = user_id)
    and payment_status = 'pending'
    and order_status = 'order_placed'
  );
drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

-- Order Items
drop policy if exists "Users read own order items" on public.order_items;
create policy "Users read own order items" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists "Customers can insert order items" on public.order_items;
create policy "Customers can insert order items" on public.order_items
  for insert with check (true);
drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

-- Cart Items
drop policy if exists "Users manage own cart" on public.cart_items;
create policy "Users manage own cart" on public.cart_items
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Wishlists
drop policy if exists "Users manage own wishlist" on public.wishlists;
create policy "Users manage own wishlist" on public.wishlists
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Custom Requests
drop policy if exists "Users view own custom requests" on public.custom_requests;
create policy "Users view own custom requests" on public.custom_requests
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Anyone can submit custom request" on public.custom_requests;
create policy "Anyone can submit custom request" on public.custom_requests
  for insert with check (user_id is null or auth.uid() = user_id);
drop policy if exists "Admins manage custom requests" on public.custom_requests;
create policy "Admins manage custom requests" on public.custom_requests
  for update using (public.is_admin());
drop policy if exists "Admins delete custom requests" on public.custom_requests;
create policy "Admins delete custom requests" on public.custom_requests
  for delete using (public.is_admin());

-- Reviews
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews
  for select using (is_approved = true or public.is_admin());
drop policy if exists "Authenticated users submit reviews" on public.reviews;
create policy "Authenticated users submit reviews" on public.reviews
  for insert with check (auth.uid() = user_id and is_sample = false);
drop policy if exists "Admins manage reviews" on public.reviews;
create policy "Admins manage reviews" on public.reviews
  for all using (public.is_admin()) with check (public.is_admin());

-- Coupons (active coupons readable for validation, admin full)
drop policy if exists "Public read active coupons" on public.coupons;
create policy "Public read active coupons" on public.coupons
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

-- Newsletter
drop policy if exists "Anyone can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Anyone can subscribe to newsletter" on public.newsletter_subscribers
  for insert with check (true);
drop policy if exists "Admins view newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins view newsletter subscribers" on public.newsletter_subscribers
  for select using (public.is_admin());

-- Store settings
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings
  for select using (true);
drop policy if exists "Admins update store settings" on public.store_settings;
create policy "Admins update store settings" on public.store_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- Contact messages
drop policy if exists "Anyone can send contact message" on public.contact_messages;
create policy "Anyone can send contact message" on public.contact_messages
  for insert with check (true);
drop policy if exists "Admins manage contact messages" on public.contact_messages;
create policy "Admins manage contact messages" on public.contact_messages
  for all using (public.is_admin()) with check (public.is_admin());

-- =============================================================================
-- SECURE RPC: ORDER TRACKING BY ORDER NUMBER + EMAIL/PHONE
-- =============================================================================
create or replace function public.track_order(p_order_number text, p_contact text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_items jsonb;
  v_clean_contact text := lower(trim(p_contact));
  v_clean_digits text := regexp_replace(trim(p_contact), '\D', '', 'g');
begin
  select * into v_order
  from public.orders
  where upper(order_number) = upper(trim(p_order_number))
    and (
      lower(trim(customer_email)) = v_clean_contact
      or (
        length(v_clean_digits) >= 8
        and right(regexp_replace(customer_phone, '\D', '', 'g'), 10) = right(v_clean_digits, 10)
      )
    )
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'product_name', product_name,
    'product_image', product_image,
    'quantity', quantity,
    'unit_price_inr', unit_price_inr,
    'selected_color', selected_color,
    'selected_size', selected_size,
    'personalization_text', personalization_text
  )), '[]'::jsonb)
  into v_items
  from public.order_items
  where order_id = v_order.id;

  return jsonb_build_object(
    'order_number', v_order.order_number,
    'customer_name', v_order.customer_name,
    'order_status', v_order.order_status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'total_inr', v_order.total_inr,
    'tracking_number', v_order.tracking_number,
    'tracking_carrier', v_order.tracking_carrier,
    'tracking_url', v_order.tracking_url,
    'estimated_delivery_date', v_order.estimated_delivery_date,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'city', v_order.shipping_address->>'city',
    'state', v_order.shipping_address->>'state',
    'items', v_items
  );
end;
$$;

-- =============================================================================
-- STORAGE BUCKETS
-- =============================================================================
insert into storage.buckets (id, name, public)
values
  ('product-images', 'product-images', true),
  ('custom-references', 'custom-references', false)
on conflict (id) do nothing;

drop policy if exists "Public read product-images" on storage.objects;
create policy "Public read product-images" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "Admins upload product-images" on storage.objects;
create policy "Admins upload product-images" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins delete product-images" on storage.objects;
create policy "Admins delete product-images" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Anyone can upload custom references" on storage.objects;
create policy "Anyone can upload custom references" on storage.objects
  for insert with check (bucket_id = 'custom-references');

drop policy if exists "Admins and owners read custom references" on storage.objects;
create policy "Admins and owners read custom references" on storage.objects
  for select using (
    bucket_id = 'custom-references'
    and (public.is_admin() or auth.uid()::text = (storage.foldername(name))[1])
  );
