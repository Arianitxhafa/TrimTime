-- Funksionet në server (dergo-konfirmimin, dergo-njoftimin) lexojnë terminet, porositë, profilet
-- dhe email-et me çelësin e serverit (roli service_role). Roli s'kishte leje në tabelat e
-- skemës public, ndaj leximi dështonte me "permission denied" (42501) dhe s'dërgohej asnjë email
-- ose njoftim për terminet dhe porositë.
--
-- service_role përdoret vetëm në server (çelësi s'është kurrë në aplikacion) dhe e anashkalon RLS.
-- Lejet vlejnë edhe për tabelat që shtohen më vonë.

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
