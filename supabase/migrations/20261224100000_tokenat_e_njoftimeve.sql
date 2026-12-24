-- Njoftimet push nga aplikacioni: "adresa" e njoftimeve (Expo push token) e çdo telefoni ku ka
-- hyrë përdoruesi. Funksioni "dergo-njoftimin" i lexon me çelësin e serverit, që t'i njoftojë
-- berberin për kërkesën e re dhe klientin kur termini konfirmohet ose refuzohet.
--
-- Aplikacioni s'shkruan direkt në tabelë: përdor ruaj_tokenin_e_njoftimeve dhe
-- fshi_tokenin_e_njoftimeve. Kështu, kur në të njëjtin telefon hyn një llogari tjetër, tokeni
-- kalon te llogaria e re dhe njoftimet e llogarisë së vjetër nuk vijnë më aty.

create table public.tokenat_e_njoftimeve (
  tokeni text primary key check (char_length(tokeni) between 10 and 200),
  perdoruesi_id uuid not null references auth.users (id) on delete cascade,
  platforma text not null default 'ios' check (platforma in ('ios', 'android')),
  perditesuar_me timestamptz not null default now()
);

create index tokenat_e_njoftimeve_perdoruesi_idx on public.tokenat_e_njoftimeve (perdoruesi_id);

alter table public.tokenat_e_njoftimeve enable row level security;

-- Përdoruesi sheh vetëm tokenat e vet; shkrimi kalon nga funksionet më poshtë.
create policy "tokenat: përdoruesi sheh të vetët"
  on public.tokenat_e_njoftimeve for select
  to authenticated
  using (perdoruesi_id = (select auth.uid()));

revoke all on public.tokenat_e_njoftimeve from anon, authenticated;
grant select on public.tokenat_e_njoftimeve to authenticated;
grant all on public.tokenat_e_njoftimeve to service_role;

create function public.ruaj_tokenin_e_njoftimeve(p_tokeni text, p_platforma text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Duhet të hysh në llogari';
  end if;
  insert into public.tokenat_e_njoftimeve (tokeni, perdoruesi_id, platforma)
  values (p_tokeni, auth.uid(), case when p_platforma = 'android' then 'android' else 'ios' end)
  on conflict (tokeni) do update
    set perdoruesi_id = excluded.perdoruesi_id,
        platforma = excluded.platforma,
        perditesuar_me = now();
end;
$$;

create function public.fshi_tokenin_e_njoftimeve(p_tokeni text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.tokenat_e_njoftimeve
  where tokeni = p_tokeni and perdoruesi_id = auth.uid();
$$;

revoke all on function public.ruaj_tokenin_e_njoftimeve(text, text) from public, anon;
revoke all on function public.fshi_tokenin_e_njoftimeve(text) from public, anon;
grant execute on function public.ruaj_tokenin_e_njoftimeve(text, text) to authenticated;
grant execute on function public.fshi_tokenin_e_njoftimeve(text) to authenticated;
