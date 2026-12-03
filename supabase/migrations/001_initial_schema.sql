begin;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  state text not null,
  country text not null default 'India',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  description text,
  created_at timestamptz not null default now(),
  unique (name, state, country)
);

create table public.attractions (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_id text not null,
  name text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  category text,
  description text,
  source_url text,
  fetched_at timestamptz not null default now(),
  unique (provider, external_id)
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  destination_id uuid not null references public.destinations on delete restrict,
  origin text not null,
  title text not null check (length(trim(title)) > 0),
  start_date date not null,
  end_date date not null,
  travellers int not null check (travellers > 0),
  total_budget numeric(12,2) not null check (total_budget >= 0),
  currency char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'planned' check (status in ('planned','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  attraction_id uuid references public.attractions on delete set null,
  day_number int not null check (day_number >= 1),
  custom_title text not null check (length(trim(custom_title)) > 0),
  notes text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.travel_quotes (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  transport_type text not null check (transport_type in ('flight','train','bus','hotel','other')),
  provider text not null,
  origin text,
  destination text not null,
  travel_date date not null,
  price numeric(12,2) not null check (price > 0),
  price_basis text not null check (price_basis in ('total','per_person','per_night')),
  currency char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  source_url text not null check (source_url ~* '^https?://'),
  observed_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create table public.price_observations (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.travel_quotes on delete cascade,
  price numeric(12,2) not null check (price > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  observed_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  category text not null check (category in ('transportation','accommodation','food','activities','shopping','other')),
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  expense_date date not null,
  created_at timestamptz not null default now()
);

create index on public.trips (user_id);
create index on public.trips (destination_id);
create index on public.itinerary_items (trip_id, day_number, sort_order);
create index on public.itinerary_items (attraction_id);
create index on public.travel_quotes (trip_id);
create index on public.price_observations (quote_id, observed_at);
create index on public.expenses (trip_id);

-- Itinerary day must fall inside the trip
create function public.check_itinerary_day() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.day_number > (select end_date - start_date + 1 from public.trips where id = new.trip_id) then
    raise exception 'day_number is outside the trip dates' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger itinerary_day before insert or update on public.itinerary_items
  for each row execute function public.check_itinerary_day();

-- A trip cannot be shortened past existing items; also keeps updated_at current
create function public.check_trip_update() returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.itinerary_items
             where trip_id = new.id and day_number > new.end_date - new.start_date + 1) then
    raise exception 'itinerary items exist beyond the new dates' using errcode = 'check_violation';
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger trip_update before update on public.trips
  for each row execute function public.check_trip_update();

-- Every new or changed price becomes an observation
create function public.record_price() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or (new.price, new.currency, new.observed_at)
       is distinct from (old.price, old.currency, old.observed_at) then
    insert into public.price_observations (quote_id, price, currency, observed_at)
    values (new.id, new.price, new.currency, new.observed_at);
  end if;
  return new;
end $$;
create trigger quote_price after insert or update on public.travel_quotes
  for each row execute function public.record_price();

-- Create a profile on signup
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (id) select id from auth.users;

alter table public.profiles enable row level security;
alter table public.destinations enable row level security;
alter table public.attractions enable row level security;
alter table public.trips enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.travel_quotes enable row level security;
alter table public.price_observations enable row level security;
alter table public.expenses enable row level security;

revoke all on public.profiles, public.destinations, public.attractions, public.trips,
  public.itinerary_items, public.travel_quotes, public.price_observations, public.expenses
  from anon, authenticated;
grant select on public.destinations, public.attractions to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.trips, public.itinerary_items,
  public.travel_quotes, public.expenses to authenticated;
grant select, insert on public.price_observations to authenticated;

create policy "public read" on public.destinations for select using (true);
create policy "public read" on public.attractions for select using (true);

create policy "own profile" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "own trips" on public.trips for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own itinerary" on public.itinerary_items for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()));
create policy "own quotes" on public.travel_quotes for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()));
create policy "own expenses" on public.expenses for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()));
-- travel_quotes RLS already limits this subquery to the user's own quotes
create policy "own observations" on public.price_observations for all to authenticated
  using (exists (select 1 from public.travel_quotes q where q.id = quote_id))
  with check (exists (select 1 from public.travel_quotes q where q.id = quote_id));

commit;