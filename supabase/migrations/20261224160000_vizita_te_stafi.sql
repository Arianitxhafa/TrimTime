-- Studio Burimi · disa shërbime në një rezervim = një termin edhe te stafi
--
-- Klienti që rezervon disa shërbime ka një rresht për secilin. Te klienti ato tashmë bashkohen në një
-- kartë; këtu bëhet e njëjta gjë për stafin:
--   * Sot, kalendari dhe historiku i klientit marrin kolonën `vizita`, me të cilën aplikacioni i bashkon;
--   * pagesa shënohet një herë për të gjitha shërbimet;
--   * zhvendosja nga stafi i lëviz të gjitha shërbimet (edhe te një berber tjetër);
--   * check-in me QR i tregon të gjitha shërbimet.
-- Përditësohet edhe përshkrimi i Studios: tani punojnë Burimi, Bujari dhe Behari.
-- Ekzekutohet pas 20261224150000.

begin;

-- Shërbimet e rezervuara bashkë nga i njëjti klient kanë të njëjtin çast krijimi. Terminet që i shton
-- stafi (pa llogari klienti) mbeten gjithmonë veç.
create or replace function public.vizita_e_terminit(t public.terminet)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when t.klienti_id is null then t.id::text
    else t.klienti_id::text || '|' || extract(epoch from t.krijuar_me)::text
  end;
$$;

revoke all on function public.vizita_e_terminit(public.terminet) from public, anon, authenticated;

-- Të gjitha shërbimet e së njëjtës vizitë te i njëjti berber. Vetëm për funksionet e tjera të serverit.
create or replace function public.idte_e_vizites(p_termini_id uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_agg(x.id)
  from public.terminet t
  join public.terminet x
    on x.id = t.id
    or (x.klienti_id = t.klienti_id and x.lokali_id = t.lokali_id
        and x.krijuar_me = t.krijuar_me and x.berberi_id = t.berberi_id)
  where t.id = p_termini_id;
$$;

revoke all on function public.idte_e_vizites(uuid) from public, anon, authenticated;

-- Kolona e re ndryshon formën e tabelave që kthehen, ndaj tre funksionet krijohen nga e para.
drop function if exists public.terminet_e_lokalit(uuid, date);
create function public.terminet_e_lokalit(p_lokali_id uuid, p_data date)
returns table (
  id uuid,
  klienti_id uuid,
  klienti_emri text,
  klienti_telefoni text,
  sherbimi_id uuid,
  sherbimi_emri text,
  kohezgjatja_min integer,
  berberi_id uuid,
  berberi_emri text,
  fillon_me timestamptz,
  ora_lokale text,
  statusi public.statusi_terminit,
  cmimi_centa integer,
  shenime text,
  klienti_celesi text,
  cmimi_baze_centa integer,
  zbritja_centa integer,
  promocioni_titulli text,
  shperblim boolean,
  paguar_me timestamptz,
  menyra_e_pageses public.menyra_e_pageses,
  shperblime_te_disponueshme integer,
  foto_stili text,
  arriti_me timestamptz,
  vizita text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.klienti_id,
    coalesce(nullif(k.emri, ''), t.emri_klientit, '—'),
    coalesce(k.telefoni, t.telefoni_klientit),
    t.sherbimi_id,
    s.emri,
    s.kohezgjatja_min,
    t.berberi_id,
    b.emri,
    t.fillon_me,
    to_char(t.fillon_me at time zone l.zona_kohore, 'HH24:MI'),
    t.statusi,
    t.cmimi_centa,
    t.shenime,
    c.celesi,
    coalesce(t.cmimi_baze_centa, t.cmimi_centa),
    t.zbritja_centa,
    pr.titulli,
    t.shperblim,
    t.paguar_me,
    t.menyra_e_pageses,
    (select bs.te_disponueshme from public.besnikeria_e_klientit(t.lokali_id, c.celesi) bs),
    t.foto_stili,
    t.arriti_me,
    public.vizita_e_terminit(t)
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  join public.sherbimet s on s.id = t.sherbimi_id
  join public.profilet b on b.id = t.berberi_id
  left join public.profilet k on k.id = t.klienti_id
  left join public.promocionet pr on pr.id = t.promocioni_id
  cross join lateral (
    select public.celesi_i_klientit(t.klienti_id, coalesce(nullif(k.emri, ''), t.emri_klientit), coalesce(k.telefoni, t.telefoni_klientit)) as celesi
  ) c
  where t.lokali_id = p_lokali_id
    and public.eshte_anetar(p_lokali_id)
    and (t.fillon_me at time zone l.zona_kohore)::date = p_data
  order by t.fillon_me;
$$;
revoke all on function public.terminet_e_lokalit(uuid, date) from public, anon;
grant execute on function public.terminet_e_lokalit(uuid, date) to authenticated, service_role;

drop function if exists public.terminet_e_periudhes(uuid, date, date);
create function public.terminet_e_periudhes(p_lokali_id uuid, p_nga date, p_deri date)
returns table (
  id uuid,
  klienti_emri text,
  sherbimi_emri text,
  kohezgjatja_min integer,
  berberi_id uuid,
  berberi_emri text,
  fillon_me timestamptz,
  data_lokale text,
  ora_lokale text,
  minuta_e_dites integer,
  statusi public.statusi_terminit,
  cmimi_centa integer,
  vizita text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    coalesce(nullif(k.emri, ''), t.emri_klientit, '—'),
    s.emri,
    s.kohezgjatja_min,
    t.berberi_id,
    b.emri,
    t.fillon_me,
    to_char(t.fillon_me at time zone l.zona_kohore, 'YYYY-MM-DD'),
    to_char(t.fillon_me at time zone l.zona_kohore, 'HH24:MI'),
    (extract(hour from t.fillon_me at time zone l.zona_kohore) * 60
      + extract(minute from t.fillon_me at time zone l.zona_kohore))::integer,
    t.statusi,
    t.cmimi_centa,
    public.vizita_e_terminit(t)
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  join public.sherbimet s on s.id = t.sherbimi_id
  join public.profilet b on b.id = t.berberi_id
  left join public.profilet k on k.id = t.klienti_id
  where t.lokali_id = p_lokali_id
    and public.eshte_anetar(p_lokali_id)
    and (t.fillon_me at time zone l.zona_kohore)::date between p_nga and least(p_deri, p_nga + 31)
  order by t.fillon_me;
$$;
revoke all on function public.terminet_e_periudhes(uuid, date, date) from public, anon;
grant execute on function public.terminet_e_periudhes(uuid, date, date) to authenticated, service_role;

drop function if exists public.historiku_i_klientit(uuid, text);
create function public.historiku_i_klientit(p_lokali_id uuid, p_celesi text)
returns table (
  id uuid,
  data_lokale text,
  ora_lokale text,
  sherbimi_emri text,
  berberi_emri text,
  statusi public.statusi_terminit,
  cmimi_centa integer,
  shenime text,
  vizita text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    to_char(t.fillon_me at time zone l.zona_kohore, 'YYYY-MM-DD'),
    to_char(t.fillon_me at time zone l.zona_kohore, 'HH24:MI'),
    s.emri,
    b.emri,
    t.statusi,
    t.cmimi_centa,
    t.shenime,
    public.vizita_e_terminit(t)
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  join public.sherbimet s on s.id = t.sherbimi_id
  join public.profilet b on b.id = t.berberi_id
  left join public.profilet k on k.id = t.klienti_id
  where t.lokali_id = p_lokali_id
    and public.eshte_anetar(p_lokali_id)
    and public.celesi_i_klientit(t.klienti_id, coalesce(nullif(k.emri, ''), t.emri_klientit), coalesce(k.telefoni, t.telefoni_klientit)) = p_celesi
  order by t.fillon_me desc
  limit 200;
$$;
revoke all on function public.historiku_i_klientit(uuid, text) from public, anon;
grant execute on function public.historiku_i_klientit(uuid, text) to authenticated, service_role;

create or replace function public.regjistro_pagesen(p_termini_id uuid, p_menyra public.menyra_e_pageses)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_termini public.terminet%rowtype;
begin
  select * into v_termini from public.terminet where id = p_termini_id for update;
  if not found or not public.eshte_anetar(v_termini.lokali_id) then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;

  if p_menyra is null then
    update public.terminet set paguar_me = null, menyra_e_pageses = null
    where id = any (public.idte_e_vizites(p_termini_id));
    return;
  end if;

  if v_termini.statusi not in ('ne_pritje', 'konfirmuar', 'perfunduar') then
    raise exception 'Termini nuk mund të ndryshohet' using errcode = 'TT003';
  end if;

  -- Pagesa do të thotë që klienti erdhi dhe shërbimi u krye.
  update public.terminet
  set paguar_me = now(),
      menyra_e_pageses = p_menyra,
      statusi = 'perfunduar'
  where id = any (public.idte_e_vizites(p_termini_id))
    and statusi in ('ne_pritje', 'konfirmuar', 'perfunduar')
    and paguar_me is null;
end;
$$;

create or replace function public.bej_check_in(p_lokali_id uuid)
returns table (termini_id uuid, ora_lokale text, sherbimi_emri text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_klienti uuid := (select auth.uid());
  v_id uuid;
begin
  if v_klienti is null then
    raise exception 'Duhet të hysh në llogari' using errcode = '42501';
  end if;

  select t.id into v_id
  from public.terminet t
  where t.lokali_id = p_lokali_id
    and t.klienti_id = v_klienti
    and t.statusi in ('ne_pritje', 'konfirmuar')
    and t.fillon_me between now() - interval '2 hours' and now() + interval '3 hours'
  order by abs(extract(epoch from t.fillon_me - now()))
  limit 1;

  if v_id is null then
    raise exception 'Nuk ke termin sot në këtë lokal' using errcode = 'TT007';
  end if;

  update public.terminet set arriti_me = coalesce(arriti_me, now()) where id = v_id;

  return query
  select t.id, to_char(t.fillon_me at time zone l.zona_kohore, 'HH24:MI'), (
    select string_agg(s.emri, ' + ' order by x.fillon_me)
    from public.terminet x
    join public.sherbimet s on s.id = x.sherbimi_id
    where x.id = any (public.idte_e_vizites(v_id)) and x.statusi in ('ne_pritje', 'konfirmuar')
  )
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  where t.id = v_id;
end;
$$;

-- Oraret ku stafi mund ta zhvendosë terminin me të gjitha shërbimet, te berberi i zgjedhur. Rregullat
-- janë si te oraret_e_lira për stafin: çdo 15 minuta, edhe për një orë që sapo ka filluar.
create or replace function public.oraret_per_zhvendosje(p_termini_id uuid, p_data date, p_berberi_id uuid)
returns table (fillon_me timestamptz, ora text, berberi_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_lokali public.lokalet%rowtype;
  v_orar_vecante boolean;
  v_dita int := extract(dow from p_data)::int;
  v_idte uuid[];
  v_kohezgjatja interval;
begin
  select l.* into v_lokali
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  where t.id = p_termini_id;
  if not found or not public.eshte_anetar(v_lokali.id) then
    return;
  end if;

  select array_agg(t.id), max(t.mbaron_me) - min(t.fillon_me)
  into v_idte, v_kohezgjatja
  from public.terminet t
  where t.id = any (public.idte_e_vizites(p_termini_id)) and t.statusi in ('ne_pritje', 'konfirmuar');
  if v_idte is null then
    return;
  end if;

  select a.orar_i_vecante into v_orar_vecante
  from public.anetaret_e_lokalit a
  where a.lokali_id = v_lokali.id and a.profili_id = p_berberi_id and a.aktiv;
  if not found then
    return;
  end if;

  return query
  with intervalet as (
    select
      (p_data + o.hapet) at time zone v_lokali.zona_kohore as fillimi,
      (p_data + o.mbyllet) at time zone v_lokali.zona_kohore as fundi
    from public.oraret_e_lokalit o
    where not v_orar_vecante and o.lokali_id = v_lokali.id and o.dita = v_dita
    union all
    select
      (p_data + s.hapet) at time zone v_lokali.zona_kohore,
      (p_data + s.mbyllet) at time zone v_lokali.zona_kohore
    from public.oraret_e_stafit s
    where v_orar_vecante and s.lokali_id = v_lokali.id and s.profili_id = p_berberi_id and s.dita = v_dita
  ),
  slotet as (
    select g.koha
    from intervalet i
    cross join lateral generate_series(i.fillimi, i.fundi - v_kohezgjatja, interval '15 minutes') as g(koha)
  )
  select s.koha, to_char(s.koha at time zone v_lokali.zona_kohore, 'HH24:MI'), p_berberi_id
  from slotet s
  where s.koha >= now() - interval '14 minutes'
    and not exists (
      select 1 from public.terminet t
      where t.berberi_id = p_berberi_id
        and t.statusi in ('ne_pritje', 'konfirmuar')
        and t.id <> all (v_idte)
        and tstzrange(t.fillon_me, t.mbaron_me, '[)') && tstzrange(s.koha, s.koha + v_kohezgjatja, '[)')
    )
    and not exists (
      select 1 from public.pushimet_e_stafit p
      where p.profili_id = p_berberi_id and p.lokali_id = v_lokali.id
        and tstzrange(p.fillon_me, p.mbaron_me, '[)') && tstzrange(s.koha, s.koha + v_kohezgjatja, '[)')
    )
  order by s.koha;
end;
$$;

revoke all on function public.oraret_per_zhvendosje(uuid, date, uuid) from public, anon;
grant execute on function public.oraret_per_zhvendosje(uuid, date, uuid) to authenticated, service_role;

create or replace function public.zhvendos_terminin_nga_stafi(p_termini_id uuid, p_fillon_me timestamptz, p_berberi_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_termini public.terminet%rowtype;
  v_zona text;
  v_idte uuid[];
  v_zhvendosja interval;
  v_rreshti record;
begin
  select * into v_termini from public.terminet where id = p_termini_id for update;
  if not found or not public.eshte_anetar(v_termini.lokali_id) then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;
  if v_termini.statusi not in ('ne_pritje', 'konfirmuar') then
    raise exception 'Termini nuk mund të ndryshohet' using errcode = 'TT003';
  end if;

  -- Shërbimet e vizitës kyçen, që askush tjetër të mos i ndryshojë njëkohësisht.
  v_idte := public.idte_e_vizites(p_termini_id);
  perform 1 from public.terminet t where t.id = any (v_idte) for update;

  select zona_kohore into v_zona from public.lokalet where id = v_termini.lokali_id;
  if not exists (
    select 1
    from public.oraret_per_zhvendosje(p_termini_id, (p_fillon_me at time zone v_zona)::date, p_berberi_id) o
    where o.fillon_me = p_fillon_me
  ) then
    raise exception 'Ky orar nuk është më i lirë' using errcode = 'TT001';
  end if;

  select p_fillon_me - min(t.fillon_me) into v_zhvendosja
  from public.terminet t
  where t.id = any (v_idte) and t.statusi in ('ne_pritje', 'konfirmuar');

  -- Një nga një, duke filluar nga ana ku lëvizin, që të mos mbivendosen përkohësisht me njëri-tjetrin.
  for v_rreshti in
    select t.id
    from public.terminet t
    where t.id = any (v_idte) and t.statusi in ('ne_pritje', 'konfirmuar')
    order by
      case when v_zhvendosja > interval '0' then t.fillon_me end desc,
      case when v_zhvendosja <= interval '0' then t.fillon_me end asc
  loop
    update public.terminet
    set fillon_me = fillon_me + v_zhvendosja,
        mbaron_me = mbaron_me + v_zhvendosja,
        berberi_id = p_berberi_id
    where id = v_rreshti.id;
  end loop;
exception
  when exclusion_violation then
    raise exception 'Ky orar nuk është më i lirë' using errcode = 'TT001';
end;
$$;

update public.lokalet
set pershkrimi = 'Berber për meshkuj në Mitrovicë. Prerje klasike dhe moderne, fade dhe rregullim mjekre, me Burim, Bujar dhe Behar Bajramin.',
    pershkrimi_en = 'Men''s barbers in Mitrovica. Classic and modern haircuts, fades and beard trims, with Burim, Bujar and Behar Bajrami.'
where id = '7828d796-304f-4253-aa38-a748cbcd5365';

commit;

-- Kontrolli: pritet përshkrimi me tre emrat.
select pershkrimi from public.lokalet where id = '7828d796-304f-4253-aa38-a748cbcd5365';
