import React from 'react';
import { Colaborador } from '../../../hooks/useColaboradores';
import { ColaboradorRow } from './ColaboradorRow';

interface ColaboradorTableProps {
  colaboradores: Colaborador[];
  onEdit: (colaborador: Colaborador) => void;
  onDelete: (id: string) => void;
}

export const ColaboradorTable: React.FC<ColaboradorTableProps> = ({ 
  colaboradores, 
  onEdit, 
  onDelete 
}) => {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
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
            {colaboradores.map((colaborador) => (
              <ColaboradorRow 
                key={colaborador.id} 
                colaborador={colaborador} 
                onEdit={onEdit} 
                onDelete={onDelete} 
              />
            ))}
            {colaboradores.length === 0 && (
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
  );
};
