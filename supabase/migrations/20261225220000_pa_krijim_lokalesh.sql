-- Aplikacioni ka vetëm një lokal, Studio Burimi, ndaj askush nuk krijon ose fshin lokale nga telefoni.
-- Leja kishte mbetur nga katalogu i vjetër: një përdorues mund të krijonte një lokal të vetin, të shtonte
-- si "anëtar" një llogari tjetër dhe t'ia lexonte profilin (emrin dhe telefonin).

revoke insert, delete on public.lokalet from anon, authenticated;

-- Stafi shtohet vetëm me kodin e ftesës (prano_ftesen, që punon me të drejtat e serverit).
revoke insert on public.anetaret_e_lokalit from anon, authenticated;

-- Anëtari nuk kalohet te një llogari ose lokal tjetër; pronari ndryshon vetëm nëse është aktiv.
revoke update on public.anetaret_e_lokalit from anon, authenticated;
grant update (aktiv) on public.anetaret_e_lokalit to authenticated;

-- Të drejta që aplikacioni nuk i përdor kurrë.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Kontrolli: duhet të dalë një rresht me "false, false, false, true".
select
  has_table_privilege('authenticated', 'public.lokalet', 'insert') as krijon_lokal,
  has_table_privilege('authenticated', 'public.anetaret_e_lokalit', 'insert') as shton_anetar,
  has_table_privilege('authenticated', 'public.terminet', 'truncate') as zbraz_tabela,
  has_column_privilege('authenticated', 'public.anetaret_e_lokalit', 'aktiv', 'update') as ndryshon_aktiv;
