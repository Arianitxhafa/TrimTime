-- Studio Burimi · numërohen vizitat, jo shërbimet
--
-- Klienti që bën qethje + mjekër në të njëjtin termin ka një vizitë. Deri tani analitika, lista e
-- klientëve dhe karta e besnikërisë e numëronin si dy, ndaj klienti e fitonte shpërblimin më herët.
-- Të ardhurat dhe "Shërbimet kryesore" nuk ndryshojnë. Ekzekutohet pas 20261224160000.

begin;

create or replace function public.analitika_e_lokalit(p_lokali_id uuid, p_nga date, p_deri date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with lokali as (
    select zona_kohore from public.lokalet where id = p_lokali_id and public.eshte_anetar(p_lokali_id)
  ),
  te_gjitha as (
    select
      t.*,
      public.vizita_e_terminit(t) as vizita,
      t.fillon_me at time zone lokali.zona_kohore as lokale,
      public.celesi_i_klientit(t.klienti_id, coalesce(nullif(k.emri, ''), t.emri_klientit), coalesce(k.telefoni, t.telefoni_klientit)) as celesi
    from public.terminet t
    cross join lokali
    left join public.profilet k on k.id = t.klienti_id
    where t.lokali_id = p_lokali_id
  ),
  periudha as (
    select * from te_gjitha where lokale::date between p_nga and p_deri
  ),
  hera_e_pare as (
    select celesi, min(fillon_me) as fillimi
    from te_gjitha
    where statusi <> 'anuluar'
    group by celesi
  )
  select jsonb_build_object(
    'te_ardhura', coalesce((select sum(cmimi_centa) from periudha where statusi = 'perfunduar'), 0),
    'termine', (select count(distinct vizita) from periudha where statusi <> 'anuluar'),
    'perfunduar', (select count(distinct vizita) from periudha where statusi = 'perfunduar'),
    'anuluar', (select count(distinct vizita) from periudha where statusi = 'anuluar'),
    'nuk_erdhi', (select count(distinct vizita) from periudha where statusi = 'nuk_erdhi'),
    'paguar_kesh', coalesce((select sum(cmimi_centa) from periudha where menyra_e_pageses = 'kesh'), 0),
    'paguar_karte', coalesce((select sum(cmimi_centa) from periudha where menyra_e_pageses = 'karte'), 0),
    'pa_paguar', coalesce((
      select sum(cmimi_centa) from periudha where statusi = 'perfunduar' and paguar_me is null and cmimi_centa > 0
    ), 0),
    'zbritjet', coalesce((
      select sum(coalesce(cmimi_baze_centa, cmimi_centa) - cmimi_centa) from periudha where statusi = 'perfunduar'
    ), 0),
    'shperblime', (select count(*) from periudha where shperblim and statusi = 'perfunduar'),
    'vleresimi_mesatar', (
      select round(avg(v.yjet)::numeric, 1)
      from public.vleresimet v
      cross join lokali
      where v.lokali_id = p_lokali_id
        and (v.krijuar_me at time zone lokali.zona_kohore)::date between p_nga and p_deri
    ),
    'nr_vleresimeve', (
      select count(*)
      from public.vleresimet v
      cross join lokali
      where v.lokali_id = p_lokali_id
        and (v.krijuar_me at time zone lokali.zona_kohore)::date between p_nga and p_deri
    ),
    'klientet_e_rinj', (
      select count(distinct p.celesi)
      from periudha p join hera_e_pare h using (celesi)
      where p.statusi <> 'anuluar' and (h.fillimi at time zone (select zona_kohore from lokali))::date >= p_nga
    ),
    'klientet_qe_kthehen', (
      select count(distinct p.celesi)
      from periudha p join hera_e_pare h using (celesi)
      where p.statusi <> 'anuluar' and (h.fillimi at time zone (select zona_kohore from lokali))::date < p_nga
    ),
    'sipas_dites', coalesce((
      select jsonb_agg(jsonb_build_object('data', d.data, 'termine', d.termine, 'te_ardhura', d.te_ardhura) order by d.data)
      from (
        select
          to_char(lokale::date, 'YYYY-MM-DD') as data,
          count(distinct vizita) filter (where statusi <> 'anuluar') as termine,
          coalesce(sum(cmimi_centa) filter (where statusi = 'perfunduar'), 0) as te_ardhura
        from periudha
        group by lokale::date
      ) d
    ), '[]'::jsonb),
    'sherbimet', coalesce((
      select jsonb_agg(jsonb_build_object('emri', x.emri, 'termine', x.termine, 'te_ardhura', x.te_ardhura) order by x.termine desc)
      from (
        select s.emri, count(*) as termine,
          coalesce(sum(p.cmimi_centa) filter (where p.statusi = 'perfunduar'), 0) as te_ardhura
        from periudha p join public.sherbimet s on s.id = p.sherbimi_id
        where p.statusi <> 'anuluar'
        group by s.emri
        order by count(*) desc
        limit 5
      ) x
    ), '[]'::jsonb),
    'berberet', coalesce((
      select jsonb_agg(jsonb_build_object('emri', x.emri, 'termine', x.termine, 'te_ardhura', x.te_ardhura) order by x.termine desc)
      from (
        select b.emri, count(distinct p.vizita) as termine,
          coalesce(sum(p.cmimi_centa) filter (where p.statusi = 'perfunduar'), 0) as te_ardhura
        from periudha p join public.profilet b on b.id = p.berberi_id
        where p.statusi <> 'anuluar'
        group by b.emri
      ) x
    ), '[]'::jsonb),
    'oret', coalesce((
      select jsonb_agg(jsonb_build_object('ora', x.ora, 'termine', x.termine) order by x.ora)
      from (
        select extract(hour from lokale)::int as ora, count(distinct vizita) as termine
        from periudha
        where statusi <> 'anuluar'
        group by 1
      ) x
    ), '[]'::jsonb)
  )
  where exists (select 1 from lokali);
$$;

create or replace function public.klientet_e_lokalit(p_lokali_id uuid)
returns table (
  celesi text,
  emri text,
  telefoni text,
  klienti_id uuid,
  vizita integer,
  shpenzuar_centa integer,
  vizita_e_fundit timestamptz,
  termini_i_ardhshem timestamptz,
  nuk_erdhi integer,
  vip boolean,
  shenime text
)
language sql
stable
security definer
set search_path = ''
as $$
  with te_gjitha as (
    select
      public.celesi_i_klientit(t.klienti_id, coalesce(nullif(k.emri, ''), t.emri_klientit), coalesce(k.telefoni, t.telefoni_klientit)) as celesi,
      coalesce(nullif(k.emri, ''), t.emri_klientit, '—') as emri,
      coalesce(k.telefoni, t.telefoni_klientit) as telefoni,
      t.klienti_id,
      public.vizita_e_terminit(t) as vizita,
      t.statusi,
      t.cmimi_centa,
      t.fillon_me
    from public.terminet t
    left join public.profilet k on k.id = t.klienti_id
    where t.lokali_id = p_lokali_id
      and public.eshte_anetar(p_lokali_id)
  )
  select
    g.celesi,
    (array_agg(g.emri order by g.fillon_me desc))[1],
    (array_agg(g.telefoni order by g.fillon_me desc) filter (where g.telefoni is not null))[1],
    (array_agg(g.klienti_id) filter (where g.klienti_id is not null))[1],
    (count(distinct g.vizita) filter (where g.statusi = 'perfunduar'))::integer,
    coalesce(sum(g.cmimi_centa) filter (where g.statusi = 'perfunduar'), 0)::integer,
    max(g.fillon_me) filter (where g.statusi = 'perfunduar'),
    min(g.fillon_me) filter (where g.statusi in ('ne_pritje', 'konfirmuar') and g.fillon_me > now()),
    (count(distinct g.vizita) filter (where g.statusi = 'nuk_erdhi'))::integer,
    coalesce(bool_or(s.vip), false),
    max(s.shenime)
  from te_gjitha g
  left join public.shenimet_e_klienteve s on s.lokali_id = p_lokali_id and s.celesi = g.celesi
  group by g.celesi
  order by max(g.fillon_me) desc
  limit 500;
$$;

create or replace function public.besnikeria_e_klientit(p_lokali_id uuid, p_celesi text)
returns table (
  vizita integer,
  te_disponueshme integer,
  progresi integer,
  nevojiten integer,
  shperblimi text
)
language sql
stable
security definer
set search_path = ''
as $$
  with lokali as (
    select besnikeria_vizita as n, besnikeria_shperblimi as shperblimi
    from public.lokalet
    where id = p_lokali_id and besnikeria_aktive
  ),
  numrat as (
    select
      -- Vizitat falas nuk numërohen për shpërblimin e ardhshëm.
      count(distinct public.vizita_e_terminit(t)) filter (where t.statusi = 'perfunduar' and not t.shperblim)::integer as vizita,
      count(*) filter (where t.shperblim and t.statusi in ('ne_pritje', 'konfirmuar', 'perfunduar'))::integer as te_perdorura
    from public.terminet t
    left join public.profilet k on k.id = t.klienti_id
    where t.lokali_id = p_lokali_id
      and public.celesi_i_klientit(t.klienti_id, coalesce(nullif(k.emri, ''), t.emri_klientit), coalesce(k.telefoni, t.telefoni_klientit)) = p_celesi
  )
  select
    numrat.vizita,
    greatest(numrat.vizita / lokali.n - numrat.te_perdorura, 0),
    numrat.vizita % lokali.n,
    lokali.n,
    lokali.shperblimi
  from lokali, numrat
  where public.eshte_anetar(p_lokali_id) or p_celesi = 'id:' || (select auth.uid())::text;
$$;

commit;

-- Kontrolli: pritet "po" në të tre rreshtat.
select proname, case when prosrc like '%vizita_e_terminit%' then 'po' else 'jo' end as gati
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in ('analitika_e_lokalit', 'klientet_e_lokalit', 'besnikeria_e_klientit')
order by proname;
