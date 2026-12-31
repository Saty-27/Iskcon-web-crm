-- Record what a donation was actually for, so the admin donations list can
-- show "Happy New Year 2027 - Anna Daan - 25 Meals" rather than just the event.
ALTER TABLE donations ADD COLUMN IF NOT EXISTS purpose text;

-- Offline payment options shown on an event's seva page.
ALTER TABLE event_bank_details ADD COLUMN IF NOT EXISTS upi_id text;
ALTER TABLE event_bank_details ADD COLUMN IF NOT EXISTS upi_qr_code_url text;
ALTER TABLE event_bank_details ADD COLUMN IF NOT EXISTS paytm_link text;

-- Editable notes and the scripture panel on an event's seva page.
ALTER TABLE events ADD COLUMN IF NOT EXISTS quote_image_url text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS quote_image_alt text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS tax_note text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS receipt_note text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS support_note text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS offline_note text;

CREATE TABLE IF NOT EXISTS event_quotes (
  id serial PRIMARY KEY,
  event_id integer NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  reference text NOT NULL,
  text text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_quotes_event_id_idx ON event_quotes (event_id);
