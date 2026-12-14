import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { UserSession } from '../types';
import { supabase, setAuthPersistence } from '../lib/supabase';

interface AuthContextType {
  session: UserSession;
  isAuthenticated: boolean;
  isLoading: boolean;
  signInWithEmail: (
    email: string,
    password: string,
    remember?: boolean
  ) => Promise<{ success: boolean; role?: UserSession['role']; error?: string }>;
  signOut: () => Promise<void>;
  loginAsSuperadmin: () => void;
  loginAsClient: (tenantId: string, clientName: string) => void;
  startImpersonation: (tenantId: string, clientName: string) => void;
  stopImpersonation: () => void;
}

const LOCAL_STORAGE_SESSION_KEY = 'nextool_auth_session';
const SUPERADMIN_EMAILS = ['musaabdul3101@gmail.com', 'mynextbymusa@gmail.com'];

const GUEST_SESSION: UserSession = {
  userId: '',
  name: 'Invitado',
  email: '',
  role: 'CLIENT_USER',
  tenantId: null,
  isImpersonating: false,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function resolveUserSession(user: { id: string; email?: string; app_metadata?: any }): Promise<UserSession> {
  const cleanEmail = (user.email || '').trim().toLowerCase();

  let member: any = null;
  try {
    const { data: byId } = await supabase
      .from('tenant_users')
      .select('id, tenant_id, email, display_name, role')
      .eq('user_id', user.id)
      .limit(1);
    if (byId && byId.length > 0) {
      member = byId[0];
    } else if (cleanEmail) {
      const { data: byEmail } = await supabase
        .from('tenant_users')
        .select('id, tenant_id, email, display_name, role')
        .eq('email', cleanEmail)
        .limit(1);
      if (byEmail && byEmail.length > 0) {
        member = byEmail[0];
      }
    }
  } catch {
    // Fallback to app_metadata / superadmin allowlist only if user is genuinely authenticated via JWT
  }

  const normalizedRole = String(member?.role || user.app_metadata?.role || '').toUpperCase();
  const isSuperAdmin = normalizedRole === 'SUPERADMIN' || SUPERADMIN_EMAILS.includes(cleanEmail);

  if (isSuperAdmin) {
    return {
      userId: user.id,
      name: member?.display_name || 'Musa (SuperAdmin)',
      email: cleanEmail,
      role: 'SUPERADMIN',
      tenantId: null,
      isImpersonating: false,
    };
  }

  return {
    userId: user.id,
    name: member?.display_name || 'Gestor de Negocio',
    email: cleanEmail,
    role: 'CLIENT_USER',
    tenantId: member?.tenant_id || null,
    isImpersonating: false,
  };
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<UserSession>(GUEST_SESSION);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isAuthenticated = Boolean(session.userId && session.email);

  const syncFromSupabase = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data?.session?.user) {
        setSession(GUEST_SESSION);
        localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
        sessionStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
        return;
      }
      const resolved = await resolveUserSession(data.session.user);
      setSession(resolved);
    } catch {
      setSession(GUEST_SESSION);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    syncFromSupabase();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, sbSession) => {
      if (!sbSession?.user) {
        setSession(GUEST_SESSION);
        localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
        sessionStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
        setIsLoading(false);
        return;
      }
      const resolved = await resolveUserSession(sbSession.user);
      setSession(resolved);
      setIsLoading(false);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [syncFromSupabase]);

  const signInWithEmail = async (
    email: string,
    password: string,
    remember = true
  ): Promise<{ success: boolean; role?: UserSession['role']; error?: string }> => {
    setIsLoading(true);
    const cleanEmail = email.trim().toLowerCase();

    try {
      setAuthPersistence(remember);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data?.session || !data?.user) {
        return {
          success: false,
          error: error?.message || 'Credenciales incorrectas. Verifica tu email y contraseña.',
        };
      }

      const newSession = await resolveUserSession(data.user);
      setSession(newSession);
      return { success: true, role: newSession.role };
    } catch (err: any) {
      console.error('Error en autenticación Supabase:', err);
      return { success: false, error: err?.message || 'Error al autenticar' };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignorar fallo de red en logout
    }
    setSession(GUEST_SESSION);
    localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
    sessionStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
    localStorage.removeItem('nextool_saved_email');
    localStorage.removeItem('musa_mnx_auth_state');
    localStorage.setItem('nextool_remember_me', 'false');
  };

  // Helpers legacy deshabilitados para impedir bypass sin JWT
  const loginAsSuperadmin = () => {
    console.warn('loginAsSuperadmin deshabilitado: usa Supabase Auth real.');
  };

  const loginAsClient = (_tenantId: string, _clientName: string) => {
    console.warn('loginAsClient deshabilitado: usa Supabase Auth real.');
  };

  const startImpersonation = (tenantId: string, clientName: string) => {
    if (!isAuthenticated || session.role !== 'SUPERADMIN') return;
    setSession({
      ...session,
      name: `Musa (Viendo como ${clientName})`,
      tenantId,
      isImpersonating: true,
    });
  };

  const stopImpersonation = () => {
    if (!isAuthenticated || session.role !== 'SUPERADMIN') return;
    setSession({
      ...session,
      name: 'Musa (SuperAdmin)',
      tenantId: null,
      isImpersonating: false,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        isAuthenticated,
        isLoading,
        signInWithEmail,
        signOut,
        loginAsSuperadmin,
        loginAsClient,
        startImpersonation,
        stopImpersonation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
};
