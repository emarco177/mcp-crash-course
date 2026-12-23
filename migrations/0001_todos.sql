CREATE TABLE todos (
  id       INTEGER PRIMARY KEY,
  owner    TEXT NOT NULL,
  title    TEXT NOT NULL,
  done     INTEGER NOT NULL DEFAULT 0,
  added_by TEXT NOT NULL
);

CREATE INDEX todos_by_owner ON todos (owner);
