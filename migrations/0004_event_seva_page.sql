-- Seva/donation page for a single event, modelled on the temple's public
-- event donation pages: a set of seva groups, each holding many fixed amounts.

ALTER TABLE events ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS intro_text text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'events_slug_unique'
  ) THEN
    ALTER TABLE events ADD CONSTRAINT events_slug_unique UNIQUE (slug);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS event_seva_categories (
  id serial PRIMARY KEY,
  event_id integer NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL,
  subtitle text,
  description text,
  image_url text,
  image_alt text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_seva_categories_event_id_idx
  ON event_seva_categories (event_id);

ALTER TABLE event_donation_cards
  ADD COLUMN IF NOT EXISTS seva_category_id integer;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'event_donation_cards_seva_category_id_fkey'
  ) THEN
    ALTER TABLE event_donation_cards
      ADD CONSTRAINT event_donation_cards_seva_category_id_fkey
      FOREIGN KEY (seva_category_id)
      REFERENCES event_seva_categories(id) ON DELETE SET NULL;
  END IF;
END $$;
