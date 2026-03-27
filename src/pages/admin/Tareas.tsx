import { useState } from 'react';
import { Plus, Search, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export default function Tareas() {
  const [search, setSearch] = useState('');

  // Mock data
  const tasks = [
    { id: 'TSK-01', title: 'Revisión de extintores', assignee: 'Carlos Gómez', dueDate: '2026-03-12', status: 'Pendiente', priority: 'Alta' },
    { id: 'TSK-02', title: 'Actualización matriz legal', assignee: 'Ana Silva', dueDate: '2026-03-15', status: 'En Progreso', priority: 'Media' },
    { id: 'TSK-03', title: 'Capacitación brigada', assignee: 'Juan Pérez', dueDate: '2026-03-09', status: 'Completada', priority: 'Alta' },
    { id: 'TSK-04', title: 'Auditoría interna', assignee: 'María López', dueDate: '2026-03-20', status: 'Pendiente', priority: 'Baja' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Seguimiento de Tareas</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Gestión y control de actividades asignadas al personal.
          </p>
        </div>
        <button className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-4 py-2">
          <Plus className="w-4 h-4 mr-2" />
          Nueva Tarea
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-500">Pendientes</p>
            <p className="text-2xl font-bold text-zinc-900">12</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-lg">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-500">En Progreso</p>
            <p className="text-2xl font-bold text-zinc-900">5</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-500">Completadas</p>
            <p className="text-2xl font-bold text-zinc-900">28</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50/50">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar tareas..."
              className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 pl-10 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-6 py-3 font-medium">Tarea</th>
                <th className="px-6 py-3 font-medium">Asignado a</th>
                <th className="px-6 py-3 font-medium">Fecha Límite</th>
                <th className="px-6 py-3 font-medium">Prioridad</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                <th className="px-6 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-zinc-900">{task.title}</div>
                    <div className="text-xs text-zinc-500">{task.id}</div>
                  </td>
                  <td className="px-6 py-4 text-zinc-600">{task.assignee}</td>
                  <td className="px-6 py-4 text-zinc-600">{task.dueDate}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${task.priority === 'Alta' ? 'bg-red-100 text-red-800' : 
                        task.priority === 'Media' ? 'bg-yellow-100 text-yellow-800' : 
                        'bg-blue-100 text-blue-800'}`}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${task.status === 'Completada' ? 'bg-emerald-100 text-emerald-800' : 
                        task.status === 'En Progreso' ? 'bg-blue-100 text-blue-800' : 
                        'bg-zinc-100 text-zinc-800'}`}>
                      {task.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-indigo-600 hover:text-indigo-900 font-medium text-sm">Actualizar</button>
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
