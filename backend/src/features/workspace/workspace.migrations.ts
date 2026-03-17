/**
 * Script to create workspace tables
 * Run: cd /home/musa/Desktop/graspd/backend && set -a && source .env && set +a && node --input-type=module -e "$(cat src/features/workspace/workspace.migrations.ts)"
 */

import pg from 'pg';

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
});

await client.connect();

try {
  // Create student_workspaces table
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.student_workspaces (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      student_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
      CONSTRAINT fk_workspaces_student_id FOREIGN KEY (student_id) 
        REFERENCES public.student_profiles(user_id) ON DELETE CASCADE
    );
  `);

  // Create indexes
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_workspaces_student_id 
    ON public.student_workspaces(student_id);
  `);

  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_workspaces_created_at 
    ON public.student_workspaces(created_at DESC);
  `);

  // Create workspace_sources table (for linking sources to workspaces)
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.workspace_sources (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      workspace_id UUID NOT NULL,
      source_name TEXT NOT NULL,
      source_type TEXT NOT NULL,
      source_url TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
      CONSTRAINT fk_sources_workspace_id FOREIGN KEY (workspace_id) 
        REFERENCES public.student_workspaces(id) ON DELETE CASCADE
    );
  `);

  // Create indexes for workspace_sources
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_workspace_sources_workspace_id 
    ON public.workspace_sources(workspace_id);
  `);

  // Enable RLS on workspace tables
  await client.query(`
    ALTER TABLE IF EXISTS public.student_workspaces ENABLE ROW LEVEL SECURITY;
  `);

  await client.query(`
    ALTER TABLE IF EXISTS public.workspace_sources ENABLE ROW LEVEL SECURITY;
  `);

  // Create RLS policies for student_workspaces
  await client.query(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' 
        AND tablename='student_workspaces' AND policyname='students_own_workspaces') 
      THEN
        CREATE POLICY students_own_workspaces ON public.student_workspaces 
        FOR ALL USING (student_id = auth.uid()::text);
      END IF;
    END $$;
  `);

  // Create RLS policies for workspace_sources
  await client.query(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' 
        AND tablename='workspace_sources' AND policyname='students_own_sources') 
      THEN
        CREATE POLICY students_own_sources ON public.workspace_sources 
        FOR ALL USING (
          workspace_id IN (
            SELECT id FROM public.student_workspaces 
            WHERE student_id = auth.uid()::text
          )
        );
      END IF;
    END $$;
  `);

  console.log('✓ Workspace tables created successfully');
  await client.end();
} catch (err) {
  console.error('✗ Error creating workspace tables:', err);
  await client.end();
  process.exit(1);
}
