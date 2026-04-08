import React from 'react';
import { Phone, IdCard, Edit2, Trash2 } from 'lucide-react';
import { Colaborador } from '../../../hooks/useColaboradores';
import { cn } from '../../../lib/utils';

interface ColaboradorRowProps {
  colaborador: Colaborador;
  onEdit: (colaborador: Colaborador) => void;
  onDelete: (id: string) => void;
}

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

export const ColaboradorRow: React.FC<ColaboradorRowProps> = React.memo(({ colaborador, onEdit, onDelete }) => {
  return (
    <tr className="hover:bg-zinc-50 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          {colaborador.photoUrl ? (
            <img src={colaborador.photoUrl} alt={colaborador.name} className="w-10 h-10 rounded-full object-cover border border-zinc-200" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 font-bold border border-zinc-200">
              {(colaborador.name || '?').charAt(0)}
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
          onClick={() => onEdit(colaborador)}
          className="p-2 text-zinc-400 hover:text-indigo-600 transition-colors" 
          title="Editar"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button 
          onClick={() => onDelete(colaborador.id)}
          className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
          title="Eliminar"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </td>
    </tr>
  );
});

ColaboradorRow.displayName = 'ColaboradorRow';
