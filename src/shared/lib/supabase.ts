import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * Client Supabase per la persistenza dei dati (SaaS Layer).
 * Se le chiavi non sono fornite, il client rimarrà inattivo 
 * e l'app userà il fallback locale (localStorage).
 */
export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Helper per verificare se il backend è attivo.
 */
export function isBackendActive(): boolean {
  return !!supabase;
}
