-- Derive the deterministic local fixture from the object's event count.
-- This keeps event order and dates consistent across clients.
create view gallery.provenance as
select o.id, n as sequence, timestamptz '2026-11-01 06:00:00+00' -
 (o.events-n)*interval '1 hour' as occurred,
 (array['Loan renewed','Condition checked','Registered','Transferred'])[1+n%4] as activity
from gallery.objects o cross join lateral generate_series(1,o.events) as n;
grant select on gallery.provenance to folio_service;
