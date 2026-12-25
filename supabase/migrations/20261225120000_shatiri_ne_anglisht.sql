-- "Shatiri" (disa fije flokësh çelen më shumë se të tjerat) merr emrin anglisht "Highlights".
-- Emri shqip, çmimi dhe kohëzgjatja nuk ndryshojnë. Mund të ekzekutohet disa herë pa problem.
update public.sherbimet
set emri_en = 'Highlights'
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and emri = 'Shatiri';

-- Kontrolli: duhet të dalë një rresht, "Shatiri | Highlights".
select emri, emri_en, cmimi_centa, cmimet_tjera_centa
from public.sherbimet
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and emri = 'Shatiri';
