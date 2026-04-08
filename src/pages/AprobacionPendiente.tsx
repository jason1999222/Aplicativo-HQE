import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Clock, ShieldAlert, LogOut, RefreshCw } from 'lucide-react';
import { Logo } from '../components/Logo';

export default function AprobacionPendiente() {
  const { profile, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile?.status === 'Aprobado') {
      navigate('/');
    }
  }, [profile, navigate]);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-zinc-200 p-8 text-center space-y-8">
        <div className="flex justify-center">
          <div className="bg-zinc-50 p-4 rounded-full border border-zinc-100">
            <Logo className="h-10 w-auto" showText={false} />
          </div>
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase tracking-widest border border-orange-200 mb-2">
            <Clock className="w-3.5 h-3.5" /> Esperando Aprobación
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">Hola, {profile?.name}</h1>
          <p className="text-zinc-600 leading-relaxed">
            Tu cuenta ha sido creada exitosamente, pero un <strong>Administrador</strong> debe aprobar tu acceso y asignarte un rol antes de que puedas entrar al panel de gestión.
          </p>
        </div>

        <div className="p-4 bg-zinc-50 border border-zinc-100 rounded-2xl flex items-start gap-4 text-left">
          <ShieldAlert className="w-6 h-6 text-zinc-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-zinc-900 uppercase tracking-tight mb-1">¿Qué hacer ahora?</p>
            <p className="text-xs text-zinc-500">
              Comunícate con el encargado de HSEQ o de Administración para que activen tu perfil. Una vez lo hagan, presiona el botón de actualizar.
            </p>
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            onClick={() => refreshProfile()}
            className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <RefreshCw className="w-4 h-4" /> Actualizar Estado
          </button>
          <button
            onClick={() => logout()}
            className="inline-flex items-center justify-center gap-2 h-11 px-4 py-2 border border-zinc-200 text-zinc-600 hover:bg-zinc-50 rounded-xl text-sm font-bold transition-all"
          >
            <LogOut className="w-4 h-4" /> Salir
          </button>
        </div>
      </div>

      <p className="mt-8 text-xs text-zinc-400 font-medium uppercase tracking-widest">
        HQE SAS — Control de Acceso Seguro
      </p>
    </div>
  );
}
