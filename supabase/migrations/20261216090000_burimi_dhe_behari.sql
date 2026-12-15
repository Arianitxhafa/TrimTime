-- Studio Burimi · Burim dhe Behar Bajrami si berberë, pa pritur regjistrimin e tyre
--
-- Që klientët të mund të rezervojnë te ata menjëherë. Çdo berber ka nevojë për një rresht te
-- auth.users (profilet.id e kërkon), ndaj krijohen dy rreshta PA email, PA telefon dhe PA fjalëkalim:
-- askush nuk mund të hyjë me ta. Trigger-i krijo_profilin_e_ri u krijon profilin me emrin.
--
-- Roli është "berber", jo "pronar": kështu pronari me llogari mund t'ua ndryshojë orarin, pushimet
-- dhe t'i çaktivizojë, dhe rregulli "Studio ka të paktën një pronar aktiv" vlen vetëm për llogari të
-- vërteta. Kur Burimi ose Behari të regjistrohen vetë me kodin e ftesës si pronarë, rreshti i këtushëm
-- çaktivizohet te Lokali → Stafi.
--
-- Orari: ai i Studios (orar_i_vecante = false). Mund të ekzekutohet disa herë pa dyfishuar asgjë.

begin;

insert into auth.users (
  instance_id, id, aud, role,
  encrypted_password, confirmation_token, recovery_token,
  email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select
  '00000000-0000-0000-0000-000000000000', b.id, 'authenticated', 'authenticated',
  '', '', '', '', '',
  '{}'::jsonb, jsonb_build_object('emri', b.emri), now(), now()
from (values
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'Burim Bajrami'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'Behar Bajrami')
) as b(id, emri)
on conflict (id) do nothing;

insert into public.anetaret_e_lokalit (lokali_id, profili_id, roli, aktiv)
values
  ('7828d796-304f-4253-aa38-a748cbcd5365', 'b0000000-0000-4000-8000-000000000001', 'berber', true),
  ('7828d796-304f-4253-aa38-a748cbcd5365', 'b0000000-0000-4000-8000-000000000002', 'berber', true)
on conflict (lokali_id, profili_id) do nothing;

commit;

-- Kontrolli: duhet të dalin tre berberë aktivë (Bujari, Behari dhe Burimi).
select p.emri, a.roli, a.aktiv
from public.anetaret_e_lokalit a
join public.profilet p on p.id = a.profili_id
where a.lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365'
order by (a.roli = 'pronar') desc, p.emri;
