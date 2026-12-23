-- Studio Burimi · llogaritë e reja krijohen me email (jo më me numër telefoni).
--
-- 1. llogaria_e_identitetit(identiteti): gjen llogarinë nga email-i ose nga numri i telefonit
--    (llogaritë e vjetra me telefon vazhdojnë të punojnë).
-- 2. pergatit_kodin_e_rikuperimit dhe rivendos_fjalekalimin_me_kod pranojnë tani edhe email-in.
--    Parametri mbetet p_telefoni, që aplikacionet e instaluara të mos prishen. Kodi dërgohet te
--    email-i i rikuperimit, ose te email-i i llogarisë kur ai është i vërtetë.

begin;

-- 1 ───────────────────────────────────────────────────────────────
create function public.llogaria_e_identitetit(p_identiteti text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when position('@' in coalesce(p_identiteti, '')) > 0 then (
      select u.id
      from auth.users u
      where lower(u.email) = lower(trim(p_identiteti))
        and u.email not like '%@tel.studioburimi.app'
      limit 1
    )
    else public.llogaria_e_telefonit(p_identiteti)
  end;
$$;

revoke all on function public.llogaria_e_identitetit(text) from public, anon, authenticated;

-- 2 ───────────────────────────────────────────────────────────────
create or replace function public.pergatit_kodin_e_rikuperimit(p_telefoni text)
returns table (email text, kodi text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_email text;
  v_kodi text;
begin
  v_id := public.llogaria_e_identitetit(p_telefoni);
  if v_id is null then
    return;
  end if;

  select coalesce(
    (select r.email from public.rikuperimi r where r.perdoruesi_id = v_id),
    (select u.email from auth.users u where u.id = v_id and u.email not like '%@tel.studioburimi.app')
  ) into v_email;
  if v_email is null then
    return;
  end if;

  -- Jo më shumë se një email në minutë për të njëjtën llogari.
  if exists (
    select 1 from public.kodet_e_rivendosjes k
    where k.perdoruesi_id = v_id and k.krijuar_me > now() - interval '1 minute'
  ) then
    return;
  end if;

  -- 6 shifra nga një burim i rastësishëm kriptografik.
  v_kodi := lpad(
    (('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text,
    6, '0'
  );

  insert into public.kodet_e_rivendosjes (perdoruesi_id, kodi_hash, skadon_me, tentativat, krijuar_me)
  values (v_id, extensions.crypt(v_kodi, extensions.gen_salt('bf', 8)), now() + interval '15 minutes', 0, now())
  on conflict (perdoruesi_id) do update
    set kodi_hash = excluded.kodi_hash,
        skadon_me = excluded.skadon_me,
        tentativat = 0,
        krijuar_me = excluded.krijuar_me;

  return query select v_email, v_kodi;
end;
$$;

create or replace function public.rivendos_fjalekalimin_me_kod(p_telefoni text, p_kodi text, p_fjalekalimi text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_rreshti public.kodet_e_rivendosjes;
begin
  if length(coalesce(p_fjalekalimi, '')) < 8 or length(p_fjalekalimi) > 72 then
    return 'fjalekalimi_i_shkurter';
  end if;

  v_id := public.llogaria_e_identitetit(p_telefoni);
  if v_id is null then
    return 'kodi_gabim';
  end if;

  select * into v_rreshti from public.kodet_e_rivendosjes where perdoruesi_id = v_id for update;
  if not found or v_rreshti.skadon_me < now() or v_rreshti.tentativat >= 5 then
    return 'kodi_gabim';
  end if;

  if extensions.crypt(trim(coalesce(p_kodi, '')), v_rreshti.kodi_hash) <> v_rreshti.kodi_hash then
    update public.kodet_e_rivendosjes set tentativat = tentativat + 1 where perdoruesi_id = v_id;
    return 'kodi_gabim';
  end if;

  update auth.users
    set encrypted_password = extensions.crypt(p_fjalekalimi, extensions.gen_salt('bf', 10)),
        updated_at = now()
    where id = v_id;
  delete from public.kodet_e_rivendosjes where perdoruesi_id = v_id;
  return 'ok';
end;
$$;

commit;
