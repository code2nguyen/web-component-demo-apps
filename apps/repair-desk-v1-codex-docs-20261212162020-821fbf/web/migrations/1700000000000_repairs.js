export function up(pgm) {
  pgm.sql(`
 CREATE TABLE models (code text primary key, label text not null);
 CREATE TABLE repairs (
 id integer primary key, customer text not null, search text not null,
 model text not null references models(code), due text not null,
 estimate numeric(9,2) not null check(estimate >= 0),
 notes text not null default '', flagged boolean not null default false,
 status text not null check(status in ('Open','Ready','Approved'))
 );
 CREATE INDEX queue_order ON repairs(status,due,id);
 `)
}
