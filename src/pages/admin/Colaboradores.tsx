import React, { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2, Search, X, Calendar, IdCard, Upload, Phone, UserCircle } from 'lucide-react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { cn } from '../../lib/utils';

export interface Colaborador {
  id: string;
  name: string;
  document: string;
  position: string;
  area: string;
  status: 'Activo' | 'Inactivo';
  hasLicense: boolean;
  licenseNumber?: string;
  licenseType?: string;
  licenseExpiration?: string;
  birthDate?: string;
  photoUrl?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  eps?: string;
  arl?: string;
}

export default function Colaboradores() {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    document: '',
    position: '',
    area: '',
    status: 'Activo' as 'Activo' | 'Inactivo',
    hasLicense: false,
    licenseNumber: '',
    licenseType: '',
    licenseExpiration: '',
    birthDate: '',
    photoUrl: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    eps: '',
    arl: ''
  });

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'colaboradores'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Colaborador[];
      setColaboradores(data);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dataToSave = {
        ...formData,
        licenseNumber: formData.hasLicense ? formData.licenseNumber : '',
        licenseType: formData.hasLicense ? formData.licenseType : '',
        licenseExpiration: formData.hasLicense ? formData.licenseExpiration : ''
      };

      if (editingId) {
        await updateDoc(doc(db, 'colaboradores', editingId), dataToSave);
      } else {
        await addDoc(collection(db, 'colaboradores'), dataToSave);
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving colaborador:', error);
      alert('Error al guardar el colaborador');
    }
  };

  const handleEdit = (colaborador: Colaborador) => {
    setFormData({
      name: colaborador.name,
      document: colaborador.document,
      position: colaborador.position,
      area: colaborador.area,
      status: colaborador.status,
      hasLicense: colaborador.hasLicense || false,
      licenseNumber: colaborador.licenseNumber || '',
      licenseType: colaborador.licenseType || '',
      licenseExpiration: colaborador.licenseExpiration || '',
      birthDate: colaborador.birthDate || '',
      photoUrl: colaborador.photoUrl || '',
      emergencyContactName: colaborador.emergencyContactName || '',
      emergencyContactPhone: colaborador.emergencyContactPhone || '',
      emergencyContactRelation: colaborador.emergencyContactRelation || '',
      eps: colaborador.eps || '',
      arl: colaborador.arl || ''
    });
    setEditingId(colaborador.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este colaborador?')) {
      try {
        await deleteDoc(doc(db, 'colaboradores', id));
      } catch (error) {
        console.error('Error deleting colaborador:', error);
        alert('Error al eliminar el colaborador');
      }
    }
  };

  const resetForm = () => {
    setFormData({ 
      name: '', 
      document: '', 
      position: '', 
      area: '', 
      status: 'Activo',
      hasLicense: false,
      licenseNumber: '',
      licenseType: '',
      licenseExpiration: '',
      birthDate: '',
      photoUrl: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactRelation: '',
      eps: '',
      arl: ''
    });
    setEditingId(null);
  };

  const filteredColaboradores = colaboradores.filter(c => 
    (c.name || '').toLowerCase().includes((search || '').toLowerCase()) ||
    (c.document || '').includes(search || '') ||
    (c.position || '').toLowerCase().includes((search || '').toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Registro de Colaboradores</h1>
          <p className="text-zinc-500 mt-1">Gestión del personal para asignación de EPPs y Preoperacionales</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-4 py-2 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nuevo Colaborador
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-zinc-200 bg-zinc-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, cédula o cargo..."
              className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 pl-10 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-6 py-3 font-medium">Colaborador</th>
                <th className="px-6 py-3 font-medium">Documento</th>
                <th className="px-6 py-3 font-medium">Cargo / Área</th>
                <th className="px-6 py-3 font-medium">Detalles</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                <th className="px-6 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredColaboradores.map((colaborador) => (
                <tr key={colaborador.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {colaborador.photoUrl ? (
                        <img src={colaborador.photoUrl} alt={colaborador.name} className="w-10 h-10 rounded-full object-cover border border-zinc-200" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 font-bold border border-zinc-200">
                          {colaborador.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-zinc-900">{colaborador.name}</div>
                        {colaborador.birthDate && <div className="text-xs text-zinc-500">{calculateAge(colaborador.birthDate)} años</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-zinc-600">{colaborador.document}</td>
                  <td className="px-6 py-4">
                    <div className="text-zinc-900">{colaborador.position}</div>
                    <div className="text-zinc-500 text-xs">{colaborador.area}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1 text-xs text-zinc-600">
                      {colaborador.eps && <div><span className="font-medium">EPS:</span> {colaborador.eps}</div>}
                      {colaborador.arl && <div><span className="font-medium">ARL:</span> {colaborador.arl}</div>}
                      {colaborador.emergencyContactName && (
                        <div className="mt-1 pt-1 border-t border-zinc-100">
                          <div className="flex items-center gap-1 text-red-600 font-medium mb-0.5">
                            <Phone className="w-3 h-3" /> Emergencia
                          </div>
                          <div>{colaborador.emergencyContactName} ({colaborador.emergencyContactRelation})</div>
                          <div>{colaborador.emergencyContactPhone}</div>
                        </div>
                      )}
                      {colaborador.hasLicense && (
                        <div className="mt-1 pt-1 border-t border-zinc-100 flex items-center gap-1 text-indigo-600 font-medium">
                          <IdCard className="w-3 h-3" /> Licencia {colaborador.licenseType} {colaborador.licenseNumber ? `(${colaborador.licenseNumber})` : ''}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                      colaborador.status === 'Activo' ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                    )}>
                      {colaborador.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleEdit(colaborador)}
                      className="p-2 text-zinc-400 hover:text-indigo-600 transition-colors" 
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(colaborador.id)}
                      className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredColaboradores.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                    No se encontraron colaboradores.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Formulario */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-zinc-200 shrink-0">
              <h3 className="text-lg font-semibold text-zinc-900">
                {editingId ? 'Editar Colaborador' : 'Nuevo Colaborador'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6">
              <form id="colaborador-form" onSubmit={handleSubmit} className="space-y-6">
                
                {/* Foto de Perfil */}
                <div className="flex items-center gap-6">
                  <div className="shrink-0">
                    {formData.photoUrl ? (
                      <img src={formData.photoUrl} alt="Perfil" className="h-20 w-20 object-cover rounded-full border border-zinc-200" />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center">
                        <UserCircle className="h-10 w-10 text-zinc-400" />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Foto de Perfil</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="block w-full text-sm text-zinc-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Nombre Completo</label>
                    <input
                      type="text"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      placeholder="Ej. Juan Pérez"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Documento de Identidad</label>
                    <input
                      type="text"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.document}
                      onChange={e => setFormData({...formData, document: e.target.value})}
                      placeholder="Ej. 1020304050"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Fecha de Nacimiento</label>
                    <input
                      type="date"
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.birthDate}
                      onChange={e => setFormData({...formData, birthDate: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Cargo</label>
                    <input
                      type="text"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.position}
                      onChange={e => setFormData({...formData, position: e.target.value})}
                      placeholder="Ej. Operador de Montacargas"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Área / Proyecto</label>
                    <input
                      type="text"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.area}
                      onChange={e => setFormData({...formData, area: e.target.value})}
                      placeholder="Ej. Operaciones"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Estado</label>
                    <select
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as 'Activo' | 'Inactivo'})}
                    >
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">EPS</label>
                    <input
                      type="text"
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.eps}
                      onChange={e => setFormData({...formData, eps: e.target.value})}
                      placeholder="Ej. Sura, Sanitas..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">ARL</label>
                    <input
                      type="text"
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.arl}
                      onChange={e => setFormData({...formData, arl: e.target.value})}
                      placeholder="Ej. Sura, Positiva..."
                    />
                  </div>
                </div>

                <div className="border-t border-zinc-200 pt-4">
                  <h4 className="text-sm font-medium text-zinc-900 mb-4">Contacto de Emergencia</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Nombre</label>
                      <input
                        type="text"
                        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                        value={formData.emergencyContactName}
                        onChange={e => setFormData({...formData, emergencyContactName: e.target.value})}
                        placeholder="Nombre del contacto"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Parentesco</label>
                      <input
                        type="text"
                        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                        value={formData.emergencyContactRelation}
                        onChange={e => setFormData({...formData, emergencyContactRelation: e.target.value})}
                        placeholder="Ej. Esposa, Madre"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Teléfono</label>
                      <input
                        type="tel"
                        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                        value={formData.emergencyContactPhone}
                        onChange={e => setFormData({...formData, emergencyContactPhone: e.target.value})}
                        placeholder="Teléfono"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-zinc-200 pt-4">
                  <div className="flex items-center gap-2 mb-4">
                    <input
                      type="checkbox"
                      id="hasLicense"
                      className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-600 h-4 w-4"
                      checked={formData.hasLicense}
                      onChange={e => setFormData({...formData, hasLicense: e.target.checked})}
                    />
                    <label htmlFor="hasLicense" className="text-sm font-medium text-zinc-900">
                      ¿Tiene licencia de conducción?
                    </label>
                  </div>

                  {formData.hasLicense && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-zinc-50 p-4 rounded-lg border border-zinc-200">
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Número de Licencia</label>
                        <input
                          type="text"
                          required={formData.hasLicense}
                          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={formData.licenseNumber}
                          onChange={e => setFormData({...formData, licenseNumber: e.target.value})}
                          placeholder="Ej. 1020304050"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Tipo de Licencia</label>
                        <select
                          required={formData.hasLicense}
                          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={formData.licenseType}
                          onChange={e => setFormData({...formData, licenseType: e.target.value})}
                        >
                          <option value="">Seleccione...</option>
                          <option value="A1">A1 (Motocicletas hasta 125cc)</option>
                          <option value="A2">A2 (Motocicletas más de 125cc)</option>
                          <option value="B1">B1 (Automóviles, motocarros, cuatrimotos)</option>
                          <option value="B2">B2 (Camiones rígidos, busetas, microbuses)</option>
                          <option value="B3">B3 (Vehículos articulados)</option>
                          <option value="C1">C1 (Automóviles públicos)</option>
                          <option value="C2">C2 (Camiones rígidos públicos)</option>
                          <option value="C3">C3 (Vehículos articulados públicos)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Fecha de Vencimiento</label>
                        <input
                          type="date"
                          required={formData.hasLicense}
                          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={formData.licenseExpiration}
                          onChange={e => setFormData({...formData, licenseExpiration: e.target.value})}
                        />
                      </div>
                    </div>
                  )}
                </div>

              </form>
            </div>
            <div className="p-6 border-t border-zinc-200 shrink-0 flex gap-3 bg-zinc-50">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 px-4 py-2 border border-zinc-300 text-zinc-700 rounded-md text-sm font-medium hover:bg-zinc-100 transition-colors bg-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="colaborador-form"
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 shadow-sm transition-colors"
              >
                {editingId ? 'Guardar Cambios' : 'Registrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
