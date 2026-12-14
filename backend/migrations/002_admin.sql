ALTER TABLE enquiries
  ADD COLUMN status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','Pending','Confirmed','Rejected')),
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN email_status TEXT NOT NULL DEFAULT 'disabled',
  ADD COLUMN dedupe_key TEXT;
CREATE UNIQUE INDEX enquiries_active_unique ON enquiries (dedupe_key) WHERE status <> 'Rejected';
