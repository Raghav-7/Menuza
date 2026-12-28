-- Menuza Lite: functions the application calls.

-- Everything a customer needs, in one request, with public fields only.
-- Definer rights because anon has no table access. A draft is returned only to its owner.
create function public.get_public_menu(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'business', jsonb_build_object(
      'id', b.id, 'slug', b.slug, 'name', b.name,
      'description', b.description, 'description_ta', b.description_ta,
      'address', b.address, 'phone', b.phone, 'whatsapp', b.whatsapp,
      'opening_hours', b.opening_hours, 'logo_path', b.logo_path, 'cover_path', b.cover_path,
      'default_language', b.default_language, 'theme', b.theme, 'status', b.status
    ),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name_en', c.name_en, 'name_ta', c.name_ta
      ) order by c.position, c.created_at)
      from public.menu_categories c where c.business_id = b.id and c.enabled
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'category_id', i.category_id, 'name_en', i.name_en, 'name_ta', i.name_ta,
        'description_en', i.description_en, 'description_ta', i.description_ta,
        'price', i.price, 'food_type', i.food_type, 'available', i.available,
        'image_path', i.image_path, 'ingredients', i.ingredients, 'allergens', i.allergens,
        'serving_g', i.serving_g, 'calories', i.calories, 'protein_g', i.protein_g,
        'carbs_g', i.carbs_g, 'fat_g', i.fat_g
      ) order by i.position, i.created_at)
      from public.menu_items i
      join public.menu_categories c on c.id = i.category_id and c.enabled
      where i.business_id = b.id
    ), '[]'::jsonb)
  )
  from public.businesses b
  where b.slug = p_slug and (b.status = 'published' or b.owner_id = (select auth.uid()));
$$;

-- The only way to write analytics. Anything that does not check out is dropped quietly:
-- a customer's menu must never fail because of a counter.
create function public.track_event(
  p_business_id uuid,
  p_event_type text,
  p_language text,
  p_item_id uuid default null,
  p_table_code text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_table text;
begin
  select b.owner_id into v_owner from public.businesses b
  where b.id = p_business_id and b.status = 'published';
  if not found then return; end if;

  -- An owner checking their own menu is not customer interest.
  if v_owner = (select auth.uid()) then return; end if;

  if p_event_type is null
    or p_event_type not in ('menu_open', 'item_view', 'language_select', 'whatsapp_click')
    or p_language is null or p_language not in ('en', 'ta') then
    return;
  end if;

  if p_event_type = 'item_view' then
    perform 1 from public.menu_items i where i.id = p_item_id and i.business_id = p_business_id;
    if not found then return; end if;
  end if;

  -- Only tables the owner created are recorded, so a typed URL cannot invent one.
  select t.code into v_table from public.restaurant_tables t
  where t.business_id = p_business_id and t.code = upper(p_table_code);

  -- A ceiling on what a script could add to one restaurant.
  if (select count(*) from (
        select 1 from public.analytics_events e
        where e.business_id = p_business_id and e.created_at > now() - interval '1 minute'
        limit 300
      ) recent) >= 300 then
    return;
  end if;

  insert into public.analytics_events (business_id, event_type, item_id, language, table_code)
  values (
    p_business_id, p_event_type,
    case when p_event_type = 'item_view' then p_item_id end,
    p_language, v_table
  );
end $$;

-- Runs with the caller's rights: row level security limits it to the owner's events.
-- p_days: 1 = today, 7, 30; null = since the beginning (no series). Days are Indian days.
create function public.get_analytics(p_business_id uuid, p_days integer default null) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  c_tz constant text := 'Asia/Kolkata';
  v_today timestamp := date_trunc('day', now() at time zone c_tz);
  v_from timestamptz;
  v_series jsonb := '[]'::jsonb;
  v_result jsonb;
begin
  if p_days is not null and (p_days < 1 or p_days > 366) then
    raise exception 'p_days must be between 1 and 366' using errcode = '22023';
  end if;
  v_from := case when p_days is null then '-infinity'::timestamptz
    else (v_today - make_interval(days => p_days - 1)) at time zone c_tz end;

  if p_days = 1 then
    select jsonb_agg(jsonb_build_object('bucket', to_char(s.t, 'HH24:MI'), 'opens', coalesce(e.n, 0)) order by s.t)
    into v_series
    from generate_series(v_today, v_today + interval '23 hours', interval '1 hour') s(t)
    left join (
      select date_trunc('hour', a.created_at at time zone c_tz) t, count(*) n
      from public.analytics_events a
      where a.business_id = p_business_id and a.event_type = 'menu_open' and a.created_at >= v_from
      group by 1
    ) e on e.t = s.t;
  elsif p_days is not null then
    select jsonb_agg(jsonb_build_object('bucket', to_char(s.t, 'YYYY-MM-DD'), 'opens', coalesce(e.n, 0)) order by s.t)
    into v_series
    from generate_series(v_today - make_interval(days => p_days - 1), v_today, interval '1 day') s(t)
    left join (
      select date_trunc('day', a.created_at at time zone c_tz) t, count(*) n
      from public.analytics_events a
      where a.business_id = p_business_id and a.event_type = 'menu_open' and a.created_at >= v_from
      group by 1
    ) e on e.t = s.t;
  end if;

  with ev as (
    select * from public.analytics_events a
    where a.business_id = p_business_id and a.created_at >= v_from
  )
  select jsonb_build_object(
    'menu_opens', count(*) filter (where event_type = 'menu_open'),
    'item_views', count(*) filter (where event_type = 'item_view'),
    'whatsapp_clicks', count(*) filter (where event_type = 'whatsapp_click'),
    'opened_in', jsonb_build_object(
      'en', count(*) filter (where event_type = 'menu_open' and language = 'en'),
      'ta', count(*) filter (where event_type = 'menu_open' and language = 'ta')),
    'switched_to', jsonb_build_object(
      'en', count(*) filter (where event_type = 'language_select' and language = 'en'),
      'ta', count(*) filter (where event_type = 'language_select' and language = 'ta')),
    'series', v_series,
    'top_items', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', t.id, 'name_en', t.name_en, 'views', t.n)
        order by t.n desc, t.name_en)
      from (
        select i.id, i.name_en, count(*) n
        from ev join public.menu_items i on i.id = ev.item_id
        where ev.event_type = 'item_view'
        group by i.id, i.name_en order by count(*) desc, i.name_en limit 10
      ) t
    ), '[]'::jsonb),
    'tables', coalesce((
      select jsonb_agg(jsonb_build_object('code', t.table_code, 'opens', t.opens, 'whatsapp_clicks', t.clicks)
        order by t.opens desc, t.table_code)
      from (
        select table_code,
          count(*) filter (where event_type = 'menu_open') opens,
          count(*) filter (where event_type = 'whatsapp_click') clicks
        from ev where table_code is not null group by table_code
      ) t
    ), '[]'::jsonb)
  ) into v_result from ev;
  return v_result;
end $$;

-- Says only yes or no, so it reveals nothing a public menu URL does not.
create function public.is_slug_available(p_slug text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.businesses b
    where b.slug = p_slug and b.owner_id is distinct from (select auth.uid())
  );
$$;

-- Moves the dishes to p_move_to, or deletes them with the category when it is null.
-- Deleting needs the number of dishes the owner was shown, so that a dish added meanwhile in
-- another window is never lost without being asked about.
-- Caller's rights: another restaurant's ids simply match nothing.
create function public.delete_category(p_category_id uuid, p_move_to uuid default null, p_dish_count integer default 0) returns void
language plpgsql set search_path = '' as $$
begin
  if p_move_to = p_category_id then
    raise exception 'Choose a different category for the dishes' using errcode = '22023';
  end if;
  -- Holds back new dishes for this category until we are done.
  perform 1 from public.menu_categories c where c.id = p_category_id for update;
  if p_move_to is null then
    if (select count(*) from public.menu_items i where i.category_id = p_category_id) is distinct from p_dish_count then
      raise exception 'The dishes in this category have changed' using errcode = 'MZ001';
    end if;
    delete from public.menu_items i where i.category_id = p_category_id;
  else
    update public.menu_items i set category_id = p_move_to where i.category_id = p_category_id;
  end if;
  delete from public.menu_categories c where c.id = p_category_id;
  if not found then
    raise exception 'Category not found' using errcode = 'P0002';
  end if;
end $$;

create function public.reorder_categories(p_ids uuid[]) returns void
language sql set search_path = '' as $$
  update public.menu_categories c set position = o.n - 1
  from unnest(p_ids) with ordinality o(id, n) where c.id = o.id;
$$;

create function public.reorder_items(p_ids uuid[]) returns void
language sql set search_path = '' as $$
  update public.menu_items i set position = o.n - 1
  from unnest(p_ids) with ordinality o(id, n) where i.id = o.id;
$$;

-- Functions are executable by everyone unless revoked.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_public_menu(text) to anon, authenticated;
grant execute on function public.track_event(uuid, text, text, uuid, text) to anon, authenticated;
grant execute on function
  public.is_valid_opening_hours(jsonb),
  public.is_slug_available(text), public.get_analytics(uuid, integer),
  public.delete_category(uuid, uuid, integer), public.reorder_categories(uuid[]), public.reorder_items(uuid[])
  to authenticated;
