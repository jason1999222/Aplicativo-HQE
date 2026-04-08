import React, { useState, useEffect } from 'react';
import { X, UserCircle, Phone, IdCard } from 'lucide-react';
import { Colaborador } from '../../../hooks/useColaboradores';

interface ColaboradorFormProps {
  initialData?: Partial<Colaborador>;
  isEditing: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Colaborador, 'id'>, photoFile?: File) => Promise<void>;
}

export const ColaboradorForm: React.FC<ColaboradorFormProps> = ({ 
  initialData, 
  isEditing, 
  onClose, 
  onSubmit 
}) => {
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    document: initialData?.document || '',
    position: initialData?.position || '',
    area: initialData?.area || '',
    status: (initialData?.status || 'Activo') as 'Activo' | 'Inactivo',
    hasLicense: initialData?.hasLicense || false,
    licenseNumber: initialData?.licenseNumber || '',
    licenseType: initialData?.licenseType || '',
    licenseExpiration: initialData?.licenseExpiration || '',
    birthDate: initialData?.birthDate || '',
    photoUrl: initialData?.photoUrl || '',
    emergencyContactName: initialData?.emergencyContactName || '',
    emergencyContactPhone: initialData?.emergencyContactPhone || '',
    emergencyContactRelation: initialData?.emergencyContactRelation || '',
    eps: initialData?.eps || '',
    arl: initialData?.arl || ''
  });

  const [photoFile, setPhotoFile] = useState<File | undefined>();
  const [previewUrl, setPreviewUrl] = useState<string>(initialData?.photoUrl || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        document: initialData.document || '',
        position: initialData.position || '',
        area: initialData.area || '',
        status: (initialData.status || 'Activo') as 'Activo' | 'Inactivo',
        hasLicense: initialData.hasLicense || false,
        licenseNumber: initialData.licenseNumber || '',
        licenseType: initialData.licenseType || '',
        licenseExpiration: initialData.licenseExpiration || '',
        birthDate: initialData.birthDate || '',
        photoUrl: initialData.photoUrl || '',
        emergencyContactName: initialData.emergencyContactName || '',
        emergencyContactPhone: initialData.emergencyContactPhone || '',
        emergencyContactRelation: initialData.emergencyContactRelation || '',
        eps: initialData.eps || '',
        arl: initialData.arl || ''
      });
      setPreviewUrl(initialData.photoUrl || '');
    }
  }, [initialData]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onSubmit(formData as Omit<Colaborador, 'id'>, photoFile);
    } catch (error) {
      alert('Error al guardar el colaborador. Por favor intente de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-zinc-200 shrink-0">
          <h3 className="text-lg font-semibold text-zinc-900">
            {isEditing ? 'Editar Colaborador' : 'Nuevo Colaborador'}
          </h3>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="overflow-y-auto p-6">
          <form id="colaborador-form" onSubmit={handleFormSubmit} className="space-y-6">
            
            {/* Foto de Perfil */}
            <div className="flex items-center gap-6">
              <div className="shrink-0">
                {previewUrl ? (
                  <img src={previewUrl} alt="Perfil" className="h-20 w-20 object-cover rounded-full border border-zinc-200" />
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
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 border border-zinc-300 text-zinc-700 rounded-md text-sm font-medium hover:bg-zinc-100 transition-colors bg-white disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="colaborador-form"
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Guardando...
              </>
            ) : (
              isEditing ? 'Guardar Cambios' : 'Registrar'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
