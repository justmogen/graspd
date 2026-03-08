import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;

// The anon key is the PUBLIC client key — safe to ship in browser JS.
// It authorises requests to Supabase's own auth API (OTP, OAuth, token
// refresh). It does NOT grant access to your Express backend; the backend
// verifies the resulting JWT via JWKS and never sees this key.
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
