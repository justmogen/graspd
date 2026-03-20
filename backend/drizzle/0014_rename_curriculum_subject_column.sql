-- Remove legacy naming in taxonomy subject catalog.
-- Keep same enum type and values; only rename column for clarity.

ALTER TABLE curriculum_subjects RENAME COLUMN legacy_subject TO subject;
