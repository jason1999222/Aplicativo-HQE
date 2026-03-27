import React, { useState, useEffect } from 'react';
import { LogIn, LogOut, Search, Plus, Car, Clock, User, Calendar, X, ArrowRight } from 'lucide-react';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { cn } from '../../lib/utils';
import { Colaborador } from './Colaboradores';

interface Movement {
  id: string;
  colaboradorId: string;
  colaboradorName: string;
  date: string;
  entryTime: string;
  exitTime?: string;
  entryReason: string;
  exitReason?: string;
  entryVehicle?: string;
  exitVehicle?: string;
  status: 'En Base' | 'Completado';
  createdAt: number;
}

export default function IngresosSalidas() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'Todos' | 'En Base' | 'Completado'>('Todos');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedColabId, setSelectedColabId] = useState('');
  
  // Form states
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [vehicle, setVehicle] = useState('');

  useEffect(() => {
    // Fetch colaboradores
    const unsubColab = onSnapshot(collection(db, 'colaboradores'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Colaborador[];
      setColaboradores(data.filter(c => c.status === 'Activo'));
    });

    // Fetch movements
    const q = query(collection(db, 'ingresos_salidas'), orderBy('createdAt', 'desc'));
    const unsubMovs = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Movement[];
      setMovements(data);
    });

    return () => {
      unsubColab();
      unsubMovs();
    };
  }, []);

  const activeRecord = selectedColabId 
    ? movements.find(m => m.colaboradorId === selectedColabId && m.status === 'En Base')
    : null;

  const handleOpenModal = () => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    setTime(`${hours}:${minutes}`);
    setReason('');
    setVehicle('');
    setSelectedColabId('');
    setIsModalOpen(true);
  };

  const handleColabChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const colabId = e.target.value;
    setSelectedColabId(colabId);
    setReason('');
    setVehicle('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedColabId) return;

    const colab = colaboradores.find(c => c.id === selectedColabId);
    if (!colab) return;

    try {
      if (activeRecord) {
        // Registrar Salida
        await updateDoc(doc(db, 'ingresos_salidas', activeRecord.id), {
          exitTime: time,
          exitReason: reason,
          exitVehicle: vehicle,
          status: 'Completado'
        });
      } else {
        // Registrar Ingreso
        const today = new Date();
        const dateStr = today.toISOString().split('T')[0];
        
        await addDoc(collection(db, 'ingresos_salidas'), {
          colaboradorId: colab.id,
          colaboradorName: colab.name,
          date: dateStr,
          entryTime: time,
          entryReason: reason,
          entryVehicle: vehicle,
          status: 'En Base',
          createdAt: Date.now()
        });
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error saving movement:', error);
      alert('Error al registrar el movimiento');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este registro?')) {
      try {
        await deleteDoc(doc(db, 'ingresos_salidas', id));
      } catch (error) {
        console.error('Error deleting movement:', error);
        alert('Error al eliminar el registro');
      }
    }
  };

  const filteredMovements = movements.filter(m => {
    const matchesSearch = (m.colaboradorName || '').toLowerCase().includes((search || '').toLowerCase()) || 
                          (m.date || '').includes(search || '');
    const matchesFilter = filter === 'Todos' || m.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Ingresos y Salidas</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Control de acceso del personal a la base, servicios y descansos.
          </p>
        </div>
        <button 
          onClick={handleOpenModal}
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-4 py-2 shadow-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          Registrar Movimiento
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-zinc-50/50">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o fecha..."
              className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 pl-10 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex bg-zinc-100 p-1 rounded-lg w-full sm:w-auto">
            {['Todos', 'En Base', 'Completado'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={cn(
                  "flex-1 sm:flex-none px-4 py-1.5 text-sm font-medium rounded-md transition-colors",
                  filter === f 
                    ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200" 
                    : "text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50"
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-6 py-3 font-medium">Fecha</th>
                <th className="px-6 py-3 font-medium">Colaborador</th>
                <th className="px-6 py-3 font-medium">Ingreso</th>
                <th className="px-6 py-3 font-medium">Salida</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                <th className="px-6 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredMovements.map((record) => (
                <tr key={record.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4 text-zinc-600 font-medium">{record.date}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-zinc-900">{record.colaboradorName}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center text-emerald-700 font-medium">
                        <LogIn className="w-3.5 h-3.5 mr-1" /> {record.entryTime}
                      </div>
                      <div className="text-xs text-zinc-500">{record.entryReason}</div>
                      {record.entryVehicle && (
                        <div className="flex items-center text-xs text-zinc-500 mt-0.5">
                          <Car className="w-3 h-3 mr-1" /> {record.entryVehicle}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {record.exitTime ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center text-orange-700 font-medium">
                          <LogOut className="w-3.5 h-3.5 mr-1" /> {record.exitTime}
                        </div>
                        <div className="text-xs text-zinc-500">{record.exitReason}</div>
                        {record.exitVehicle && (
                          <div className="flex items-center text-xs text-zinc-500 mt-0.5">
                            <Car className="w-3 h-3 mr-1" /> {record.exitVehicle}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-zinc-400 text-xs italic">Pendiente</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                      record.status === 'En Base' ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-800"
                    )}>
                      {record.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDelete(record.id)}
                      className="text-zinc-400 hover:text-red-600 transition-colors p-2"
                      title="Eliminar registro"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredMovements.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                    No se encontraron registros de ingresos o salidas.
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-zinc-200 shrink-0">
              <h3 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
                {activeRecord ? (
                  <><LogOut className="w-5 h-5 text-orange-600" /> Registrar Salida</>
                ) : (
                  <><LogIn className="w-5 h-5 text-emerald-600" /> Registrar Ingreso</>
                )}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <form id="movement-form" onSubmit={handleSubmit} className="space-y-5">
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Colaborador</label>
                  <select
                    required
                    className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                    value={selectedColabId}
                    onChange={handleColabChange}
                  >
                    <option value="">Seleccione un colaborador...</option>
                    {colaboradores.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {selectedColabId && (
                  <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex items-center gap-3">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      activeRecord ? "bg-emerald-500" : "bg-zinc-400"
                    )} />
                    <span className="text-sm font-medium text-zinc-700">
                      Estado actual: {activeRecord ? 'En Base' : 'Fuera de Base'}
                    </span>
                  </div>
                )}

                {selectedColabId && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Hora</label>
                        <div className="relative">
                          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                          <input
                            type="time"
                            required
                            className="w-full rounded-md border border-zinc-300 px-3 py-2 pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                            value={time}
                            onChange={e => setTime(e.target.value)}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Motivo</label>
                        <select
                          required
                          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={reason}
                          onChange={e => setReason(e.target.value)}
                        >
                          <option value="">Seleccione...</option>
                          {activeRecord ? (
                            // Opciones de Salida
                            <>
                              <option value="Fin de jornada">Fin de jornada</option>
                              <option value="Almuerzo">Almuerzo</option>
                              <option value="Salida a servicio">Salida a servicio</option>
                              <option value="Permiso médico">Permiso médico</option>
                              <option value="Diligencia personal">Diligencia personal</option>
                              <option value="Otro">Otro</option>
                            </>
                          ) : (
                            // Opciones de Ingreso
                            <>
                              <option value="Inicio de jornada">Inicio de jornada</option>
                              <option value="Regreso de almuerzo">Regreso de almuerzo</option>
                              <option value="Regreso de servicio">Regreso de servicio</option>
                              <option value="Ingreso por permiso">Ingreso por permiso</option>
                              <option value="Otro">Otro</option>
                            </>
                          )}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Vehículo (Opcional)</label>
                      <div className="relative">
                        <Car className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <input
                          type="text"
                          className="w-full rounded-md border border-zinc-300 px-3 py-2 pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent uppercase"
                          value={vehicle}
                          onChange={e => setVehicle(e.target.value.toUpperCase())}
                          placeholder="Placa del vehículo"
                        />
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">
                        Registre la placa si {activeRecord ? 'sale' : 'ingresa'} con un vehículo de la empresa.
                      </p>
                    </div>
                  </>
                )}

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
                form="movement-form"
                disabled={!selectedColabId}
                className={cn(
                  "flex-1 px-4 py-2 text-white rounded-md text-sm font-medium shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                  activeRecord ? "bg-orange-600 hover:bg-orange-700" : "bg-emerald-600 hover:bg-emerald-700"
                )}
              >
                {activeRecord ? 'Registrar Salida' : 'Registrar Ingreso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

