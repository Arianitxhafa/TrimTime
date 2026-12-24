-- Një rezervim me disa shërbime ruhet si disa rreshta në terminet, të krijuar në të njëjtin çast
-- (krijuar_me e njëjtë). "Ndrysho orën" zhvendoste vetëm shërbimin e shtypur, ndërsa të tjerët
-- mbeteshin në orën e vjetër.
--
-- Tani:
--   * oraret_per_viziten jep oraret e lira për gjithë vizitën (kohëzgjatja e të gjitha shërbimeve),
--     pa e llogaritur vizitën vetë si të zënë;
--   * riplanifiko_terminin e zhvendos gjithë vizitën: çdo shërbim ruan rendin dhe kohëzgjatjen e vet.

create or replace function public.oraret_per_viziten(p_termini_id uuid, p_data date)
returns table (fillon_me timestamptz, ora text, berberi_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_termini public.terminet%rowtype;
  v_lokali public.lokalet%rowtype;
  v_orar_vecante boolean;
  v_dita int := extract(dow from p_data)::int;
  v_kohezgjatja interval;
  v_idte uuid[];
begin
  select * into v_termini from public.terminet where id = p_termini_id;
  if not found or v_termini.klienti_id is distinct from (select auth.uid()) or v_termini.berberi_id is null then
    return;
  end if;

  select array_agg(t.id), sum(t.mbaron_me - t.fillon_me)
  into v_idte, v_kohezgjatja
  from public.terminet t
  where t.klienti_id = v_termini.klienti_id
    and t.lokali_id = v_termini.lokali_id
    and t.krijuar_me = v_termini.krijuar_me
    and t.statusi in ('ne_pritje', 'konfirmuar');
  if v_idte is null then
    return;
  end if;

  select * into v_lokali from public.lokalet where id = v_termini.lokali_id;
  select a.orar_i_vecante into v_orar_vecante
  from public.anetaret_e_lokalit a
  where a.lokali_id = v_lokali.id and a.profili_id = v_termini.berberi_id and a.aktiv;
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
    where v_orar_vecante and s.lokali_id = v_lokali.id and s.profili_id = v_termini.berberi_id and s.dita = v_dita
  ),
  slotet as (
    select g.koha
    from intervalet i
    cross join lateral generate_series(i.fillimi, i.fundi - v_kohezgjatja, interval '30 minutes') as g(koha)
  )
  select s.koha, to_char(s.koha at time zone v_lokali.zona_kohore, 'HH24:MI'), v_termini.berberi_id
  from slotet s
  where s.koha >= now() + interval '15 minutes'
    and not exists (
      select 1 from public.terminet t
      where t.berberi_id = v_termini.berberi_id
        and t.statusi in ('ne_pritje', 'konfirmuar')
        and t.id <> all (v_idte)
        and tstzrange(t.fillon_me, t.mbaron_me, '[)') && tstzrange(s.koha, s.koha + v_kohezgjatja, '[)')
    )
    and not exists (
      select 1 from public.pushimet_e_stafit p
      where p.profili_id = v_termini.berberi_id and p.lokali_id = v_lokali.id
        and tstzrange(p.fillon_me, p.mbaron_me, '[)') && tstzrange(s.koha, s.koha + v_kohezgjatja, '[)')
    )
  order by s.koha;
end;
$$;

revoke all on function public.oraret_per_viziten(uuid, date) from public, anon;
grant execute on function public.oraret_per_viziten(uuid, date) to authenticated, service_role;

create or replace function public.riplanifiko_terminin(p_termini_id uuid, p_fillon_me timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_perdoruesi uuid := (select auth.uid());
  v_termini public.terminet%rowtype;
  v_lokali public.lokalet%rowtype;
  v_fillimi timestamptz;
  v_zhvendosja interval;
  v_rreshti record;
  v_statusi public.statusi_terminit;
begin
  select * into v_termini from public.terminet where id = p_termini_id for update;
  if not found or v_termini.klienti_id is distinct from v_perdoruesi then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;
  if v_termini.statusi not in ('ne_pritje', 'konfirmuar') then
    raise exception 'Termini nuk mund të ndryshohet' using errcode = 'TT003';
  end if;

  -- Rreshtat e vizitës kyçen, që askush tjetër të mos i ndryshojë njëkohësisht.
  perform 1 from public.terminet t
  where t.klienti_id = v_termini.klienti_id
    and t.lokali_id = v_termini.lokali_id
    and t.krijuar_me = v_termini.krijuar_me
    and t.statusi in ('ne_pritje', 'konfirmuar')
  for update;

  select min(t.fillon_me) into v_fillimi
  from public.terminet t
  where t.klienti_id = v_termini.klienti_id
    and t.lokali_id = v_termini.lokali_id
    and t.krijuar_me = v_termini.krijuar_me
    and t.statusi in ('ne_pritje', 'konfirmuar');

  select * into v_lokali from public.lokalet where id = v_termini.lokali_id;
  if now() > v_fillimi - make_interval(hours => v_lokali.anulimi_deri_ore) then
    raise exception 'Afati për ndryshim ka kaluar' using errcode = 'TT002';
  end if;

  -- Ora e re duhet të jetë një nga oraret e lira për gjithë vizitën.
  if not exists (
    select 1
    from public.oraret_per_viziten(p_termini_id, (p_fillon_me at time zone v_lokali.zona_kohore)::date) o
    where o.fillon_me = p_fillon_me
  ) then
    raise exception 'Ky orar nuk është më i lirë' using errcode = 'TT001';
  end if;

  v_zhvendosja := p_fillon_me - v_fillimi;
  if v_zhvendosja = interval '0' then
    return;
  end if;
  v_statusi := case when v_lokali.pranimi_automatik then 'konfirmuar' else 'ne_pritje' end::public.statusi_terminit;

  -- Shërbimet zhvendosen një nga një, duke filluar nga ana ku lëvizin, që asnjë të mos mbivendoset
  -- përkohësisht me një shërbim tjetër të së njëjtës vizitë.
  for v_rreshti in
    select t.id
    from public.terminet t
    where t.klienti_id = v_termini.klienti_id
      and t.lokali_id = v_termini.lokali_id
      and t.krijuar_me = v_termini.krijuar_me
      and t.statusi in ('ne_pritje', 'konfirmuar')
    order by
      case when v_zhvendosja > interval '0' then t.fillon_me end desc,
      case when v_zhvendosja < interval '0' then t.fillon_me end asc
  loop
    update public.terminet
    set fillon_me = fillon_me + v_zhvendosja,
        mbaron_me = mbaron_me + v_zhvendosja,
        statusi = v_statusi
    where id = v_rreshti.id;
  end loop;
exception
  when exclusion_violation then
    raise exception 'Ky orar nuk është më i lirë' using errcode = 'TT001';
end;
$$;

revoke all on function public.riplanifiko_terminin(uuid, timestamptz) from public, anon;
grant execute on function public.riplanifiko_terminin(uuid, timestamptz) to authenticated, service_role;
