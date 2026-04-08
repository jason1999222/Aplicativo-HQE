import React, { useState, useEffect, useRef } from 'react';
import { Users, UserCircle, Edit2, X, Trash2, Signature, Calendar, Briefcase, Hash, Plus, LogOut, CheckCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth, UserProfile, UserRole, UserStatus } from '../../contexts/AuthContext';
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import SignatureCanvas from 'react-signature-canvas';

export default function Opciones() {
  const { profile, refreshProfile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'perfil' | 'usuarios'>('perfil');
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  // Perfil State
  const [editProfile, setEditProfile] = useState({
    name: profile?.name || '',
    position: profile?.position || '',
    age: profile?.age || 0,
    birthDate: profile?.birthDate || '',
  });
  const [profileSaved, setProfileSaved] = useState(false);
  const sigCanvas = useRef<SignatureCanvas>(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [signatureError, setSignatureError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role === 'Administrador' && activeTab === 'usuarios') {
      const unsubscribe = onSnapshot(collection(db, 'user_profiles'), (snapshot) => {
        const users = snapshot.docs.map(doc => doc.data() as UserProfile);
        setAllUsers(users);
      });
      return () => unsubscribe();
    }
  }, [activeTab, profile?.role]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'user_profiles', profile.uid), {
        ...editProfile,
        age: Number(editProfile.age)
      });
      await refreshProfile();
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSignature = async () => {
    if (!profile) return;
    if (sigCanvas.current?.isEmpty()) {
      setSignatureError('Por favor dibuja tu firma antes de guardar.');
      return;
    }
    setLoading(true);
    setSignatureError(null);
    try {
      const canvas = sigCanvas.current!.getCanvas();
      // En lugar de subir un archivo, lo guardamos como texto Base64
      // Esto es 100% gratuito y evita errores de CORS/Storage
      const dataUrl = canvas.toDataURL('image/png', 0.5); // Comprimido al 50% para ahorrar espacio
      
      await updateDoc(doc(db, 'user_profiles', profile.uid), { 
        signatureUrl: dataUrl 
      });

      setShowSignaturePad(false);
      setLoading(false);
      setTimeout(() => refreshProfile(), 100);
    } catch (error) {
      console.error('Error saving signature:', error);
      setSignatureError('Error al guardar la firma localmente.');
      setLoading(false);
    }
  };

  const handleUpdateUserStatus = async (uid: string, status: UserStatus, role?: UserRole) => {
    try {
      const updateData: any = { status };
      if (role) updateData.role = role;
      await updateDoc(doc(db, 'user_profiles', uid), updateData);
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este perfil? El usuario deberá volver a registrarse.')) {
      try {
        await deleteDoc(doc(db, 'user_profiles', uid));
      } catch (error) {
        console.error('Error deleting user:', error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Opciones del Sistema</h1>
        <p className="text-zinc-500 mt-1">Configura tu perfil personal y gestiona los accesos del equipo.</p>
      </div>

      <div className="flex space-x-1 rounded-xl bg-zinc-100 p-1 w-full sm:w-80">
        <button
          onClick={() => setActiveTab('perfil')}
          className={cn(
            "w-full rounded-lg py-2 text-sm font-medium leading-5 transition-all flex items-center justify-center gap-2",
            activeTab === 'perfil' ? "bg-white text-indigo-700 shadow" : "text-zinc-600 hover:text-zinc-900"
          )}
        >
          <UserCircle className="w-4 h-4" /> Mi Perfil
        </button>
        {profile?.role === 'Administrador' && (
          <button
            onClick={() => setActiveTab('usuarios')}
            className={cn(
              "w-full rounded-lg py-2 text-sm font-medium leading-5 transition-all flex items-center justify-center gap-2",
              activeTab === 'usuarios' ? "bg-white text-indigo-700 shadow" : "text-zinc-600 hover:text-zinc-900"
            )}
          >
            <Users className="w-4 h-4" /> Usuarios
          </button>
        )}
      </div>

      {activeTab === 'perfil' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Formulario de Datos */}
          <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-6">
            <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
              <Edit2 className="w-4 h-4 text-zinc-400" /> Información Personal
            </h2>
            <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Nombre Completo</label>
                <div className="relative">
                  <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none"
                    value={editProfile.name}
                    onChange={e => setEditProfile({...editProfile, name: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Cargo / Posición</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none"
                    value={editProfile.position}
                    onChange={e => setEditProfile({...editProfile, position: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Edad</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="number"
                    className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none"
                    value={editProfile.age}
                    onChange={e => setEditProfile({...editProfile, age: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Fecha de Nacimiento</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="date"
                    className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none"
                    value={editProfile.birthDate}
                    onChange={e => setEditProfile({...editProfile, birthDate: e.target.value})}
                  />
                </div>
              </div>
              <div className="sm:col-span-2 pt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  Guardar Cambios
                </button>
                {profileSaved && (
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                    <CheckCircle className="w-4 h-4" /> Guardado correctamente
                  </span>
                )}
                <div className="ml-auto">
                  <button
                    type="button"
                    onClick={logout}
                    className="px-6 py-2 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm font-bold hover:bg-red-100 transition-colors flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Cerrar Sesión
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Firma */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-6">
            <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
              <Signature className="w-4 h-4 text-zinc-400" /> Mi Firma Digital
            </h2>
            <div className="space-y-4">
              {profile?.signatureUrl ? (
                <div className="relative group">
                  <img src={profile.signatureUrl} alt="Tu firma" className="w-full h-32 object-contain bg-zinc-50 rounded-xl border border-zinc-100 p-2" />
                  <button
                    onClick={() => setShowSignaturePad(true)}
                    className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl font-bold text-sm"
                  >
                    Actualizar Firma
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowSignaturePad(true)}
                  className="w-full h-32 border-2 border-dashed border-zinc-200 rounded-xl flex flex-col items-center justify-center gap-2 text-zinc-400 hover:border-indigo-300 hover:text-indigo-400 transition-colors"
                >
                  <Plus className="w-6 h-6" />
                  <span className="text-xs font-bold uppercase tracking-widest">Crear Firma</span>
                </button>
              )}
              <p className="text-[10px] text-zinc-400 italic text-center">
                Esta firma se usará automáticamente en las Actas de Entrega de EPP.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'usuarios' && (
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Usuario</th>
                  <th className="px-6 py-3 font-medium">Estado</th>
                  <th className="px-6 py-3 font-medium">Rol Asignado</th>
                  <th className="px-6 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {allUsers.map((u) => (
                  <tr key={u.uid} className={cn("hover:bg-zinc-50 transition-colors", u.status === 'Pendiente' && "bg-orange-50/30")}>
                    <td className="px-6 py-4">
                      <div className="font-bold text-zinc-900">{u.name}</div>
                      <div className="text-xs text-zinc-500">{u.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        className={cn(
                          "text-xs font-bold px-2 py-1 rounded-md border outline-none",
                          u.status === 'Aprobado' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                          u.status === 'Pendiente' ? "bg-orange-50 text-orange-700 border-orange-200" : "bg-red-50 text-red-700 border-red-200"
                        )}
                        value={u.status}
                        onChange={e => handleUpdateUserStatus(u.uid, e.target.value as UserStatus)}
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="Aprobado">Aprobado</option>
                        <option value="Inactivo">Inactivo</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        className="text-xs font-medium border-none bg-transparent focus:ring-0 outline-none"
                        value={u.role}
                        onChange={e => handleUpdateUserStatus(u.uid, u.status, e.target.value as UserRole)}
                      >
                        <option value="Pendiente">Sin Rol</option>
                        <option value="HSEQ">HSEQ</option>
                        <option value="Administrador">Administrador</option>
                        <option value="Ingeniería">Ingeniería</option>
                        <option value="Vigilancia">Vigilancia</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleDeleteUser(u.uid)}
                        className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Firma */}
      {showSignaturePad && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50">
              <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                <Signature className="w-4 h-4 text-zinc-500" />
                Configurar Firma Digital
              </h3>
              <button
                onClick={() => { setShowSignaturePad(false); setSignatureError(null); }}
                className="p-1 rounded-lg hover:bg-zinc-200 transition-colors"
              >
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-zinc-500">Dibuja tu firma en el recuadro blanco con el mouse o dedo.</p>
              <div className="border-2 border-zinc-200 rounded-xl overflow-hidden bg-white shadow-inner">
                <SignatureCanvas
                  ref={sigCanvas}
                  canvasProps={{ width: 448, height: 160, style: { width: '100%', height: '160px', cursor: 'crosshair', display: 'block' } }}
                  backgroundColor="white"
                />
              </div>
              {/* Inline error - stable text node */}
              <div className={`text-sm font-medium text-red-600 transition-opacity ${signatureError ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}>
                {signatureError ? signatureError : '\u00A0'}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { sigCanvas.current?.clear(); setSignatureError(null); }}
                  className="flex-1 py-2.5 text-zinc-600 text-sm font-bold hover:bg-zinc-100 rounded-xl transition-colors border border-zinc-200"
                >
                  Limpiar
                </button>
                <button
                  type="button"
                  onClick={handleSaveSignature}
                  disabled={loading}
                  className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 shadow-md shadow-indigo-600/20"
                >
                  <div className={`w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin ${loading ? 'block' : 'hidden'}`} />
                  <span className={loading ? 'hidden' : 'block'}>Guardar Firma</span>
                  <span className={loading ? 'block' : 'hidden'}>Guardando...</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
