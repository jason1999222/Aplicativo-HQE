import React, { useState, useMemo, useCallback } from 'react';
import { Plus, Search } from 'lucide-react';
import { useColaboradores, Colaborador } from '../../hooks/useColaboradores';
import { ColaboradorTable } from '../../components/admin/colaboradores/ColaboradorTable';
import { ColaboradorForm } from '../../components/admin/colaboradores/ColaboradorForm';

export default function Colaboradores() {
  const { colaboradores, loading, error, saveColaborador, removeColaborador } = useColaboradores();
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingColaborador, setEditingColaborador] = useState<Colaborador | null>(null);

  const filteredColaboradores = useMemo(() => {
    return colaboradores.filter(c => 
      (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.document || '').includes(search) ||
      (c.position || '').toLowerCase().includes(search.toLowerCase())
    );
  }, [colaboradores, search]);

  const handleEdit = useCallback((colaborador: Colaborador) => {
    setEditingColaborador(colaborador);
    setIsModalOpen(true);
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este colaborador?')) {
      try {
        await removeColaborador(id);
      } catch (error) {
        alert('Error al eliminar el colaborador');
      }
    }
  }, [removeColaborador]);

  const handleFormSubmit = async (data: Omit<Colaborador, 'id'>, photoFile?: File) => {
    try {
      await saveColaborador(data, editingColaborador?.id, photoFile);
      setIsModalOpen(false);
      setEditingColaborador(null);
    } catch (error) {
      throw error;
    }
  };

  const handleNewColaborador = () => {
    setEditingColaborador(null);
    setIsModalOpen(true);
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-600 bg-red-50 px-4 py-2 rounded-md border border-red-200">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Registro de Colaboradores</h1>
          <p className="text-zinc-500 mt-1">Gestión del personal para asignación de EPPs y Preoperacionales</p>
        </div>
        <button
          onClick={handleNewColaborador}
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
          {loading && (
            <div className="flex items-center gap-2 text-zinc-500 text-sm">
              <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-600 rounded-full animate-spin" />
              Actualizando...
            </div>
          )}
        </div>
        
        <ColaboradorTable 
          colaboradores={filteredColaboradores} 
          onEdit={handleEdit} 
          onDelete={handleDelete} 
        />
      </div>

      {isModalOpen && (
        <ColaboradorForm 
          isEditing={!!editingColaborador}
          initialData={editingColaborador || undefined}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
}
