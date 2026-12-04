-- Studio Burimi · përshkrimi i Studios në anglisht
--
-- Seksioni "About" në faqen e Studios tregonte përshkrimin shqip edhe kur gjuha ishte English,
-- sepse lokalet.pershkrimi ruhet vetëm në shqip. Shtohet kolona opsionale pershkrimi_en, me të
-- njëjtin rregull si te shërbimet: në English tregohet ajo kur ka tekst, përndryshe shqipja.
-- Grant-et dhe RLS e tabelës lokalet mbulojnë edhe kolonën e re.

alter table public.lokalet
  add column if not exists pershkrimi_en text
    check (pershkrimi_en is null or length(pershkrimi_en) <= 1000);

-- Pamja që lexon aplikacioni. "create or replace" lejon vetëm shtimin e kolonave në fund,
-- ndaj kolonat e vjetra mbeten në të njëjtin rend; grant-et e pamjes ruhen.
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
  l.pershkrimi_en
from public.lokalet l;

update public.lokalet
set pershkrimi_en = 'Men''s barber in Mitrovica. Classic and modern haircuts, fades and beard trims, with Burim Bajrami.'
where id = '7828d796-304f-4253-aa38-a748cbcd5365';

-- Kontrolli: përshkrimi shqip dhe ai anglisht i Studios, nga pamja.
select emri, pershkrimi, pershkrimi_en
from public.lokalet_me_koordinata
where id = '7828d796-304f-4253-aa38-a748cbcd5365';
