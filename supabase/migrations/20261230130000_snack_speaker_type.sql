-- Speaker type for the person or role behind a quote.
-- Apply this file in the Supabase SQL editor. Do not run it from the app.
-- The proposed value backfill is a separate file and must not be applied until reviewed.

alter table public.snacks
  add column if not exists speaker_type text;

comment on column public.snacks.speaker_type is
  'Who said the quote, for example Participant, Facilitator, Researcher, or Author.';
