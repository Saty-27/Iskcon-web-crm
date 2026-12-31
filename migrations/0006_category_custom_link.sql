-- Let a donation category card point somewhere other than its own
-- /donate/:id page, e.g. a dedicated seva page such as
-- /event/happy-new-year-2027. Null keeps the existing behaviour.
ALTER TABLE donation_categories ADD COLUMN IF NOT EXISTS link text;
