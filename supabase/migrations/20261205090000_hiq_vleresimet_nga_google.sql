-- Studio Burimi · hiqen vlerësimet nga Google
--
-- Aplikacioni shfaq vetëm vlerësimet që klientët lënë pas terminit. Tabela e krijuar në
-- 20261204090000 (dy vlerësimet e Google Maps) fshihet bashkë me politikat e saj.

drop table if exists public.vleresimet_nga_google;

-- Kontrolli: duhet të dalë "false".
select exists (
  select 1 from information_schema.tables
  where table_schema = 'public' and table_name = 'vleresimet_nga_google'
) as tabela_ekziston;
