-- Një rezervim me disa shërbime ruhet si disa rreshta në terminet (një për çdo shërbim), të krijuar
-- në të njëjtin çast (krijuar_me e njëjtë). Kur klienti anulonte, anulohej vetëm rreshti i shtypur
-- dhe shërbimet e tjera të së njëjtës vizitë mbeteshin te "Terminet e mia".
--
-- Tani, kur anulon klienti, anulohet e gjithë vizita. Afati kontrollohet nga shërbimi i parë.
-- Stafi vazhdon ta anulojë vetëm rreshtin që zgjedh (p.sh. heq një shërbim nga vizita).

create or replace function public.anulo_terminin(p_termini_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_perdoruesi uuid := (select auth.uid());
  v_termini public.terminet%rowtype;
  v_afati integer;
  v_eshte_stafi boolean;
  v_fillimi timestamptz;
begin
  select * into v_termini from public.terminet where id = p_termini_id for update;
  if not found then
    raise exception 'Termini nuk u gjet' using errcode = 'P0002';
  end if;

  v_eshte_stafi := public.eshte_anetar(v_termini.lokali_id);
  if v_termini.klienti_id is distinct from v_perdoruesi and not v_eshte_stafi then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;

  if v_termini.statusi not in ('ne_pritje', 'konfirmuar') then
    raise exception 'Termini nuk mund të anulohet' using errcode = 'TT003';
  end if;

  -- Stafi anulon vetëm rreshtin e zgjedhur, pa afat.
  if v_eshte_stafi and v_termini.klienti_id is distinct from v_perdoruesi then
    update public.terminet set statusi = 'anuluar' where id = p_termini_id;
    return;
  end if;

  -- Klienti: e gjithë vizita (shërbimet e rezervuara bashkë).
  select min(fillon_me) into v_fillimi
  from public.terminet
  where klienti_id = v_termini.klienti_id
    and lokali_id = v_termini.lokali_id
    and krijuar_me = v_termini.krijuar_me
    and statusi in ('ne_pritje', 'konfirmuar');

  select anulimi_deri_ore into v_afati from public.lokalet where id = v_termini.lokali_id;
  if now() > v_fillimi - make_interval(hours => v_afati) then
    raise exception 'Afati për anulim ka kaluar' using errcode = 'TT002';
  end if;

  update public.terminet
  set statusi = 'anuluar'
  where klienti_id = v_termini.klienti_id
    and lokali_id = v_termini.lokali_id
    and krijuar_me = v_termini.krijuar_me
    and statusi in ('ne_pritje', 'konfirmuar');
end;
$$;

revoke all on function public.anulo_terminin(uuid) from public, anon;
grant execute on function public.anulo_terminin(uuid) to authenticated, service_role;
