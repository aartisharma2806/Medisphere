import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Checks whether valid Supabase credentials have been configured.
 * Returns false if keys are absent, empty, or placeholder templates.
 */
export const isSupabaseConfigured = Boolean(
  rawUrl &&
  rawKey &&
  rawUrl.trim() !== '' &&
  rawKey.trim() !== '' &&
  !rawUrl.includes('placeholder') &&
  !rawUrl.includes('your-project-id') &&
  !rawKey.includes('placeholder') &&
  !rawKey.includes('your-supabase-anon-key')
);

if (!isSupabaseConfigured) {
  console.warn(
    '[MediSphere] Supabase environment variables are missing or set to placeholders. ' +
    'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env to enable live authentication.'
  );
}

// Safely normalize the project URL to prevent initialization errors
let safeUrl = (rawUrl || '').trim();
if (!safeUrl.startsWith('http://') && !safeUrl.startsWith('https://')) {
  safeUrl = 'https://placeholder-project.supabase.co';
}
const safeKey = (rawKey && rawKey.trim() !== '') ? rawKey.trim() : 'placeholder-anon-key-medisphere';

let client;
try {
  client = createClient(safeUrl, safeKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
} catch (err) {
  console.warn('[MediSphere] Supabase client initialization error caught:', err.message);
  // Resilient fallback client to prevent blank screen crashes
  client = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => { } } } }),
      signInWithPassword: async () => {
        throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.');
      },
      signUp: async () => {
        throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.');
      },
      signInWithOAuth: async () => {
        throw new Error('Google OAuth is not configured. Please configure Supabase and Google OAuth.');
      },
      signOut: async () => ({ error: null }),
      resetPasswordForEmail: async () => {
        throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.');
      },
      updateUser: async () => {
        throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.');
      },
    },
  };
}

export const supabase = client;

