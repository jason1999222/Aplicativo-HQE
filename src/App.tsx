/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Preoperacional from './pages/hseq/Preoperacional';
import EPP from './pages/hseq/EPP';
import IngresosSalidas from './pages/admin/IngresosSalidas';
import Requisiciones from './pages/admin/Requisiciones';
import Tareas from './pages/admin/Tareas';
import Opciones from './pages/admin/Opciones';
import Colaboradores from './pages/admin/Colaboradores';
import Login from './pages/Login';
import AprobacionPendiente from './pages/AprobacionPendiente';
import { AuthProvider, useAuth } from './contexts/AuthContext';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If user exists but profile hasn't loaded yet from Firestore, keep showing spinner
  // This prevents the flash of the "pending approval" screen on login
  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (profile.status !== 'Aprobado') {
    return <Navigate to="/aprobacion-pendiente" replace />;
  }

  if (adminOnly && profile.role !== 'Administrador') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/aprobacion-pendiente" element={<AprobacionPendiente />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="hseq/preoperacional" element={<Preoperacional />} />
            <Route path="hseq/epp" element={<EPP />} />
            <Route path="admin/ingresos-salidas" element={<IngresosSalidas />} />
            <Route path="admin/requisiciones" element={<Requisiciones />} />
            <Route path="admin/tareas" element={<Tareas />} />
            <Route path="admin/colaboradores" element={<Colaboradores />} />
            <Route path="admin/opciones" element={
              <ProtectedRoute adminOnly>
                <Opciones />
              </ProtectedRoute>
            } />
          </Route>
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
