-- Studio Burimi · tre pronarë (Burimi, Bujari dhe Behari)
--
-- Të tre janë pronarë të lokalit. Baza i lejonte disa pronarë, por kodi i ftesës jepte gjithmonë
-- rolin "berber". Ky migrim:
--   1. i jep ftesës një rol: pronari zgjedh nëse fton një pronar ose një berber;
--   2. e mbron Studion që të mos mbetet kurrë pa pronar aktiv dhe nuk lejon që një pronar t'i
--      ndryshojë ose t'i heqë rolin një pronari tjetër (vetëm vetes);
--   3. ndryshon fshirjen e llogarisë: më parë, kur fshihej llogaria e lokalet.pronari_id, fshihej
--      e gjithë Studio me të gjitha terminet. Tani Studio nuk fshihet kurrë; terminet e personit
--      kalojnë te një pronar tjetër, dhe pronari i fundit nuk mund ta fshijë llogarinë.

-- 1. Roli në ftesë ---------------------------------------------------------------------------

alter table public.ftesat
  add column if not exists roli public.roli_ne_lokal not null default 'berber';

drop function if exists public.krijo_ftesen(uuid);

create function public.krijo_ftesen(p_lokali_id uuid, p_roli public.roli_ne_lokal default 'berber')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Pa 0/O dhe 1/I që kodi të mos ngatërrohet kur lexohet me zë.
  shkronjat constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_kodi text;
begin
  if not public.eshte_pronar(p_lokali_id) then
    raise exception 'Vetëm pronari mund të ftojë stafin' using errcode = '42501';
  end if;

  loop
    select string_agg(substr(shkronjat, 1 + floor(random() * length(shkronjat))::int, 1), '')
      into v_kodi
      from generate_series(1, 8);
    exit when not exists (select 1 from public.ftesat where kodi = v_kodi);
  end loop;

  insert into public.ftesat (kodi, lokali_id, krijuar_nga, roli)
  values (v_kodi, p_lokali_id, (select auth.uid()), coalesce(p_roli, 'berber'));

  return v_kodi;
end;
$$;

revoke execute on function public.krijo_ftesen(uuid, public.roli_ne_lokal) from public, anon;
grant execute on function public.krijo_ftesen(uuid, public.roli_ne_lokal) to authenticated;

create or replace function public.prano_ftesen(p_kodi text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ftesa public.ftesat%rowtype;
  v_perdoruesi uuid := (select auth.uid());
begin
  if v_perdoruesi is null then
    raise exception 'Duhet të hysh në llogari' using errcode = '42501';
  end if;

  select * into v_ftesa
  from public.ftesat
  where kodi = upper(trim(p_kodi))
  for update;

  if not found or v_ftesa.perdorur_nga is not null or v_ftesa.skadon_me < now() then
    raise exception 'Kodi i ftesës nuk është i vlefshëm' using errcode = 'P0002';
  end if;

  -- Roli vjen nga ftesa. Një pronar që përdor një kod berberi mbetet pronar.
  insert into public.anetaret_e_lokalit (lokali_id, profili_id, roli, aktiv)
  values (v_ftesa.lokali_id, v_perdoruesi, v_ftesa.roli, true)
  on conflict (lokali_id, profili_id) do update
    set aktiv = true,
        roli = case
          when excluded.roli = 'pronar' then 'pronar'::public.roli_ne_lokal
          else public.anetaret_e_lokalit.roli
        end;

  update public.ftesat
  set perdorur_nga = v_perdoruesi, perdorur_me = now()
  where kodi = v_ftesa.kodi;

  return v_ftesa.lokali_id;
end;
$$;

revoke execute on function public.prano_ftesen(text) from public, anon;
grant execute on function public.prano_ftesen(text) to authenticated;

-- 2. Mbrojtja e pronarëve ---------------------------------------------------------------------

-- Një pronar mund ta ndryshojë ose ta heqë vetëm veten, jo një pronar tjetër. auth.uid() është null
-- vetëm në SQL Editor, ku lejohet gjithçka.
create or replace function public.mbro_pronaret()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perdoruesi uuid := (select auth.uid());
begin
  if old.roli = 'pronar'
     and v_perdoruesi is not null
     and old.profili_id <> v_perdoruesi then
    raise exception 'Një pronar nuk mund të ndryshojë një pronar tjetër' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists anetaret_mbro_pronaret on public.anetaret_e_lokalit;
create trigger anetaret_mbro_pronaret
  before update or delete on public.anetaret_e_lokalit
  for each row execute function public.mbro_pronaret();

-- Pas çdo ndryshimi, lokali duhet të ketë të paktën një pronar aktiv.
create or replace function public.kontrollo_pronarin_aktiv()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.lokalet where id = old.lokali_id)
     and not exists (
       select 1 from public.anetaret_e_lokalit
       where lokali_id = old.lokali_id and roli = 'pronar' and aktiv
     ) then
    raise exception 'Studio duhet të ketë të paktën një pronar aktiv' using errcode = 'TT012';
  end if;
  return null;
end;
$$;

drop trigger if exists anetaret_pronari_aktiv on public.anetaret_e_lokalit;
create trigger anetaret_pronari_aktiv
  after update or delete on public.anetaret_e_lokalit
  for each row execute function public.kontrollo_pronarin_aktiv();

revoke all on function public.mbro_pronaret() from public, anon, authenticated;
revoke all on function public.kontrollo_pronarin_aktiv() from public, anon, authenticated;

-- 3. Fshirja e llogarisë pa e fshirë Studion -------------------------------------------------

create or replace function public.fshij_llogarine()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perdoruesi uuid := auth.uid();
  v_anetaresia record;
  v_pasuesi uuid;
begin
  if v_perdoruesi is null then
    raise exception using errcode = 'TT008', message = 'Duhet të hysh në llogari.';
  end if;

  -- Pronari i fundit aktiv nuk mund të largohet: Studio do mbetej pa pronar.
  if exists (
    select 1
    from public.anetaret_e_lokalit a
    where a.profili_id = v_perdoruesi and a.roli = 'pronar' and a.aktiv
      and not exists (
        select 1 from public.anetaret_e_lokalit b
        where b.lokali_id = a.lokali_id and b.roli = 'pronar' and b.aktiv
          and b.profili_id <> v_perdoruesi
      )
  ) then
    raise exception using errcode = 'TT012', message = 'Studio duhet të ketë të paktën një pronar aktiv.';
  end if;

  -- Si klient: terminet e ardhshme anulohen dhe të gjitha mbeten pa të dhëna personale.
  update public.terminet
  set statusi = 'anuluar'
  where klienti_id = v_perdoruesi
    and statusi in ('ne_pritje', 'konfirmuar')
    and fillon_me > now();

  update public.terminet
  set emri_klientit = 'Llogari e fshirë', telefoni_klientit = null
  where klienti_id = v_perdoruesi;

  -- Si staf: terminet aktive me të anulohen (nuk ka kush t'i bëjë), pastaj historiku kalon te një
  -- pronar tjetër aktiv i lokalit, që të ruhen të ardhurat dhe statistikat. Lokali nuk fshihet.
  update public.terminet
  set statusi = 'anuluar'
  where berberi_id = v_perdoruesi
    and statusi in ('ne_pritje', 'konfirmuar');

  for v_anetaresia in
    select distinct t.lokali_id
    from public.terminet t
    where t.berberi_id = v_perdoruesi
    union
    select l.id from public.lokalet l where l.pronari_id = v_perdoruesi
  loop
    select a.profili_id into v_pasuesi
    from public.anetaret_e_lokalit a
    where a.lokali_id = v_anetaresia.lokali_id
      and a.roli = 'pronar' and a.aktiv
      and a.profili_id <> v_perdoruesi
    order by a.krijuar_me
    limit 1;

    if v_pasuesi is null then
      raise exception using errcode = 'TT012', message = 'Studio duhet të ketë të paktën një pronar aktiv.';
    end if;

    update public.terminet
    set berberi_id = v_pasuesi
    where lokali_id = v_anetaresia.lokali_id and berberi_id = v_perdoruesi;

    update public.lokalet
    set pronari_id = v_pasuesi
    where id = v_anetaresia.lokali_id and pronari_id = v_perdoruesi;
  end loop;

  delete from auth.users where id = v_perdoruesi;
end;
$$;

revoke all on function public.fshij_llogarine() from public, anon;
grant execute on function public.fshij_llogarine() to authenticated;

-- Kontrolli: ftesat kanë rol, dhe Studio ka të paktën një pronar aktiv (pritet: true, 1 ose më shumë).
select
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'ftesat' and column_name = 'roli'
  ) as ftesa_ka_rol,
  (select count(*) from public.anetaret_e_lokalit
   where lokali_id = '7828d796-304f-4253-aa38-a748cbcd5365' and roli = 'pronar' and aktiv) as pronare_aktive;
