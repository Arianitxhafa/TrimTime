-- Studio Burimi · emrat e shërbimeve dhe produkteve në anglisht
--
-- Aplikacioni ka dy gjuhë. Emrat dhe përshkrimet ruheshin vetëm në shqip, ndaj në anglisht dilnin
-- në shqip. Shtohen kolonat opsionale *_en: kur gjuha është English dhe kolona ka tekst, aplikacioni
-- e tregon atë; përndryshe tregon emrin shqip. RLS dhe grant-et e tabelave mbulojnë edhe kolonat e reja.

alter table public.sherbimet
  add column if not exists emri_en text check (emri_en is null or length(emri_en) between 1 and 80),
  add column if not exists pershkrimi_en text check (pershkrimi_en is null or length(pershkrimi_en) <= 500);

alter table public.produktet
  add column if not exists emri_en text check (emri_en is null or length(emri_en) between 1 and 120),
  add column if not exists pershkrimi_en text check (pershkrimi_en is null or length(pershkrimi_en) <= 1000);

-- Gjashtë shërbimet e Studios që ekzistojnë tani.
update public.sherbimet set emri_en = case emri
    when 'Larje dhe stilim' then 'Wash and styling'
    when 'Prerje dhe mjekër' then 'Haircut and beard'
    when 'Prerje klasike' then 'Classic haircut'
    when 'Prerje moderne (fade)' then 'Modern haircut (fade)'
    when 'Prerje për fëmijë' then 'Kids'' haircut'
    when 'Rregullim i mjekrës' then 'Beard trim'
    else emri_en
  end
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365';

-- Kontrolli: 6 shërbime, secili me emrin në anglisht.
select emri, emri_en
from public.sherbimet
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
order by renditja, emri;
