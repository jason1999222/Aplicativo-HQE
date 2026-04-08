import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { createInitialProfile } from '../contexts/AuthContext';
import { Mail, Lock, User, ArrowRight, Loader2, AlertCircle, Eye, EyeOff, ShieldCheck, BarChart3, FileText } from 'lucide-react';
import { Logo } from '../components/Logo';

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    setError(null);
  }, [isRegister]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      if (isRegister) {
        if (password !== confirmPassword) throw new Error('Las contraseñas no coinciden.');
        if (password.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        await createInitialProfile(userCredential.user, name);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      setTimeout(() => navigate('/'), 100);
    } catch (err: any) {
      let message = 'Ocurrió un error inesperado.';
      if (err.message === 'Las contraseñas no coinciden.' || err.message === 'La contraseña debe tener al menos 6 caracteres.') {
        message = err.message;
      } else if (err.code === 'auth/email-already-in-use') {
        message = 'El correo ya está registrado.';
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = 'Usuario o contraseña incorrectos.';
      } else if (err.code === 'auth/weak-password') {
        message = 'La contraseña debe tener al menos 6 caracteres.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'El formato del correo es inválido.';
      } else if (err.code === 'auth/configuration-not-found') {
        message = 'Autenticación no habilitada. Activa "Correo/Contraseña" en Firebase Console.';
      }
      setError(message);
      setLoading(false);
    }
  };

  const features = [
    { icon: ShieldCheck, text: 'Control de EPP y seguridad HSEQ' },
    { icon: BarChart3, text: 'Gestión y seguimiento de tareas' },
    { icon: FileText, text: 'Reportes y actas digitales' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background decorative circles */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-600/15 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
        <div className="absolute top-1/2 left-1/2 w-48 h-48 bg-violet-500/10 rounded-full blur-2xl -translate-x-1/2 -translate-y-1/2" />

        {/* Logo y nombre */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/20">
            <Logo className="h-10 w-auto" showText={false} />
          </div>
          <div>
            <div className="text-white font-extrabold text-2xl tracking-tight">HQE SAS</div>
            <div className="text-indigo-300 text-sm font-medium">Sistema de Gestión Integral</div>
          </div>
        </div>

        {/* Descripción central */}
        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-extrabold text-white leading-tight">
              Plataforma HSEQ<br />
              <span className="text-indigo-300">para equipos eficientes</span>
            </h2>
            <p className="mt-4 text-indigo-200/80 leading-relaxed text-base">
              Centraliza la gestión de seguridad, salud en el trabajo y medio ambiente.
              Controla EPPs, genera actas digitales con firmas y mantén el cumplimiento
              normativo desde un solo lugar.
            </p>
          </div>

          <div className="space-y-4">
            {features.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-indigo-200" />
                </div>
                <span className="text-indigo-100 text-sm font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer credits */}
        <div className="relative z-10">
          <p className="text-indigo-400/60 text-xs font-medium tracking-wide">
            © 2026 HQE SAS — Diseñado por Jason Muñoz
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center bg-slate-50 p-6 sm:p-12">
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <Logo className="h-10 w-auto" showText={false} />
          <span className="text-2xl font-extrabold text-slate-900">HQE SAS</span>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">
              {isRegister ? 'Crear una cuenta' : 'Bienvenido de nuevo'}
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              {isRegister
                ? 'Completa los datos para solicitar acceso al sistema.'
                : 'Ingresa tus credenciales para acceder al panel de gestión.'}
            </p>
          </div>

          {/* Error box - always in DOM for stability */}
          <div className={`mb-6 p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3 transition-opacity duration-200 ${error ? 'opacity-100' : 'opacity-0 h-0 p-0 mb-0 border-0 overflow-hidden'}`}>
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div className="text-sm font-medium text-red-700">{error || ''}</div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nombre - hidden via CSS not conditional render */}
            <div className={isRegister ? 'block space-y-1' : 'hidden'}>
              <label className="text-sm font-semibold text-slate-700">Nombre Completo</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  required={isRegister}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                  placeholder="Ej. Juan Pérez"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Correo Electrónico</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                  placeholder="tu@correo.com"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 p-1">
                  <div className={showPassword ? 'block' : 'hidden'}><Eye className="w-5 h-5" /></div>
                  <div className={!showPassword ? 'block' : 'hidden'}><EyeOff className="w-5 h-5" /></div>
                </button>
              </div>
            </div>

            <div className={isRegister ? 'block space-y-1' : 'hidden'}>
              <label className="text-sm font-semibold text-slate-700">Confirmar Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required={isRegister}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 p-1">
                  <div className={showConfirmPassword ? 'block' : 'hidden'}><Eye className="w-5 h-5" /></div>
                  <div className={!showConfirmPassword ? 'block' : 'hidden'}><EyeOff className="w-5 h-5" /></div>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none mt-2"
            >
              <div className={`flex items-center gap-2 ${loading ? 'block' : 'hidden'}`}>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Cargando...</span>
              </div>
              <div className={`flex items-center gap-2 ${!loading ? 'block' : 'hidden'}`}>
                <span>{isRegister ? 'Crear Cuenta' : 'Ingresar al Sistema'}</span>
                <ArrowRight className="w-5 h-5" />
              </div>
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">
              {isRegister ? '¿Ya tienes una cuenta?' : '¿Aún no tienes acceso?'}
            </p>
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="mt-1 text-indigo-600 hover:text-indigo-700 font-semibold text-sm transition-colors"
            >
              {isRegister ? 'Inicia sesión aquí' : 'Solicita una cuenta'}
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 lg:hidden text-center">
            <p className="text-xs text-slate-400">© 2026 HQE SAS — Diseñado por Jason Muñoz</p>
          </div>
        </div>
      </div>
    </div>
  );
}
