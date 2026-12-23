-- Studio Burimi · llogaritë e vjetra me numër telefoni kalojnë në email, si llogaritë e reja.
--
-- 1. kalo_ne_email(p_email): përdoruesi i kyçur me llogari telefoni e bën email-in e vet email
--    të llogarisë. Prej atëherë hyn me email + fjalëkalimin që ka (fjalëkalimi nuk ndryshon).
--    Kthen 'ok', 'email_gabim', 'email_i_zene' ose 'jo_telefon'.
-- 2. Një herë: çdo llogari telefoni që ka email rikuperimi të lirë kalon menjëherë në atë email.
--    Ato me email të zënë mbeten me numër derisa përdoruesi të vendosë një email tjetër te Profili.

begin;

-- 1 ───────────────────────────────────────────────────────────────
create function public.kalo_ne_email_te_llogarise(p_id uuid, p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 or v_email like '%@tel.studioburimi.app' then
    return 'email_gabim';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_id and u.email like '%@tel.studioburimi.app') then
    return 'jo_telefon';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_email and u.id <> p_id) then
    return 'email_i_zene';
  end if;

  update auth.users
    set email = v_email,
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        updated_at = now()
    where id = p_id;
  update auth.identities
    set identity_data = identity_data || jsonb_build_object('email', v_email),
        updated_at = now()
    where user_id = p_id and provider = 'email';
  -- Email-i i llogarisë tani është i vërtetë: email-i i rikuperimit s'duhet më.
  delete from public.rikuperimi where perdoruesi_id = p_id;
  return 'ok';
end;
$$;

revoke all on function public.kalo_ne_email_te_llogarise(uuid, text) from public, anon, authenticated;

create function public.kalo_ne_email(p_email text)
returns text
language sql
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null then 'jo_telefon'
    else public.kalo_ne_email_te_llogarise(auth.uid(), p_email)
  end;
$$;

revoke all on function public.kalo_ne_email(text) from public, anon;
grant execute on function public.kalo_ne_email(text) to authenticated;

-- 2 ───────────────────────────────────────────────────────────────
do $$
declare
  r record;
begin
  for r in
    select u.id, k.email
    from auth.users u
    join public.rikuperimi k on k.perdoruesi_id = u.id
    where u.email like '%@tel.studioburimi.app'
  loop
    perform public.kalo_ne_email_te_llogarise(r.id, r.email);
  end loop;
end;
$$;

commit;
