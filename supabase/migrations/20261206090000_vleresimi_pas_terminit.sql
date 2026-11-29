-- Studio Burimi · vlerësimi pas çdo termini që ka mbaruar
--
-- Deri tani klienti vlerësonte vetëm kur stafi e shënonte terminin "Përfunduar". Shpesh stafi
-- s'e bën këtë, ndaj karta "Si ishte qethja?" nuk dilte. Tani vlerësohet edhe termini i
-- konfirmuar që ka mbaruar (mbaron_me ka kaluar), brenda 60 ditëve. Terminet e anuluara, ato në
-- pritje dhe "nuk erdhi" nuk vlerësohen.
-- Funksionet mbeten si më parë; ndryshon vetëm kushti i vlerësimit.

begin;

create or replace function public.terminet_e_mia()
returns table (
  id uuid, lokali_id uuid, lokali_emri text, lokali_adresa text, lokali_qyteti text, lokali_logo_url text,
  lokali_telefoni text, lat double precision, lng double precision, sherbimi_id uuid, sherbimi_emri text,
  kohezgjatja_min integer, berberi_id uuid, berberi_emri text, fillon_me timestamptz, data_lokale text,
  ora_lokale text, statusi public.statusi_terminit, cmimi_centa integer, shenime text, mund_te_ndryshohet boolean,
  cmimi_baze_centa integer, zbritja_centa integer, shperblim boolean, vleresimi_yjet smallint,
  mund_te_vleresohet boolean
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
      and t.fillon_me >= now() - interval '60 days'
  from public.terminet t
  join public.lokalet l on l.id = t.lokali_id
  join public.sherbimet s on s.id = t.sherbimi_id
  join public.profilet p on p.id = t.berberi_id
  left join public.vleresimet v on v.termini_id = t.id
  where t.klienti_id = (select auth.uid())
  order by t.fillon_me desc
  limit 200;
$$;

create or replace function public.vlereso_terminin(p_termini_id uuid, p_yjet integer, p_komenti text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_termini public.terminet%rowtype;
begin
  select * into v_termini from public.terminet where id = p_termini_id;
  if not found or v_termini.klienti_id is distinct from (select auth.uid()) then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;
  if not (
       v_termini.statusi = 'perfunduar'
       or (v_termini.statusi = 'konfirmuar' and v_termini.mbaron_me <= now())
     )
     or v_termini.fillon_me < now() - interval '60 days' then
    raise exception 'Ky termin nuk mund të vlerësohet' using errcode = 'TT005';
  end if;
  if p_yjet not between 1 and 5 then
    raise exception 'Vlerësimi duhet të jetë 1 deri 5 yje' using errcode = '22023';
  end if;

  insert into public.vleresimet (termini_id, lokali_id, klienti_id, berberi_id, yjet, komenti)
  values (
    p_termini_id,
    v_termini.lokali_id,
    v_termini.klienti_id,
    v_termini.berberi_id,
    p_yjet,
    nullif(left(trim(coalesce(p_komenti, '')), 1000), '')
  )
  on conflict (termini_id) do update
  set yjet = excluded.yjet,
      komenti = excluded.komenti;
end;
$$;

commit;

-- Kontrolli: terminet që tani mund të vlerësohen (të konfirmuara që kanë mbaruar, ose të përfunduara).
select statusi, count(*)
from public.terminet
where (statusi = 'perfunduar' or (statusi = 'konfirmuar' and mbaron_me <= now()))
  and fillon_me >= now() - interval '60 days'
group by statusi;
