create schema identity;
create schema gallery;
create role folio_service nologin;
grant usage on schema gallery to folio_service;
create table gallery.objects (
 id integer primary key, accession text unique, title text, maker text, created integer,
 lender integer, price bigint, search text, events integer
);
create index valuation on gallery.objects(price desc,id);
create index lenders on gallery.objects(lender,id);
create table gallery.shows (
 id uuid primary key, title text not null, status text default 'Draft',
 starts date, ends date, notes text default '', reason text default '',
 rooms jsonb not null, version integer default 1
);
grant select on gallery.objects to folio_service;
grant select,insert,update on gallery.shows to folio_service;
