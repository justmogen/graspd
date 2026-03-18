-- Drop CBC-specific columns that are not used in the application
ALTER TABLE "lesson_plans"
  DROP COLUMN IF EXISTS "strand",
  DROP COLUMN IF EXISTS "sub_strand",
  DROP COLUMN IF EXISTS "specific_learning_outcomes",
  DROP COLUMN IF EXISTS "key_competencies",
  DROP COLUMN IF EXISTS "values",
  DROP COLUMN IF EXISTS "pcis",
  DROP COLUMN IF EXISTS "learning_experiences",
  DROP COLUMN IF EXISTS "assessment_rubric",
  DROP COLUMN IF EXISTS "term",
  DROP COLUMN IF EXISTS "week",
  DROP COLUMN IF EXISTS "lesson_number";
