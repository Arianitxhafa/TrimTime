-- Një klient mund të ketë vetëm një rezervim në ditë. Një rezervim me disa shërbime numërohet një
-- (rreshtat e tij kanë të njëjtën krijuar_me). Vlen te rezervimi i ri dhe te ndryshimi i ditës.
--   * Termini i anuluar ose ku klienti nuk erdhi nuk numërohet: dita lirohet.
--   * Stafi nuk kufizohet: mund të shtojë dhe të zhvendosë termine si më parë.
-- Mund të ekzekutohet disa herë pa problem.

create or replace function public.kontrollo_nje_rezervim_ne_dite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zona text;
  v_dita date;
begin
  -- Vetëm kur vepron vetë klienti.
  if new.klienti_id is null or new.klienti_id is distinct from (select auth.uid()) then
    return new;
  end if;

  select l.zona_kohore into v_zona from public.lokalet l where l.id = new.lokali_id;
  v_dita := (new.fillon_me at time zone v_zona)::date;

  -- Dy kërkesa të njëkohshme të të njëjtit klient presin njëra-tjetrën.
  perform pg_advisory_xact_lock(hashtextextended('nje_rezervim_ne_dite:' || new.klienti_id::text, 0));

  if exists (
    select 1
    from public.terminet t
    where t.klienti_id = new.klienti_id
      and t.lokali_id = new.lokali_id
      and t.krijuar_me <> new.krijuar_me
      and t.statusi in ('ne_pritje', 'konfirmuar', 'perfunduar')
      and t.fillon_me >= v_dita::timestamp at time zone v_zona
      and t.fillon_me < (v_dita + 1)::timestamp at time zone v_zona
  ) then
    raise exception 'Ke tashmë një termin në këtë ditë' using errcode = 'TT013';
  end if;

  return new;
end;
$$;

revoke all on function public.kontrollo_nje_rezervim_ne_dite() from public, anon, authenticated;

drop trigger if exists terminet_nje_ne_dite on public.terminet;
create trigger terminet_nje_ne_dite
before insert or update of fillon_me on public.terminet
for each row execute function public.kontrollo_nje_rezervim_ne_dite();

-- Kontrolli: duhet të dalë një rresht, "terminet_nje_ne_dite".
select tgname from pg_trigger
where tgrelid = 'public.terminet'::regclass and tgname = 'terminet_nje_ne_dite';
