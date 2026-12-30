import {createClient, type SupabaseClient} from '@supabase/supabase-js';

let runtimeUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
let runtimeAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export let isSupabaseConfigured = Boolean(runtimeUrl && runtimeAnonKey);

let client: SupabaseClient | null = null;
let initPromise: Promise<SupabaseClient | null> | null = null;

function createOrGetClient(): SupabaseClient | null {
  if (!runtimeUrl || !runtimeAnonKey) return null;
  if (!client) {
    client = createClient(runtimeUrl, runtimeAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export function getSupabaseClient(): SupabaseClient | null {
  return createOrGetClient();
}

export async function initSupabaseFromRuntime(): Promise<SupabaseClient | null> {
  if (initPromise) return initPromise;

  initPromise = fetch('/api/supabase-config')
    .then((r) => (r.ok ? r.json() : null))
    .then((data: {configured?: boolean; url?: string; anonKey?: string} | null) => {
      if (data?.configured && data.url && data.anonKey) {
        const nextUrl = data.url.trim();
        const nextKey = data.anonKey.trim();
        if (nextUrl !== runtimeUrl || nextKey !== runtimeAnonKey) {
          runtimeUrl = nextUrl;
          runtimeAnonKey = nextKey;
          client = null;
        }
        isSupabaseConfigured = true;
        return createOrGetClient();
      }
      if (runtimeUrl && runtimeAnonKey) {
        isSupabaseConfigured = true;
        return createOrGetClient();
      }
      isSupabaseConfigured = false;
      return null;
    })
    .catch(() => {
      if (runtimeUrl && runtimeAnonKey) {
        isSupabaseConfigured = true;
        return createOrGetClient();
      }
      isSupabaseConfigured = false;
      return null;
    });

  return initPromise;
}

export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  const sb = await initSupabaseFromRuntime();
  if (!sb) {
    return {
      connected: false,
      message: 'Missing SUPABASE_URL and SUPABASE_ANON_KEY in environment/Secrets.',
    };
  }
  const {error} = await sb.from('profiles').select('id', {head: true, count: 'exact'}).limit(1);
  if (error) {
    return {
      connected: false,
      message: `Connected to project, but query failed (${error.message}). Run supabase/schema.sql in the SQL Editor.`,
    };
  }
  return {
    connected: true,
    message: 'Supabase connected and profiles table verified.',
  };
}

export interface SupabaseStatusInfo {
  configured: boolean;
  mode: 'supabase' | 'local';
  missingEnv: string[];
}

export function getSupabaseStatus(): SupabaseStatusInfo {
  const missingEnv: string[] = [];
  if (!runtimeUrl) missingEnv.push('SUPABASE_URL');
  if (!runtimeAnonKey) missingEnv.push('SUPABASE_ANON_KEY');
  return {
    configured: Boolean(runtimeUrl && runtimeAnonKey),
    mode: runtimeUrl && runtimeAnonKey ? 'supabase' : 'local',
    missingEnv,
  };
}
