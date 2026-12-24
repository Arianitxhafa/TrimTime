-- Klienti anulon vetëm deri 2 orë para terminit (lokalet.anulimi_deri_ore). Kush rezervonte për një
-- orë më afër se 2 orë s'mund ta anulonte kurrë, edhe po të gabonte menjëherë.
--
-- Tani klienti ka edhe 15 minuta pas rezervimit për ta anuluar, sado afër të jetë termini (derisa
-- termini të mos ketë filluar). Ndryshimi i orës mbetet me afatin e zakonshëm.
--   * terminet_e_mia kthen kolonën e re mund_te_anulohet;
--   * anulo_terminin pranon anulimin brenda 15 minutave pas rezervimit.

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

  select anulimi_deri_ore into v_afati from public.lokalet where id = v_termini.lokali_id;
  if now() > v_fillimi - make_interval(hours => v_afati)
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

-- Kolona e re ndryshon formën e tabelës që kthehet, ndaj funksioni krijohet nga e para.
drop function if exists public.terminet_e_mia();

create function public.terminet_e_mia()
returns table (
  id uuid, lokali_id uuid, lokali_emri text, lokali_adresa text, lokali_qyteti text, lokali_logo_url text,
  lokali_telefoni text, lat double precision, lng double precision, sherbimi_id uuid, sherbimi_emri text,
  kohezgjatja_min integer, berberi_id uuid, berberi_emri text, fillon_me timestamptz, data_lokale text,
  ora_lokale text, statusi public.statusi_terminit, cmimi_centa integer, shenime text,
  mund_te_ndryshohet boolean, cmimi_baze_centa integer, zbritja_centa integer, shperblim boolean,
  vleresimi_yjet smallint, mund_te_vleresohet boolean, mund_te_anulohet boolean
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
      and now() <= t.fillon_me - make_interval(hours => l.anulimi_deri_ore),
    coalesce(t.cmimi_baze_centa, t.cmimi_centa),
    t.zbritja_centa,
    t.shperblim,
    v.yjet,
    (t.statusi = 'perfunduar' or (t.statusi = 'konfirmuar' and t.mbaron_me <= now()))
      and t.fillon_me >= now() - interval '60 days',
    t.statusi in ('ne_pritje', 'konfirmuar')
      and (
        now() <= t.fillon_me - make_interval(hours => l.anulimi_deri_ore)
        or (now() <= t.krijuar_me + interval '15 minutes' and now() < t.fillon_me)
      )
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
