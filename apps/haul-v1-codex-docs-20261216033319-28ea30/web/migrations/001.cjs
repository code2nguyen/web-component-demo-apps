exports.up = (db) =>
  db.raw(`
create table loads(id int primary key, consignee text, state text, weight int, destination text, note text, pickup date, flagged boolean default false, version int default 1);
create index on loads(weight,id);
create index on loads(state,weight,id);
create index on loads(state,id);
create table settings(key text primary key, value jsonb);
create table history(id serial primary key,actor text,changed timestamptz default now(),before jsonb,after jsonb);
create table messages(id uuid primary key,actor text,created timestamptz default now(),body text,likes text[] default '{}');
create table roles(uid text primary key,role text);
`)
exports.down = (db) =>
  db.raw('drop table roles,messages,history,settings,loads')
