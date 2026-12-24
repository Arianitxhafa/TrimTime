-- Studio Burimi · afati i anulimit në minuta dhe një kartë për vizitë
--
-- 1. Afati i anulimit ishte vetëm me orë të plota (2 orë). Tani ruhet në minuta dhe fillon me
--    60 minuta (1 orë); pronari e ndryshon te Menaxho. Kolona e vjetër anulimi_deri_ore mbetet vetëm për
--    versionet e vjetra të aplikacionit dhe s'përdoret më nga serveri.
-- 2. terminet_e_mia kthen edhe `vizita`, që aplikacioni t'i shfaqë shërbimet e rezervuara bashkë
--    si një termin të vetëm.
-- Funksionet janë si te 20261224130000 dhe 20261224140000; ndryshojnë vetëm këto dy gjëra.

begin;

alter table public.lokalet
  add column if not exists anulimi_deri_min integer not null default 60
    check (anulimi_deri_min between 0 and 4320);

-- Pamja që lexon aplikacioni: kolona e re shtohet në fund, të tjerat mbeten si ishin.
create or replace view public.lokalet_me_koordinata
with (security_invoker = true) as
select
  l.id,
  l.pronari_id,
  l.emri,
  l.pershkrimi,
  l.adresa,
  l.qyteti,
  l.telefoni,
  l.logo_url,
  l.kopertina_url,
  l.zona_kohore,
  l.i_publikuar,
  l.krijuar_me,
  st_y(l.vendndodhja::geometry) as lat,
  st_x(l.vendndodhja::geometry) as lng,
  public.eshte_hapur_tani(l.id) as i_hapur_tani,
  (select min(s.cmimi_centa) from public.sherbimet s where s.lokali_id = l.id and s.aktiv) as cmimi_min,
  l.burimi,
  l.pranimi_automatik,
  l.anulimi_deri_ore,
  l.vleresimi_mesatar,
  l.nr_vleresimeve,
  l.besnikeria_aktive,
  l.besnikeria_vizita,
  l.besnikeria_shperblimi,
  public.promocioni_max(l.id) as promocioni_max,
  l.pershkrimi_en,
  l.besnikeria_shperblimi_en,
  l.anulimi_deri_min
from public.lokalet l;

create or replace function public.anulo_terminin(p_termini_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_perdoruesi uuid := (select auth.uid());
  v_termini public.terminet%rowtype;
  v_afati integer;
  v_eshte_stafi boolean;
  v_fillimi timestamptz;
begin
  select * into v_termini from public.terminet where id = p_termini_id for update;
  if not found then
    raise exception 'Termini nuk u gjet' using errcode = 'P0002';
  end if;

  v_eshte_stafi := public.eshte_anetar(v_termini.lokali_id);
  if v_termini.klienti_id is distinct from v_perdoruesi and not v_eshte_stafi then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;

  if v_termini.statusi not in ('ne_pritje', 'konfirmuar') then
    raise exception 'Termini nuk mund të anulohet' using errcode = 'TT003';
  end if;

  -- Stafi anulon vetëm rreshtin e zgjedhur, pa afat.
  if v_eshte_stafi and v_termini.klienti_id is distinct from v_perdoruesi then
    update public.terminet set statusi = 'anuluar' where id = p_termini_id;
    return;
  end if;

  -- Klienti: e gjithë vizita (shërbimet e rezervuara bashkë).
  select min(fillon_me) into v_fillimi
  from public.terminet
  where klienti_id = v_termini.klienti_id
    and lokali_id = v_termini.lokali_id
    and krijuar_me = v_termini.krijuar_me
    and statusi in ('ne_pritje', 'konfirmuar');

  select anulimi_deri_min into v_afati from public.lokalet where id = v_termini.lokali_id;
  if now() > v_fillimi - make_interval(mins => v_afati)
     and not (now() <= v_termini.krijuar_me + interval '15 minutes' and now() < v_fillimi) then
    raise exception 'Afati për anulim ka kaluar' using errcode = 'TT002';
  end if;

  update public.terminet
  set statusi = 'anuluar'
  where klienti_id = v_termini.klienti_id
    and lokali_id = v_termini.lokali_id
    and krijuar_me = v_termini.krijuar_me
    and statusi in ('ne_pritje', 'konfirmuar');
end;
$$;

revoke all on function public.anulo_terminin(uuid) from public, anon;
grant execute on function public.anulo_terminin(uuid) to authenticated, service_role;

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
  if now() > v_fillimi - make_interval(mins => v_lokali.anulimi_deri_min) then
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

-- Kolona e re ndryshon formën e tabelës që kthehet, ndaj funksioni krijohet nga e para.
drop function if exists public.terminet_e_mia();

create function public.terminet_e_mia()
returns table (
  id uuid, lokali_id uuid, lokali_emri text, lokali_adresa text, lokali_qyteti text, lokali_logo_url text,
  lokali_telefoni text, lat double precision, lng double precision, sherbimi_id uuid, sherbimi_emri text,
  kohezgjatja_min integer, berberi_id uuid, berberi_emri text, fillon_me timestamptz, data_lokale text,
  ora_lokale text, statusi public.statusi_terminit, cmimi_centa integer, shenime text,
  mund_te_ndryshohet boolean, cmimi_baze_centa integer, zbritja_centa integer, shperblim boolean,
  vleresimi_yjet smallint, mund_te_vleresohet boolean, mund_te_anulohet boolean, vizita text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.lokali_id,
    l.emri,
    l.adresa,
    l.qyteti,
    l.logo_url,
    l.telefoni,
    extensions.st_y(l.vendndodhja::extensions.geometry),
    extensions.st_x(l.vendndodhja::extensions.geometry),
    t.sherbimi_id,
    s.emri,
    s.kohezgjatja_min,
    t.berberi_id,
    p.emri,
    t.fillon_me,
    to_char(t.fillon_me at time zone l.zona_kohore, 'YYYY-MM-DD'),
    to_char(t.fillon_me at time zone l.zona_kohore, 'HH24:MI'),
    t.statusi,
    t.cmimi_centa,
    t.shenime,
    t.statusi in ('ne_pritje', 'konfirmuar')
      and now() <= t.fillon_me - make_interval(mins => l.anulimi_deri_min),
    coalesce(t.cmimi_baze_centa, t.cmimi_centa),
    t.zbritja_centa,
    t.shperblim,
    v.yjet,
    (t.statusi = 'perfunduar' or (t.statusi = 'konfirmuar' and t.mbaron_me <= now()))
      and t.fillon_me >= now() - interval '60 days',
    t.statusi in ('ne_pritje', 'konfirmuar')
      and (
        now() <= t.fillon_me - make_interval(mins => l.anulimi_deri_min)
        or (now() <= t.krijuar_me + interval '15 minutes' and now() < t.fillon_me)
      ),
    -- Shërbimet e rezervuara bashkë kanë të njëjtin çast krijimi.
    extract(epoch from t.krijuar_me)::text
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  join public.sherbimet s on s.id = t.sherbimi_id
  join public.profilet p on p.id = t.berberi_id
  left join public.vleresimet v on v.termini_id = t.id
  where t.klienti_id = (select auth.uid())
  order by t.fillon_me desc
  limit 200;
$$;

revoke all on function public.terminet_e_mia() from public, anon;
grant execute on function public.terminet_e_mia() to authenticated, service_role;

commit;

-- Kontrolli: pritet 60.
select anulimi_deri_min from public.lokalet;
