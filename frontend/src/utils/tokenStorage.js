/**
 * Token Storage Helpers
 * Supabase client natively manages tokens in localStorage/IndexedDB.
 * This utility provides helper functions to access the access token for Spring Boot API requests.
 */

export const getStoredAuthToken = () => {
  try {
    // In Supabase v2, the auth token is stored under sb-<project-ref>-auth-token
    const keys = Object.keys(localStorage);
    const supabaseKey = keys.find((key) => key.startsWith('sb-') && key.endsWith('-auth-token'));
    if (supabaseKey) {
      const data = JSON.parse(localStorage.getItem(supabaseKey));
      return data?.access_token || null;
    }
  } catch (error) {
    console.error('Failed to retrieve auth token from storage:', error);
  }
  return null;
};
