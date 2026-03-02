/**
 * supabase.ts — Supabase client for Storage and Realtime.
 *
 * Uses the service-role key (bypasses RLS) since this runs in the
 * backend admin context. NEVER expose this client to the browser.
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_PROJECT_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  throw new Error(
    '[supabase] Missing SUPABASE_PROJECT_URL or SUPABASE_SERVICE_ROLE_KEY in .env',
  );
}

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

/** Bucket for uploaded curriculum PDFs. Must be created once via Supabase dashboard. */
export const PDF_BUCKET = 'curriculum-pdfs';

/**
 * Upload a buffer to Supabase Storage.
 * Returns the storage path (relative to bucket root).
 *
 * Path convention:
 *   `grade_{grade}/{subject}/{contentType}/{filename}`
 */
export async function uploadPdf(
  buffer: Buffer,
  opts: { grade: number; subject: string; contentType: string; filename: string },
): Promise<string> {
  const storagePath = `grade_${opts.grade}/${opts.subject}/${opts.contentType}/${opts.filename}`;

  const { error } = await supabase.storage
    .from(PDF_BUCKET)
    .upload(storagePath, buffer, {
      contentType: 'application/pdf',
      upsert: true, // overwrite if same filename re-uploaded
    });

  if (error) {
    throw new Error(`[supabase] Upload failed: ${error.message}`);
  }

  return storagePath;
}

/**
 * Download a file from Supabase Storage.
 * Returns the raw Blob (can be converted to Buffer).
 */
export async function downloadPdf(storagePath: string): Promise<Blob> {
  const { data, error } = await supabase.storage
    .from(PDF_BUCKET)
    .download(storagePath);

  if (error || !data) {
    throw new Error(`[supabase] Download failed: ${error?.message ?? 'No data'}`);
  }

  return data;
}

/**
 * Get a signed URL for temporary public access (e.g. admin preview).
 * Expires in `expiresIn` seconds (default: 1 hour).
 */
export async function getSignedUrl(
  storagePath: string,
  expiresIn = 3600,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(PDF_BUCKET)
    .createSignedUrl(storagePath, expiresIn);

  if (error || !data?.signedUrl) {
    throw new Error(`[supabase] Signed URL failed: ${error?.message ?? 'No URL'}`);
  }

  return data.signedUrl;
}
