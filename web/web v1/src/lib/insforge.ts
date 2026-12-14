import { supabase } from './supabase';

/**
 * Adaptador de compatibilidad: redirige todas las llamadas de la antigua
 * interfaz de InsForge hacia Supabase de Mynext (A-Nextool).
 */
export const insforge = {
  database: {
    from: (table: string) => supabase.from(table),
    rpc: (fn: string, args?: Record<string, any>) => supabase.rpc(fn, args),
  },
  auth: supabase.auth,
  storage: supabase.storage,
};
