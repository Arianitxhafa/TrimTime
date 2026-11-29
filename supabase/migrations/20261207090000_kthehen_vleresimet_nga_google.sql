-- Studio Burimi · kthehen vlerësimet nga Google Maps (u hoqën te 20261205090000)
--
-- Profili i Studios në Google Maps ka 5.0 me 2 vlerësime. Ato shfaqen në aplikacion me etiketën
-- "Google", veç vlerësimeve që klientët lënë në aplikacion pas terminit, dhe nuk hyjnë në
-- mesataren e aplikacionit. Emrat shkurtohen si te vlerësimet e tjera ("Arta K.").
-- Të gjithë që kanë hyrë i lexojnë; vetëm pronari i shton, i ndryshon ose i fshin.

begin;

create table public.vleresimet_nga_google (
  id uuid primary key default gen_random_uuid(),
  lokali_id uuid not null references public.lokalet (id) on delete cascade,
  emri text not null check (length(emri) between 1 and 60),
  yjet smallint not null check (yjet between 1 and 5),
  teksti text check (length(teksti) <= 2000),
  data date not null,
  krijuar_me timestamptz not null default now()
);

create index vleresimet_nga_google_lokali on public.vleresimet_nga_google (lokali_id, data desc);

alter table public.vleresimet_nga_google enable row level security;

create policy "Të gjithë që kanë hyrë lexojnë vlerësimet nga Google"
  on public.vleresimet_nga_google for select to authenticated
  using (true);

create policy "Pronari shton vlerësime nga Google"
  on public.vleresimet_nga_google for insert to authenticated
  with check (public.eshte_pronar(lokali_id));

create policy "Pronari ndryshon vlerësimet nga Google"
  on public.vleresimet_nga_google for update to authenticated
  using (public.eshte_pronar(lokali_id))
  with check (public.eshte_pronar(lokali_id));

create policy "Pronari fshin vlerësimet nga Google"
  on public.vleresimet_nga_google for delete to authenticated
  using (public.eshte_pronar(lokali_id));

revoke all on table public.vleresimet_nga_google from public, anon;
grant select, insert, update, delete on table public.vleresimet_nga_google to authenticated;

-- Dy vlerësimet e Google Maps (nëntor 2026): "3 months ago" dhe "3 years ago".
insert into public.vleresimet_nga_google (lokali_id, emri, yjet, teksti, data) values
  ('7828d796-304f-4253-aa38-a748cbcd5365', 'Lemisa H.', 5, 'really nice haircuts', '2026-08-28'),
  ('7828d796-304f-4253-aa38-a748cbcd5365', 'Atdhe Z.', 5, null, '2023-11-28');

commit;

-- Kontrolli: 2 rreshta me 5 yje.
select emri, yjet, teksti, data
from public.vleresimet_nga_google
where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
order by data desc;
