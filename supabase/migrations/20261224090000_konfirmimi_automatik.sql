-- Studio Burimi · Konfirmimi automatik i termineve në pritje.
--
-- Klienti rezervon dhe termini del "Në pritje" (pranimi_automatik = false). Berberi merr email
-- dhe e konfirmon te Sot. Nëse s'e konfirmon askush (as nuk e refuzon) brenda 30 minutave,
-- termini konfirmohet vetë, që klienti të mos mbetet pa përgjigje.
--
-- Një punë e pg_cron e kontrollon çdo 5 minuta. Terminet që kanë filluar ose kaluar nuk preken.

create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.konfirmo_terminet_ne_pritje()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_numri integer;
begin
  update public.terminet
  set statusi = 'konfirmuar'
  where statusi = 'ne_pritje'
    and krijuar_me <= now() - interval '30 minutes'
    and fillon_me > now();
  get diagnostics v_numri = row_count;
  return v_numri;
end;
$$;

-- Vetëm pg_cron (postgres) e thërret; aplikacioni jo.
revoke all on function public.konfirmo_terminet_ne_pritje() from public, anon, authenticated;

-- Çdo 5 minuta. Me të njëjtin emër, cron.schedule e zëvendëson punën kur migrimi ekzekutohet sërish.
select cron.schedule(
  'konfirmo-terminet-ne-pritje',
  '*/5 * * * *',
  $$select public.konfirmo_terminet_ne_pritje()$$
);
