import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TenantProvider } from './context/TenantContext';
import { AppLayout } from './components/layout/AppLayout';

// Admin Views
import { MusaAdminPortal } from '@clientes/musa-mnx/MusaAdminPortal';

// Client Views
import { ClientDashboard } from './views/client/ClientDashboard';
import { EcuaplacPortal } from './views/client/EcuaplacPortal';
import { GalleryManager } from './views/client/GalleryManager';
import { MenusManager } from './views/client/MenusManager';
import { LeadsManager } from './views/client/LeadsManager';
import { AccountSettings } from './views/client/AccountSettings';
import { LoginView } from './views/auth/LoginView';

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#07090E] flex items-center justify-center text-white/60 text-sm">
        Verificando sesión...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <TenantProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<AppLayout />}>
              {/* Default Redirect to Ecuaplac */}
              <Route index element={<Navigate to="/ecuaplac" replace />} />

              {/* Universal Space Login */}
              <Route path="login" element={<LoginView />} />

              {/* Direct Client Access URLs */}
              <Route path="ecuaplac" element={<EcuaplacPortal />} />

              {/* MYNEXT MUSA PERSONAL ADMIN Routes */}
              <Route path="admin" element={<MusaAdminPortal />} />
              <Route path="musa-mnx" element={<MusaAdminPortal />} />
              <Route path="admin/clientes" element={<Navigate to="/admin" replace />} />
              <Route path="admin/modulos" element={<Navigate to="/admin" replace />} />
              <Route path="admin/auditoria" element={<Navigate to="/admin" replace />} />
              <Route path="admin/ajustes" element={<Navigate to="/admin" replace />} />

              {/* CLIENT PANEL Dynamic Routes (Protected) */}
              <Route path="app/:clientSlug" element={<ProtectedRoute><ClientDashboard /></ProtectedRoute>} />
              <Route path="app/ecuaplac/galerias" element={<ProtectedRoute><EcuaplacPortal /></ProtectedRoute>} />
              <Route path="app/:clientSlug/galerias" element={<ProtectedRoute><GalleryManager /></ProtectedRoute>} />
              <Route path="app/:clientSlug/menus" element={<ProtectedRoute><MenusManager /></ProtectedRoute>} />
              <Route path="app/:clientSlug/leads" element={<ProtectedRoute><LeadsManager /></ProtectedRoute>} />
              <Route path="app/:clientSlug/ajustes" element={<ProtectedRoute><AccountSettings /></ProtectedRoute>} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TenantProvider>
    </AuthProvider>
  );
};

export default App;
