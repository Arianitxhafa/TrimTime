-- Studio Burimi · shërbimet dhe çmimet e vërteta
--
-- Nga lista e çmimeve të Studios (dërguar nga Burimi në Instagram, dhjetor 2026). Kohëzgjatjet janë
-- të përkohshme derisa t'i konfirmojë berberi; stafi i ndryshon te Lokali → Shërbimet.
-- Shatiri ka tre çmime (10€, 15€, 20€): ruhet si një shërbim me çmim bazë 10€ dhe me çmimet e tjera
-- te kolona e re `cmimet_tjera_centa`; aplikacioni i shfaq të tria, si te lista.

-- 0. Çmimet e tjera të mundshme të një shërbimi (null: ka vetëm një çmim).
alter table public.sherbimet
  add column if not exists cmimet_tjera_centa integer[]
  check (cmimet_tjera_centa is null or (
    cardinality(cmimet_tjera_centa) between 1 and 5 and 0 <= all (cmimet_tjera_centa)
  ));

-- 1. Shërbimet e provës largohen. Ai që ka termine (historiku) vetëm çaktivizohet, që terminet e
--    vjetra të mos humbasin.
delete from public.sherbimet s
where s.lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
  and s.emri in (
    'Prerje klasike', 'Prerje moderne (fade)', 'Rregullim i mjekrës',
    'Prerje dhe mjekër', 'Larje dhe stilim', 'Prerje për fëmijë'
  )
  and not exists (select 1 from public.terminet t where t.sherbimi_id = s.id);

update public.sherbimet
set aktiv = false, renditja = 100
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
  and emri in (
    'Prerje klasike', 'Prerje moderne (fade)', 'Rregullim i mjekrës',
    'Prerje dhe mjekër', 'Larje dhe stilim', 'Prerje për fëmijë'
  );

-- 2. Shërbimet e vërteta, në rendin e listës së Studios. Nuk shtohen dy herë nëse migrimi
--    ekzekutohet sërish.
insert into public.sherbimet (
  lokali_id, emri, emri_en, pershkrimi, pershkrimi_en,
  cmimi_centa, kohezgjatja_min, pushimi_pas_min, aktiv, renditja
)
select '7828d796-304f-4253-aa38-a748cbcd5365', v.emri, v.emri_en, v.pershkrimi, v.pershkrimi_en,
       v.cmimi_centa, v.kohezgjatja_min, 0, true, v.renditja
from (values
  ('Qethja',                       'Haircut',                null, null,                                                        500,  30, 0),
  ('Mjekrra',                      'Beard',                  null, null,                                                        200,  15, 1),
  ('Ngjyrosja e Flokëve',          'Hair colouring',         null, null,                                                       1000,  45, 2),
  ('Ngjyrosja e Mjekrrës',         'Beard colouring',        null, null,                                                        400,  20, 3),
  ('Larja',                        'Hair wash',              null, null,                                                        100,  10, 4),
  ('Shatiri',                      null,
     'Çmimi (10€, 15€ ose 20€) caktohet në Studio.',
     'The price (€10, €15 or €20) is set at the Studio.',                                                         1000,  30, 5),
  ('Pastrimi i Fytyrës me Avull',  'Steam facial cleansing', null, null,                                                       1500,  30, 6),
  ('Frizura',                      'Hair styling',           null, null,                                                        200,  10, 7),
  ('Fenirimi',                     'Blow-dry',               null, null,                                                        200,  10, 8)
) as v(emri, emri_en, pershkrimi, pershkrimi_en, cmimi_centa, kohezgjatja_min, renditja)
where not exists (
  select 1 from public.sherbimet s
  where s.lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and s.emri = v.emri
);

update public.sherbimet
set cmimet_tjera_centa = array[1500, 2000]
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and emri = 'Shatiri';

-- Kontrolli: 9 shërbime aktive, me çmimet e listës (në cent: 500 = 5€).
select renditja, emri, emri_en, cmimi_centa, cmimet_tjera_centa, kohezgjatja_min
from public.sherbimet
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and aktiv
order by renditja;
