// Supabase client initialization
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function isPlaceholderValue(value) {
  return /(^your[_-]|your[_-](project|supabase|anon|public|key)|placeholder|replace[_-]?me|<[^>]+>)/i.test(
    value
  );
}

const configIssues = [];

if (!supabaseUrl) {
  configIssues.push('VITE_SUPABASE_URL is missing.');
} else if (isPlaceholderValue(supabaseUrl) || !isValidHttpUrl(supabaseUrl)) {
  configIssues.push(
    'VITE_SUPABASE_URL must be a valid http:// or https:// Supabase project URL.'
  );
}

if (!supabaseAnonKey) {
  configIssues.push('VITE_SUPABASE_ANON_KEY is missing.');
} else if (isPlaceholderValue(supabaseAnonKey)) {
  configIssues.push(
    'VITE_SUPABASE_ANON_KEY is still set to a placeholder value.'
  );
}

let client = null;
if (configIssues.length === 0) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
  } catch {
    configIssues.push(
      'Supabase client could not be initialized with the current environment variables.'
    );
  }
}

export const supabase = client;
export const isSupabaseConfigured = Boolean(client);
export const supabaseConfigIssues = Object.freeze(configIssues);
