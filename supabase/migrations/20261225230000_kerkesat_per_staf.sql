-- Berberët hyjnë ose regjistrohen si gjithë të tjerët, pa kod ftese. Kush hyn nga "Punon te Studio
-- Burimi?" i dërgon pronarit një kërkesë; bëhet staf vetëm kur pronari e pranon te Stafi, sepse
-- stafi i sheh klientët dhe telefonat e tyre.

create table if not exists public.kerkesat_e_stafit (
  profili_id uuid primary key references public.profilet (id) on delete cascade,
  krijuar_me timestamptz not null default now()
);

alter table public.kerkesat_e_stafit enable row level security;
revoke all on public.kerkesat_e_stafit from anon, authenticated;
grant select on public.kerkesat_e_stafit to authenticated;

drop policy if exists "Secili sheh kërkesën e vet" on public.kerkesat_e_stafit;
create policy "Secili sheh kërkesën e vet"
  on public.kerkesat_e_stafit for select to authenticated
  using (profili_id = (select auth.uid()));

-- Dërgon kërkesën. Kthen 'staf' kur llogaria është tashmë në staf, përndryshe 'ne_pritje'.
create or replace function public.kerko_te_behesh_staf()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_une uuid := (select auth.uid());
begin
  if v_une is null then
    raise exception 'Duhet të hysh në llogari' using errcode = '42501';
  end if;
  if public.eshte_anetar('7828d796-304f-4253-aa38-a748cbcd5365'::uuid) then
    return 'staf';
  end if;
  insert into public.kerkesat_e_stafit (profili_id) values (v_une)
  on conflict (profili_id) do nothing;
  return 'ne_pritje';
end;
$$;

-- Kërkesat e hapura, vetëm për pronarin.
create or replace function public.kerkesat_per_staf()
returns table (profili_id uuid, emri text, krijuar_me timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select k.profili_id, p.emri, k.krijuar_me
  from public.kerkesat_e_stafit k
  join public.profilet p on p.id = k.profili_id
  where public.eshte_pronar('7828d796-304f-4253-aa38-a748cbcd5365'::uuid)
  order by k.krijuar_me;
$$;

-- Pronari pranon ('berber' ose 'pronar') ose refuzon ('refuzo').
create or replace function public.vendos_kerkesen_per_staf(p_profili_id uuid, p_vendimi text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lokali uuid := '7828d796-304f-4253-aa38-a748cbcd5365'::uuid;
begin
  if not public.eshte_pronar(v_lokali) then
    raise exception 'Vetëm pronari e pranon stafin' using errcode = '42501';
  end if;
  if p_vendimi is null or p_vendimi not in ('berber', 'pronar', 'refuzo') then
    raise exception 'Vendim i panjohur' using errcode = '22023';
  end if;

  -- Pa kërkesë të hapur nuk shtohet askush.
  delete from public.kerkesat_e_stafit where profili_id = p_profili_id;
  if not found then
    raise exception 'Kërkesa nuk ekziston më' using errcode = 'P0002';
  end if;
  if p_vendimi = 'refuzo' then
    return;
  end if;

  insert into public.anetaret_e_lokalit (lokali_id, profili_id, roli, aktiv)
  values (v_lokali, p_profili_id, p_vendimi::public.roli_ne_lokal, true)
  on conflict (lokali_id, profili_id) do update
    set aktiv = true, roli = excluded.roli;
end;
$$;

revoke all on function public.kerko_te_behesh_staf() from public, anon;
revoke all on function public.kerkesat_per_staf() from public, anon;
revoke all on function public.vendos_kerkesen_per_staf(uuid, text) from public, anon;
grant execute on function public.kerko_te_behesh_staf() to authenticated;
grant execute on function public.kerkesat_per_staf() to authenticated;
grant execute on function public.vendos_kerkesen_per_staf(uuid, text) to authenticated;

-- Kodet e ftesës nuk përdoren më: as krijohen, as pranohen (edhe ato të papërdorura).
revoke execute on function public.krijo_ftesen(uuid, public.roli_ne_lokal) from public, anon, authenticated;
revoke execute on function public.prano_ftesen(text) from public, anon, authenticated;

-- Kontrolli: duhet të dalë një rresht me "true, true, false".
select
  has_function_privilege('authenticated', 'public.kerko_te_behesh_staf()', 'execute') as dergon_kerkese,
  (select relrowsecurity from pg_class where oid = 'public.kerkesat_e_stafit'::regclass) as e_mbrojtur,
  has_function_privilege('authenticated', 'public.prano_ftesen(text)', 'execute') as kodi_punon;
