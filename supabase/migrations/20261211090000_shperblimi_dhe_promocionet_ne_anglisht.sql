-- Studio Burimi · shpërblimi i besnikërisë dhe titujt e promocioneve në anglisht
--
-- Kontrolli i plotë i gjuhës gjeti dy tekste të tjera që stafi i shkruan vetëm në shqip dhe që
-- klienti i sheh edhe në English: shpërblimin e kartës së besnikërisë dhe titullin e promocionit.
-- Shtohen kolonat opsionale *_en, me të njëjtin rregull si te shërbimet: në English tregohet
-- teksti anglisht kur ka, përndryshe ai shqip. Grant-et dhe RLS e tabelave mbulojnë kolonat e reja.

alter table public.lokalet
  add column if not exists besnikeria_shperblimi_en text
    check (besnikeria_shperblimi_en is null or char_length(besnikeria_shperblimi_en) <= 80);

alter table public.promocionet
  add column if not exists titulli_en text
    check (titulli_en is null or char_length(titulli_en) between 2 and 60);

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
  l.besnikeria_shperblimi_en
from public.lokalet l;

-- Kontrolli: dy kolonat e reja ekzistojnë (pritet 2 rreshta).
select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and ((table_name = 'lokalet_me_koordinata' and column_name = 'besnikeria_shperblimi_en')
    or (table_name = 'promocionet' and column_name = 'titulli_en'));
