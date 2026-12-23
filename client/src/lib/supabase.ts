import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function getAuthErrorMessage(error: any, fallback: string): string {
  if (
    error?.code === 'over_email_send_rate_limit'
    || error?.status === 429
    || error?.message?.includes('over_email_send_rate_limit')
  ) {
    return 'Email rate limit reached. Please wait a few minutes before trying again.';
  }

  return error?.message || fallback;
}
