import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { SpaceLogin } from '@/components/ui/space-login';
import { supabase } from '@/lib/supabase';

export const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const clientParam = searchParams.get('client')?.toLowerCase() || 'nextool';
  const actionParam = searchParams.get('action')?.toLowerCase() || '';
  const { isAuthenticated, session, signInWithEmail } = useAuth();
  const [error, setError] = useState<string | null>(null);

  // Flujo PASSWORD_RECOVERY (?action=reset)
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(actionParam === 'reset');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryStatus, setRecoveryStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Si ya está autenticado y NO estamos en recuperación de contraseña, redirigir por rol verificado
  useEffect(() => {
    if (isAuthenticated && !isRecoveryMode) {
      if (session.role === 'SUPERADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/ecuaplac', { replace: true });
      }
    }
  }, [isAuthenticated, isRecoveryMode, session, navigate]);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryStatus(null);
    if (newPassword.length < 8) {
      setRecoveryStatus({ type: 'err', msg: 'La nueva contraseña debe tener al menos 8 caracteres.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setRecoveryStatus({ type: 'err', msg: 'Las contraseñas no coinciden.' });
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
      if (updErr) {
        setRecoveryStatus({ type: 'err', msg: updErr.message || 'No se pudo actualizar la contraseña.' });
      } else {
        setRecoveryStatus({ type: 'ok', msg: 'Contraseña actualizada correctamente. Redirigiendo...' });
        setTimeout(() => {
          setIsRecoveryMode(false);
          navigate('/login', { replace: true });
        }, 1200);
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  if (isRecoveryMode) {
    return (
      <div className="min-h-screen bg-[#07090E] text-white flex items-center justify-center p-6">
        <form
          onSubmit={handlePasswordUpdate}
          className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-8 space-y-5"
        >
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold">NexTool Security</p>
            <h1 className="text-2xl font-bold mt-1">Nueva contraseña</h1>
            <p className="text-sm text-white/60 mt-1">Define tu nueva contraseña de acceso.</p>
          </div>

          <div className="space-y-3">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nueva contraseña (mín. 8 caracteres)"
              required
              minLength={8}
              className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirmar nueva contraseña"
              required
              minLength={8}
              className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          {recoveryStatus && (
            <div
              className={`text-sm px-4 py-3 rounded-xl border ${
                recoveryStatus.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {recoveryStatus.msg}
            </div>
          )}

          <button
            type="submit"
            disabled={isUpdatingPassword}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-semibold text-sm transition disabled:opacity-50"
          >
            {isUpdatingPassword ? 'Guardando...' : 'Guardar nueva contraseña'}
          </button>
        </form>
      </div>
    );
  }

  const getClientInfo = () => {
    if (clientParam.includes('ecua')) {
      return {
        badge: 'ECUAPLAC REFORMAS',
        button: 'Acceder a Ecuaplac',
        defaultEmail: 'ecuaplacbyjyg@gmail.com',
      };
    }
    if (clientParam.includes('buon') || clientParam.includes('appetito')) {
      return {
        badge: 'BUON APPETITO',
        button: 'Acceder a Buon Appetito',
        defaultEmail: 'admin@buonappetito.es',
      };
    }
    return {
      badge: 'MYNEXT SUPERADMIN',
      button: 'Acceder a NexTool',
      defaultEmail: 'mynextbymusa@gmail.com',
    };
  };

  const clientInfo = getClientInfo();

  const handleLoginSubmit = async (data: { email: string; password: string; rememberMe: boolean }) => {
    setError(null);
    const res = await signInWithEmail(data.email, data.password, data.rememberMe);
    if (!res.success) {
      setError(res.error || 'Credenciales no válidas. Introduce tu email y contraseña.');
      throw new Error(res.error || 'Login failed');
    }

    if (res.role === 'SUPERADMIN') {
      navigate('/admin', { replace: true });
    } else {
      navigate('/ecuaplac', { replace: true });
    }
  };

  return (
    <SpaceLogin
      title="Sign In"
      brandBadge={clientInfo.badge}
      buttonLabel={clientInfo.button}
      defaultEmail={clientInfo.defaultEmail}
      errorMessage={error}
      onSubmit={handleLoginSubmit}
    />
  );
};

export default LoginView;
