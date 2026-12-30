create table notes (
  id integer primary key,
  body varchar(100) not null
);
create table receipts (
  note_id integer primary key references notes(id)
);
