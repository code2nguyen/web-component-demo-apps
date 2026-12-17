-- Up Migration
create extension if not exists unaccent;
create extension if not exists pg_trgm;
create table requests(id serial primary key,owner text not null,title text not null, search text not null,course text,minutes int,preferred text,detail text,stage text,notes text default '',revision int default 0,created timestamptz default now(), unique(owner,id));
create index on requests using gin(search gin_trgm_ops);
create index on requests(search,id);
create index on requests(owner);
create table history(id serial primary key,request int references requests,actor text,action text,at timestamptz default now());
create index on history(request);
create table inbox(id serial primary key,recipient text,request int references requests,message text,seen boolean default false,at timestamptz default now());
create index on inbox(recipient,id);
create table bookings(request int primary key references requests,room text,starts timestamptz,ends timestamptz);
create extension if not exists btree_gist;
alter table bookings add constraint room_free exclude using gist(room with =,tstzrange(starts,ends,'[)') with &&);
create table preferences(owner text primary key,live boolean default true,ordering text default 'recent');
create table pins(owner text, request int references requests,primary key(owner,request));
create table program(id int primary key,goal int,bands jsonb);
insert into program values(1,85,'[]');
create table submitted(owner text,key uuid,request int,primary key(owner,key));
