-- Burimi dhe Behari janë në staf pa llogari (20261216090000). Kur njëri regjistrohet dhe pronari e
-- pranon, llogaria e re merr terminet, orarin, pushimet, vlerësimet dhe punimet e rreshtit pa
-- llogari, dhe ai rresht hiqet, që berberi të mos dalë dy herë.

-- Stafi pa llogari: pa email dhe pa telefon askush nuk mund të hyjë me ta. Vetëm për pronarin.
create or replace function public.stafi_pa_llogari()
returns table (profili_id uuid, emri text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.profili_id, p.emri
  from public.anetaret_e_lokalit a
  join public.profilet p on p.id = a.profili_id
  join auth.users u on u.id = a.profili_id
  where a.lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'::uuid
    and a.roli = 'berber'
    and coalesce(u.email, '') = '' and coalesce(u.phone, '') = ''
    and public.eshte_pronar('7828d796-304f-4253-aa38-a748cbcd5365'::uuid)
  order by p.emri;
$$;

-- E njëjta si më parë, por pronari mund të tregojë edhe kush është berberi (p_i_vjetri).
drop function if exists public.vendos_kerkesen_per_staf(uuid, text);

create or replace function public.vendos_kerkesen_per_staf(
  p_profili_id uuid,
  p_vendimi text,
  p_i_vjetri uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lokali uuid := '7828d796-304f-4253-aa38-a748cbcd5365'::uuid;
  v_orar_i_vecante boolean;
  v_lista uuid[];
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

  if p_i_vjetri is null then
    return;
  end if;

  -- Merret vetëm vendi i dikujt pa llogari, kurrë i një berberi që hyn vetë.
  if not exists (select 1 from public.stafi_pa_llogari() s where s.profili_id = p_i_vjetri)
     or p_i_vjetri = p_profili_id then
    raise exception 'Ky berber ka llogari ose nuk është në staf' using errcode = '22023';
  end if;

  select orar_i_vecante into v_orar_i_vecante
  from public.anetaret_e_lokalit
  where lokali_id = v_lokali and profili_id = p_i_vjetri
  for update;

  if v_orar_i_vecante then
    delete from public.oraret_e_stafit where lokali_id = v_lokali and profili_id = p_profili_id;
    update public.oraret_e_stafit set profili_id = p_profili_id
    where lokali_id = v_lokali and profili_id = p_i_vjetri;
    update public.anetaret_e_lokalit set orar_i_vecante = true
    where lokali_id = v_lokali and profili_id = p_profili_id;
  end if;
  update public.pushimet_e_stafit set profili_id = p_profili_id where profili_id = p_i_vjetri;

  -- Ndërrimi i berberit te termini do ta shënonte listën e pritjes sikur u lirua një orë; këtu nuk
  -- lirohet asgjë, ndaj ata që ende presin mbeten në pritje.
  select array_agg(id) into v_lista
  from public.lista_e_pritjes where lokali_id = v_lokali and njoftuar_me is null;

  update public.terminet set berberi_id = p_profili_id where berberi_id = p_i_vjetri;

  update public.lista_e_pritjes set njoftuar_me = null where id = any (v_lista);
  update public.lista_e_pritjes set berberi_id = p_profili_id where berberi_id = p_i_vjetri;
  update public.vleresimet set berberi_id = p_profili_id where berberi_id = p_i_vjetri;
  update public.portofoli set berberi_id = p_profili_id where berberi_id = p_i_vjetri;

  -- Rreshti pa llogari mbeti bosh: hiqet bashkë me profilin dhe anëtarësinë.
  delete from auth.users where id = p_i_vjetri;
end;
$$;

revoke all on function public.stafi_pa_llogari() from public, anon;
revoke all on function public.vendos_kerkesen_per_staf(uuid, text, uuid) from public, anon;
grant execute on function public.stafi_pa_llogari() to authenticated;
grant execute on function public.vendos_kerkesen_per_staf(uuid, text, uuid) to authenticated;

-- Kontrolli: duhet të dalë një rresht me "true, false, 2".
select
  has_function_privilege('authenticated', 'public.vendos_kerkesen_per_staf(uuid, text, uuid)', 'execute') as pronari_pranon,
  has_function_privilege('anon', 'public.stafi_pa_llogari()', 'execute') as e_hapur,
  (select count(*) from public.anetaret_e_lokalit a join auth.users u on u.id = a.profili_id
   where a.lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
     and coalesce(u.email, '') = '' and coalesce(u.phone, '') = '') as pa_llogari;
