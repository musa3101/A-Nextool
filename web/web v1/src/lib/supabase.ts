import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
export const SUPABASE_NEXTOOL_URL =
  env.VITE_SUPABASE_NEXTOOL_URL || 'https://lnsokxbevvjmuokmslik.supabase.co';
export const SUPABASE_NEXTOOL_ANON_KEY =
  env.VITE_SUPABASE_NEXTOOL_ANON_KEY || 'sb_publishable_OFBxr9MIqhkiG8uEVK67iw_QeFaRiG3';

const REMEMBER_KEY = 'nextool_remember_me';

export function setAuthPersistence(remember: boolean) {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

const dynamicStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key) ?? sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      const remember = localStorage.getItem(REMEMBER_KEY) !== 'false';
      if (remember) {
        localStorage.setItem(key, value);
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

export const supabase = createClient(SUPABASE_NEXTOOL_URL, SUPABASE_NEXTOOL_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: dynamicStorage,
  },
  global: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      globalThis.fetch(input, { ...init, cache: init?.cache ?? 'no-store' }),
  },
});
