-- Studio Burimi · berberi ka vetëm të drejtat që i tregon aplikacioni
--
-- Aplikacioni i fsheh berberit analitikën dhe çmimet, por serveri ia lejonte: me një kërkesë të drejtpërdrejtë
-- ai mund të lexonte të ardhurat, të ndryshonte çmimin e një termini ose të shtonte një termin pa kontroll.
--   1. Terminet: stafi ndryshon drejtpërdrejt vetëm statusin; rezervimi, zhvendosja dhe pagesa kalojnë nga
--      funksionet, që kontrollojnë orën dhe çmimin.
--   2. Analitika: vetëm pronari.
-- Aplikacioni i instaluar punon njësoj. Ekzekutohet pas 20261226100000.

begin;

revoke insert, update on public.terminet from anon, authenticated;
grant update (statusi) on public.terminet to authenticated;

create or replace function public.analitika_e_lokalit(p_lokali_id uuid, p_nga date, p_deri date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with lokali as (
    select zona_kohore from public.lokalet where id = p_lokali_id and public.eshte_pronar(p_lokali_id)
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

commit;

-- Kontrolli: pritet "po" në të tre rreshtat.
select 'çmimi i mbyllur' as kontrolli,
  case when has_column_privilege('authenticated', 'public.terminet', 'cmimi_centa', 'UPDATE') then 'jo' else 'po' end as gati
union all
select 'statusi i hapur',
  case when has_column_privilege('authenticated', 'public.terminet', 'statusi', 'UPDATE') then 'po' else 'jo' end
union all
select 'analitika vetëm pronari',
  case when (select prosrc from pg_proc where oid = 'public.analitika_e_lokalit(uuid,date,date)'::regprocedure) like '%eshte_pronar%' then 'po' else 'jo' end;
