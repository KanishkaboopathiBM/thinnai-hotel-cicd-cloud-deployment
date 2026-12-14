CREATE TABLE IF NOT EXISTS enquiries (
  reference   TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT NOT NULL,
  room        TEXT NOT NULL,
  check_in    DATE NOT NULL,
  check_out   DATE NOT NULL CHECK (check_out > check_in),
  guests      INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 4),
  message     TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
