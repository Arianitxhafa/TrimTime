-- Studio Burimi · produktet Gabri
--
-- 11 produktet nga fotot e Studios. ÇMIMET JANË TË PËRAFËRTA, nga dyqanet online (dhjetor 2026):
--   * NYC After Shave Cologne 500 ml: 16€ në Greqi, rreth 6,50–9,50€ në Britani → 12€;
--   * Natural Cologne 400 ml: 9,99€ në Holandë/Gjermani → 10€.
-- Kur berberi të japë çmimet e sakta, ndryshohen te Lokali → Produktet.

insert into public.produktet (
  lokali_id, emri, emri_en, pershkrimi, pershkrimi_en, kategoria, cmimi_centa
)
select '7828d796-304f-4253-aa38-a748cbcd5365', v.emri, v.emri,
       v.pershkrimi, v.pershkrimi_en, 'kujdes', v.cmimi_centa
from (
  select 'Gabri After Shave Cologne ' || a.kodi || ' ' || a.aroma as emri,
         'Kolonjë pas rrojes me spërkatës, 500 ml.' as pershkrimi,
         'After shave cologne with spray, 500 ml.' as pershkrimi_en,
         1200 as cmimi_centa
  from (values
    ('A1', 'Scent Ritual'), ('A2', 'Luxury Groomed'), ('A3', 'Ice Edition'),
    ('A4', 'Pure Power'), ('A5', 'Midnight Scent'), ('A6', 'Pure Value')
  ) as a(kodi, aroma)
  union all
  select 'Gabri Natural Cologne ' || s.kodi,
         'Kolonjë me spërkatës, 400 ml.',
         'Cologne with spray, 400 ml.',
         1000
  from (values ('S1'), ('S2'), ('S3'), ('S4'), ('S5')) as s(kodi)
) as v
where not exists (
  select 1 from public.produktet p
  where p.lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and p.emri = v.emri
);

-- Kontrolli: 11 produkte (në cent: 1200 = 12€).
select emri, cmimi_centa, aktiv
from public.produktet
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
order by emri;
