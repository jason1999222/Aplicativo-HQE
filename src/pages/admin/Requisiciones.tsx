import { useState } from 'react';
import { Plus, Search, Filter } from 'lucide-react';

export default function Requisiciones() {
  const [search, setSearch] = useState('');

  // Mock data
  const records = [
    { id: 'REQ-1001', date: '2026-03-08', department: 'Mantenimiento', item: 'Repuestos Bomba A', status: 'Aprobada', priority: 'Alta' },
    { id: 'REQ-1002', date: '2026-03-09', department: 'Administración', item: 'Papelería mensual', status: 'Pendiente', priority: 'Media' },
    { id: 'REQ-1003', date: '2026-03-10', department: 'Operaciones', item: 'Uniformes nuevos', status: 'En Proceso', priority: 'Baja' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Requisiciones</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Gestión de solicitudes de materiales, insumos y servicios.
          </p>
        </div>
        <button className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-4 py-2">
          <Plus className="w-4 h-4 mr-2" />
          Nueva Requisición
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-zinc-50/50">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por ID, departamento o ítem..."
              className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 pl-10 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-10 px-4 py-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 mr-2" />
            Filtros
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-6 py-3 font-medium">ID</th>
                <th className="px-6 py-3 font-medium">Fecha</th>
                <th className="px-6 py-3 font-medium">Departamento</th>
                <th className="px-6 py-3 font-medium">Ítem/Servicio</th>
                <th className="px-6 py-3 font-medium">Prioridad</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                <th className="px-6 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {records.map((record) => (
                <tr key={record.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-zinc-900">{record.id}</td>
                  <td className="px-6 py-4 text-zinc-600">{record.date}</td>
                  <td className="px-6 py-4 text-zinc-600">{record.department}</td>
                  <td className="px-6 py-4 text-zinc-600">{record.item}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${record.priority === 'Alta' ? 'bg-red-100 text-red-800' : 
                        record.priority === 'Media' ? 'bg-yellow-100 text-yellow-800' : 
                        'bg-blue-100 text-blue-800'}`}>
                      {record.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${record.status === 'Aprobada' ? 'bg-emerald-100 text-emerald-800' : 
                        record.status === 'En Proceso' ? 'bg-blue-100 text-blue-800' : 
                        'bg-zinc-100 text-zinc-800'}`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-indigo-600 hover:text-indigo-900 font-medium text-sm">Ver detalles</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
