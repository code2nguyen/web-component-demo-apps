-- Up Migration
create index on bookings(starts);
create index on requests(created desc, id desc);
update program set bands='[{"upTo":60,"value":"Developing"},{"upTo":85,"value":"On track"},{"upTo":null,"value":"Excellent"}]' where bands='[]';
