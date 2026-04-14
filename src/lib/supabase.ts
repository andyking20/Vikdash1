import { createClient } from '@supabase/supabase-js';

// Initialize the Supabase client
// These variables must be set in your Vercel Dashboard or .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
