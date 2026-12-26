-- Studio Burimi · kujtesat e termineve i dërgon serveri
--
-- Deri tani çdo telefon i planifikonte vetë kujtesat. Kur berberi e anulonte terminin dhe klienti s'e
-- hapte më aplikacionin, kujtesa e vjetër vinte prapë. Tani databaza kontrollon çdo 5 minuta dhe e
-- dërgon kujtesën vetëm nëse termini vlen ende në atë çast:
--   • 24 orë para: "Nesër: Qethja"          (vetëm terminet e konfirmuara)
--   • 2 orë para:  "Pas 2 orësh: Qethja"    (vetëm terminet e konfirmuara)
--   • 1 orë pas:   "Si ishte qethja?"       (vetëm kur klienti s'e ka vlerësuar ende)
-- Përdoren pg_cron (orari) dhe pg_net (kërkesa te shërbimi push i Expo-s), falas te Supabase.
-- Asnjë çelës sekret. Ekzekutohet pas 20261226110000.

create extension if not exists pg_cron;
create extension if not exists pg_net;

begin;

-- Çka është dërguar, që e njëjta kujtesë të mos vijë dy herë. Kur termini zhvendoset, `fillon_me`
-- ndryshon dhe kujtesa e orës së re dërgohet sërish.
create table public.kujtesat_e_derguara (
  termini_id uuid not null references public.terminet (id) on delete cascade,
  lloji text not null check (lloji in ('24_ore', '2_ore', 'vleresimi')),
  fillon_me timestamptz not null,
  derguar_me timestamptz not null default now(),
  primary key (termini_id, lloji, fillon_me)
);

-- Vetëm serveri: aplikacioni as e lexon, as e shkruan.
alter table public.kujtesat_e_derguara enable row level security;
revoke all on public.kujtesat_e_derguara from anon, authenticated;
grant all on public.kujtesat_e_derguara to service_role;

create function public.dergo_kujtesat()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_tokeni text;
  v_derguar integer := 0;
begin
  delete from public.kujtesat_e_derguara where derguar_me < now() - interval '30 days';

  for v in
    -- Shërbimet e rezervuara bashkë janë një vizitë: një kujtesë, me orën e shërbimit të parë.
    with vizitat as (
      select
        (array_agg(t.id order by t.fillon_me, t.id))[1] as id,
        t.klienti_id,
        t.lokali_id,
        min(t.fillon_me) as fillon_me,
        max(t.mbaron_me) as mbaron_me,
        min(t.krijuar_me) as krijuar_me,
        bool_and(t.statusi = 'konfirmuar') as konfirmuar,
        array_agg(t.id) as idte,
        string_agg(s.emri, ' + ' order by t.fillon_me, t.id) as sherbimi,
        string_agg(coalesce(s.emri_en, s.emri), ' + ' order by t.fillon_me, t.id) as sherbimi_en
      from public.terminet t
      join public.sherbimet s on s.id = t.sherbimi_id
      where t.klienti_id is not null
        and t.statusi in ('ne_pritje', 'konfirmuar', 'perfunduar')
        and t.fillon_me between now() - interval '1 day' and now() + interval '25 hours'
      group by public.vizita_e_terminit(t), t.berberi_id, t.klienti_id, t.lokali_id
    ),
    -- Dritaret janë më të gjera se 5 minuta, që një kontroll i humbur të mos e humbë kujtesën. Kush
    -- rezervon më vonë se çasti i kujtesës, nuk e merr menjëherë pas rezervimit.
    per_dergim as (
      select z.*, '24_ore' as lloji from vizitat z
      where z.konfirmuar
        and z.fillon_me > now() + interval '23 hours' and z.fillon_me <= now() + interval '24 hours'
        and z.krijuar_me <= z.fillon_me - interval '24 hours'
      union all
      select z.*, '2_ore' from vizitat z
      where z.konfirmuar
        and z.fillon_me > now() + interval '105 minutes' and z.fillon_me <= now() + interval '2 hours'
        and z.krijuar_me <= z.fillon_me - interval '2 hours'
      union all
      select z.*, 'vleresimi' from vizitat z
      where z.mbaron_me <= now() - interval '1 hour' and z.mbaron_me > now() - interval '3 hours'
        and not exists (
          select 1 from public.terminet x
          where x.id = any (z.idte) and x.statusi = 'ne_pritje'
        )
        and not exists (select 1 from public.vleresimet r where r.termini_id = any (z.idte))
    )
    select
      p.*,
      l.emri as lokali,
      to_char(p.fillon_me at time zone l.zona_kohore, 'HH24:MI') as ora,
      coalesce(k.gjuha = 'en', false) as en
    from per_dergim p
    join public.lokalet l on l.id = p.lokali_id
    left join public.profilet k on k.id = p.klienti_id
    where exists (select 1 from public.tokenat_e_njoftimeve n where n.perdoruesi_id = p.klienti_id)
  loop
    insert into public.kujtesat_e_derguara (termini_id, lloji, fillon_me)
    values (v.id, v.lloji, v.fillon_me)
    on conflict do nothing;
    continue when not found;

    for v_tokeni in
      select n.tokeni from public.tokenat_e_njoftimeve n where n.perdoruesi_id = v.klienti_id
    loop
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := jsonb_build_object(
          'to', v_tokeni,
          'title', case v.lloji
            when '24_ore' then case when v.en then 'Tomorrow: ' || v.sherbimi_en else 'Nesër: ' || v.sherbimi end
            when '2_ore' then case when v.en then 'In 2 hours: ' || v.sherbimi_en else 'Pas 2 orësh: ' || v.sherbimi end
            else case when v.en then 'How was your haircut?' else 'Si ishte qethja?' end
          end,
          'body', case
            when v.lloji = 'vleresimi' and v.en then 'Rate ' || v.sherbimi_en || ' at ' || v.lokali || ': just one tap.'
            when v.lloji = 'vleresimi' then 'Vlerëso ' || v.sherbimi || ' te ' || v.lokali || ': vetëm një prekje.'
            when v.en then v.ora || ' at ' || v.lokali
            else 'Ora ' || v.ora || ' te ' || v.lokali
          end,
          'sound', 'default',
          'priority', 'high',
          'channelId', 'terminet',
          -- Pas kësaj kohe kujtesa s'ka më kuptim (telefoni i fikur ose pa internet).
          'ttl', case v.lloji when '24_ore' then 14400 when '2_ore' then 5400 else 43200 end,
          'data', jsonb_build_object(
            'url', case when v.lloji = 'vleresimi' then '/vlereso/' || v.id else '/terminet-e-mia' end
          )
        ),
        headers := '{"Accept": "application/json", "Content-Type": "application/json"}'::jsonb
      );
      v_derguar := v_derguar + 1;
    end loop;
  end loop;

  return v_derguar;
end;
$$;

revoke all on function public.dergo_kujtesat() from public, anon, authenticated;

select cron.schedule('kujtesat-e-termineve', '*/5 * * * *', 'select public.dergo_kujtesat()');

commit;

-- Kontrolli: pritet "po" në të dy rreshtat.
select 'orari aktiv' as kontrolli,
  case when exists (select 1 from cron.job where jobname = 'kujtesat-e-termineve' and active) then 'po' else 'jo' end as gati
union all
select 'funksioni i mbyllur',
  case when has_function_privilege('authenticated', 'public.dergo_kujtesat()', 'EXECUTE') then 'jo' else 'po' end;
