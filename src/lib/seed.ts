import { collection, writeBatch, doc } from 'firebase/firestore';
import { db } from './firebase';

const preoperacionalData = [
  { id: 'PRE-001', date: '2026-03-10', equipment: 'Montacargas A1', operator: 'Juan Pérez', status: 'Aprobado' },
  { id: 'PRE-002', date: '2026-03-10', equipment: 'Grúa B2', operator: 'Carlos Gómez', status: 'Rechazado' },
  { id: 'PRE-003', date: '2026-03-09', equipment: 'Excavadora C3', operator: 'Ana Silva', status: 'Aprobado con Observaciones' },
];

const eppData = [
  { id: 'EPP-001', date: '2026-03-01', employee: 'Juan Pérez', item: 'Casco de seguridad', status: 'Entregado', nextReplacement: '2027-03-01' },
  { id: 'EPP-002', date: '2026-02-15', employee: 'Carlos Gómez', item: 'Guantes de carnaza', status: 'Vencido', nextReplacement: '2026-03-01' },
  { id: 'EPP-003', date: '2026-03-05', employee: 'Ana Silva', item: 'Gafas protectoras', status: 'Entregado', nextReplacement: '2026-09-05' },
];

const ingresosSalidasData = [
  { id: '1', name: 'Juan Pérez', type: 'Empleado', timeIn: '07:55 AM', timeOut: '05:05 PM', date: '2026-03-10' },
  { id: '2', name: 'Carlos Gómez', type: 'Visitante', timeIn: '09:30 AM', timeOut: '11:15 AM', date: '2026-03-10' },
  { id: '3', name: 'Ana Silva', type: 'Contratista', timeIn: '08:10 AM', timeOut: '-', date: '2026-03-10' },
];

const requisicionesData = [
  { id: 'REQ-1001', date: '2026-03-08', department: 'Mantenimiento', item: 'Repuestos Bomba A', status: 'Aprobada', priority: 'Alta' },
  { id: 'REQ-1002', date: '2026-03-09', department: 'Administración', item: 'Papelería mensual', status: 'Pendiente', priority: 'Media' },
  { id: 'REQ-1003', date: '2026-03-10', department: 'Operaciones', item: 'Uniformes nuevos', status: 'En Proceso', priority: 'Baja' },
];

const tareasData = [
  { id: 'TSK-01', title: 'Revisión de extintores', assignee: 'Carlos Gómez', dueDate: '2026-03-12', status: 'Pendiente', priority: 'Alta' },
  { id: 'TSK-02', title: 'Actualización matriz legal', assignee: 'Ana Silva', dueDate: '2026-03-15', status: 'En Progreso', priority: 'Media' },
  { id: 'TSK-03', title: 'Capacitación brigada', assignee: 'Juan Pérez', dueDate: '2026-03-09', status: 'Completada', priority: 'Alta' },
  { id: 'TSK-04', title: 'Auditoría interna', assignee: 'María López', dueDate: '2026-03-20', status: 'Pendiente', priority: 'Baja' },
];

export async function seedDatabase() {
  const batch = writeBatch(db);

  const addDataToBatch = (collectionName: string, data: any[]) => {
    data.forEach((item) => {
      // Usamos el ID del item como ID del documento si existe, o generamos uno nuevo
      const docRef = doc(collection(db, collectionName));
      batch.set(docRef, { ...item, createdAt: new Date().toISOString() });
    });
  };

  addDataToBatch('preoperacional', preoperacionalData);
  addDataToBatch('epps', eppData);
  addDataToBatch('ingresos_salidas', ingresosSalidasData);
  addDataToBatch('requisiciones', requisicionesData);
  addDataToBatch('tareas', tareasData);

  await batch.commit();
}
