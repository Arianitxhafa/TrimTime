-- Studio Burimi · pika e saktë në hartë
--
-- Pika e mëparshme vinte nga Plus Code VVPC+X6 (qendra e një katrori ~14 m). Profili "StudioBurimi"
-- në Google Maps e ka gjilpërën te 42.8874874, 20.8706086, rreth 6 m larg. Harta dhe rruga në
-- aplikacion përdorin tani pikën e Google.

update public.lokalet
set vendndodhja = extensions.st_setsrid(extensions.st_makepoint(20.8706086, 42.8874874), 4326)::extensions.geography
where id = '7828d796-304f-4253-aa38-a748cbcd5365';

-- Kontrolli: lat 42.8874874, lng 20.8706086.
select emri,
       extensions.st_y(vendndodhja::extensions.geometry) as lat,
       extensions.st_x(vendndodhja::extensions.geometry) as lng
from public.lokalet
where id = '7828d796-304f-4253-aa38-a748cbcd5365';
