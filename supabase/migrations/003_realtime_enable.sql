-- =============================================================================
-- Enable Supabase Realtime (postgres_changes) for live storefront & admin sync
-- =============================================================================

do $$
declare
  tbl text;
  tables text[] := array[
    'categories',
    'products',
    'product_images',
    'orders',
    'order_items',
    'custom_requests',
    'reviews',
    'coupons',
    'store_settings',
    'contact_messages',
    'profiles'
  ];
begin
  foreach tbl in array tables loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
