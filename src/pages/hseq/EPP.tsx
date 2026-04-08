import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Search, Filter, AlertTriangle, CheckCircle2, ClipboardSignature, Download, Package, Users, FileText, Trash2, ShieldAlert, FileBadge, X, Printer, BarChart2 } from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';
import { cn } from '../../lib/utils';
import { collection, onSnapshot, writeBatch, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Logo } from '../../components/Logo';

// Types
type Size = 'S' | 'M' | 'L' | 'XL' | '38' | '39' | '40' | '41' | '42' | '43' | '44';
type EPPType = 'consumible' | 'dotacion';

interface EPPItem {
  id: string;
  name: string;
  category: string;
  type: EPPType;
  hasSizes: boolean;
  minStock: number;
  stock: number | Partial<Record<Size, number>>;
  unitCost?: number;
  lastMovementDate?: string;
  expirationDate?: string;
  lifespanMonths?: number; // Vida útil en meses una vez entregado
}

interface DeliveryRecord {
  id: string;
  date: string;
  employee: string;
  items: { 
    name: string; 
    size?: string; 
    quantity: number; 
    type: EPPType; 
    unitCost?: number; 
    totalCost?: number;
    nextReplacementDate?: string; // Fecha calculada para renovación
  }[];
  signatureUrl: string;
  delivererName: string;
  delivererSignatureUrl: string;
  requiresActa: boolean;
  actaNumber?: string;
  totalCost?: number;
}

interface IncomingRecord {
  id: string;
  date: string;
  supplier: string;
  invoiceNumber: string;
  items: {
    itemId: string;
    name: string;
    size?: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
    expirationDate?: string;
  }[];
  totalCost: number;
}

interface AuditDifference {
  itemId: string;
  itemName: string;
  size?: string;
  systemStock: number;
  physicalStock: number;
  difference: number;
}

interface AuditRecord {
  id: string;
  date: string;
  differences: AuditDifference[];
  totalDifferences: number;
}

// Mock Data
const today = new Date().toISOString().split('T')[0];
const nextMonth = new Date();
nextMonth.setDate(nextMonth.getDate() + 20);
const nextMonthStr = nextMonth.toISOString().split('T')[0];

const pastDate = new Date();
pastDate.setDate(pastDate.getDate() - 5);
const pastDateStr = pastDate.toISOString().split('T')[0];

const futureDate = new Date();
futureDate.setFullYear(futureDate.getFullYear() + 1);
const futureDateStr = futureDate.toISOString().split('T')[0];

const initialInventory: EPPItem[] = [
  { id: 'EPP-001', name: 'Casco de Seguridad Tipo II', category: 'Cabeza', type: 'dotacion', hasSizes: false, minStock: 10, stock: 45, unitCost: 45000, lastMovementDate: '2023-10-15', expirationDate: futureDateStr, lifespanMonths: 60 },
  { id: 'EPP-002', name: 'Gafas Protectoras Oscuras', category: 'Ojos', type: 'consumible', hasSizes: false, minStock: 20, stock: 50, unitCost: 15000, lastMovementDate: '2023-11-02', lifespanMonths: 6 },
  { id: 'EPP-003', name: 'Guantes de Vaqueta', category: 'Manos', type: 'consumible', hasSizes: true, minStock: 15, stock: { 'S': 5, 'M': 20, 'L': 15, 'XL': 10 }, unitCost: 12000, lastMovementDate: today },
  { id: 'EPP-004', name: 'Guantes de Nitrilo', category: 'Manos', type: 'consumible', hasSizes: true, minStock: 50, stock: { 'S': 20, 'M': 50, 'L': 40, 'XL': 10 }, unitCost: 8000, lastMovementDate: '2023-09-20', expirationDate: nextMonthStr },
  { id: 'EPP-005', name: 'Guantes de Precisión', category: 'Manos', type: 'consumible', hasSizes: true, minStock: 20, stock: { 'S': 10, 'M': 30, 'L': 20, 'XL': 5 }, unitCost: 18000, lastMovementDate: today },
  { id: 'EPP-006', name: 'Tapabocas N95', category: 'Respiratoria', type: 'consumible', hasSizes: false, minStock: 100, stock: 250, unitCost: 3500, lastMovementDate: '2023-11-10', expirationDate: pastDateStr },
  { id: 'EPP-007', name: 'Botas de Seguridad Dieléctricas', category: 'Pies', type: 'dotacion', hasSizes: true, minStock: 5, stock: { '38': 2, '39': 5, '40': 10, '41': 8, '42': 6, '43': 3 }, unitCost: 120000, lastMovementDate: '2023-08-05', lifespanMonths: 12 },
  { id: 'EPP-008', name: 'Overol Ignífugo', category: 'Cuerpo', type: 'dotacion', hasSizes: true, minStock: 10, stock: { 'S': 5, 'M': 15, 'L': 10, 'XL': 5 }, unitCost: 180000, lastMovementDate: '2023-10-28', lifespanMonths: 12 },
];

const initialDeliveries: DeliveryRecord[] = [
  {
    id: 'ENT-2026-001',
    date: '2026-01-15',
    employee: 'Juan Pérez',
    items: [
      { name: 'Casco de Seguridad Tipo II', quantity: 1, type: 'dotacion', unitCost: 45000, totalCost: 45000 }
    ],
    signatureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    requiresActa: true,
    actaNumber: 'ACT-2026-001',
    totalCost: 45000
  },
  {
    id: 'ENT-2026-002',
    date: '2026-01-20',
    employee: 'María Gómez',
    items: [
      { name: 'Gafas Protectoras Oscuras', quantity: 2, type: 'consumible', unitCost: 15000, totalCost: 30000 },
      { name: 'Guantes de Vaqueta', size: 'M', quantity: 1, type: 'consumible', unitCost: 12000, totalCost: 12000 }
    ],
    signatureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    requiresActa: false,
    totalCost: 42000
  },
  {
    id: 'ENT-2026-003',
    date: '2026-02-10',
    employee: 'Carlos Ruiz',
    items: [
      { name: 'Botas de Seguridad Dieléctricas', size: '42', quantity: 1, type: 'dotacion', unitCost: 120000, totalCost: 120000 }
    ],
    signatureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    requiresActa: true,
    actaNumber: 'ACT-2026-002',
    totalCost: 120000
  },
  {
    id: 'ENT-2026-004',
    date: '2026-02-25',
    employee: 'Ana López',
    items: [
      { name: 'Protector Auditivo Tipo Copa', quantity: 1, type: 'dotacion', unitCost: 35000, totalCost: 35000 },
      { name: 'Tapones Auditivos Desechables', quantity: 10, type: 'consumible', unitCost: 500, totalCost: 5000 }
    ],
    signatureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    requiresActa: true,
    actaNumber: 'ACT-2026-003',
    totalCost: 40000
  },
  {
    id: 'ENT-2026-005',
    date: '2026-03-05',
    employee: 'Pedro Martínez',
    items: [
      { name: 'Respirador Media Cara', size: 'M', quantity: 1, type: 'dotacion', unitCost: 85000, totalCost: 85000 },
      { name: 'Filtros para Vapores Orgánicos', quantity: 2, type: 'consumible', unitCost: 25000, totalCost: 50000 }
    ],
    signatureUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    requiresActa: true,
    actaNumber: 'ACT-2026-004',
    totalCost: 135000
  }
];

const initialIncomings: IncomingRecord[] = [
  {
    id: 'ING-2026-001',
    date: '2026-01-10',
    supplier: 'Seguridad Industrial SAS',
    invoiceNumber: 'FAC-1020',
    items: [
      { itemId: 'EPP-004', name: 'Guantes de Nitrilo', size: 'M', quantity: 50, unitCost: 8000, totalCost: 400000 },
      { itemId: 'EPP-004', name: 'Guantes de Nitrilo', size: 'L', quantity: 40, unitCost: 8000, totalCost: 320000 }
    ],
    totalCost: 720000
  },
  {
    id: 'ING-2026-002',
    date: '2026-01-25',
    supplier: 'Dotaciones Colombia',
    invoiceNumber: 'FAC-2055',
    items: [
      { itemId: 'EPP-001', name: 'Casco de Seguridad Tipo II', quantity: 20, unitCost: 45000, totalCost: 900000 },
      { itemId: 'EPP-002', name: 'Gafas Protectoras Claras', quantity: 30, unitCost: 12000, totalCost: 360000 }
    ],
    totalCost: 1260000
  },
  {
    id: 'ING-2026-003',
    date: '2026-02-05',
    supplier: 'Protección Total SAS',
    invoiceNumber: 'FAC-3012',
    items: [
      { itemId: 'EPP-003', name: 'Botas de Seguridad Dieléctricas', size: '40', quantity: 10, unitCost: 120000, totalCost: 1200000 },
      { itemId: 'EPP-003', name: 'Botas de Seguridad Dieléctricas', size: '42', quantity: 15, unitCost: 120000, totalCost: 1800000 }
    ],
    totalCost: 3000000
  },
  {
    id: 'ING-2026-004',
    date: '2026-03-01',
    supplier: 'Seguridad Industrial SAS',
    invoiceNumber: 'FAC-1150',
    items: [
      { itemId: 'EPP-005', name: 'Respirador Media Cara', size: 'M', quantity: 5, unitCost: 85000, totalCost: 425000 },
      { itemId: 'EPP-005', name: 'Filtros para Vapores Orgánicos', quantity: 20, unitCost: 25000, totalCost: 500000 }
    ],
    totalCost: 925000
  }
];

export default function EPP() {
  const { profile } = useAuth();
  const [employees, setEmployees] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'inventario' | 'entregas' | 'reportes'>('inventario');
  const [inventory, setInventory] = useState<EPPItem[]>(initialInventory);
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>(initialDeliveries);
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [incomings, setIncomings] = useState<IncomingRecord[]>(initialIncomings);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const unsubscribeColaboradores = onSnapshot(collection(db, 'colaboradores'), (snapshot) => {
      const activeEmployees = snapshot.docs
        .map(doc => doc.data())
        .filter(data => data.status === 'Activo')
        .map(data => data.name);
      setEmployees(activeEmployees);
    });

    const unsubscribeInventory = onSnapshot(collection(db, 'epp_inventory'), async (snapshot) => {
      if (snapshot.empty) {
        // Seed initial inventory
        const batch = writeBatch(db);
        initialInventory.forEach(item => {
          const docRef = doc(db, 'epp_inventory', item.id);
          batch.set(docRef, item);
        });
        await batch.commit();
      } else {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EPPItem));
        setInventory(items);
      }
    });

    return () => {
      unsubscribeColaboradores();
      unsubscribeInventory();
    };
  }, []);

  // Reportes State
  const [reportTab, setReportTab] = useState<'entregas' | 'auditorias' | 'ingresos' | 'renovaciones' | 'movimientos'>('entregas');
  const [selectedAudit, setSelectedAudit] = useState<AuditRecord | null>(null);
  const [selectedIncoming, setSelectedIncoming] = useState<IncomingRecord | null>(null);
  const [movementsStartDate, setMovementsStartDate] = useState('');
  const [movementsEndDate, setMovementsEndDate] = useState('');
  const [deliveryStartDate, setDeliveryStartDate] = useState('');
  const [deliveryEndDate, setDeliveryEndDate] = useState('');

  // Entregas State
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [deliveryItems, setDeliveryItems] = useState<{ item: EPPItem; size?: Size; quantity: number }[]>([]);
  const [selectedEPPId, setSelectedEPPId] = useState('');
  const [selectedSize, setSelectedSize] = useState<Size | ''>('');
  const [deliveryQuantity, setDeliveryQuantity] = useState(1);
  const sigCanvas = useRef<SignatureCanvas>(null);
  const [selectedActa, setSelectedActa] = useState<DeliveryRecord | null>(null);

  // Conteo State
  const [isCountingModalOpen, setIsCountingModalOpen] = useState(false);
  const [countData, setCountData] = useState<EPPItem[]>([]);

  // Ingreso State
  const [isIncomingModalOpen, setIsIncomingModalOpen] = useState(false);
  const [incomingSupplier, setIncomingSupplier] = useState('');
  const [incomingInvoice, setIncomingInvoice] = useState('');
  const [incomingItems, setIncomingItems] = useState<{ item: EPPItem; size?: Size; quantity: number; unitCost: number; expirationDate?: string }[]>([]);
  const [incomingSelectedItem, setIncomingSelectedItem] = useState('');
  const [incomingSelectedSize, setIncomingSelectedSize] = useState<Size | ''>('');
  const [incomingQuantity, setIncomingQuantity] = useState(1);
  const [incomingUnitCost, setIncomingUnitCost] = useState(0);
  const [incomingExpirationDate, setIncomingExpirationDate] = useState('');

  // Helpers
  const getTotalStock = (item: EPPItem) => {
    if (!item.hasSizes) return item.stock as number;
    const sizes = item.stock as Partial<Record<Size, number>>;
    return Object.values(sizes).reduce((a, b) => (a || 0) + (b || 0), 0);
  };

  const isLowStock = (item: EPPItem) => {
    if (!item.hasSizes) return (item.stock as number) <= item.minStock;
    const sizes = item.stock as Partial<Record<Size, number>>;
    const total = Object.values(sizes).reduce((a, b) => (a || 0) + (b || 0), 0) || 0;
    if (total <= item.minStock) return true;
    return Object.values(sizes).some(qty => (qty || 0) <= 2);
  };

  const handleAddItemToDelivery = () => {
    const item = inventory.find(i => i.id === selectedEPPId);
    if (!item) return;
    if (item.hasSizes && !selectedSize) {
      alert('Por favor selecciona una talla.');
      return;
    }
    
    // Check stock availability
    let available = 0;
    if (!item.hasSizes) {
      available = item.stock as number;
    } else {
      available = (item.stock as Partial<Record<Size, number>>)[selectedSize as Size] || 0;
    }

    if (deliveryQuantity > available) {
      alert(`Stock insuficiente. Solo hay ${available} unidades disponibles.`);
      return;
    }

    setDeliveryItems([...deliveryItems, { item, size: selectedSize as Size, quantity: deliveryQuantity }]);
    setSelectedEPPId('');
    setSelectedSize('');
    setDeliveryQuantity(1);
  };

  const handleRemoveItem = (index: number) => {
    setDeliveryItems(deliveryItems.filter((_, i) => i !== index));
  };

  const handleOpenCounting = () => {
    setCountData(JSON.parse(JSON.stringify(inventory)));
    setIsCountingModalOpen(true);
  };

  const handleSaveCounting = async () => {
    const differences: AuditDifference[] = [];
    let totalDifferences = 0;

    countData.forEach(countedItem => {
      const systemItem = inventory.find(i => i.id === countedItem.id);
      if (!systemItem) return;

      if (countedItem.hasSizes) {
        const countedSizes = countedItem.stock as Partial<Record<Size, number>>;
        const systemSizes = systemItem.stock as Partial<Record<Size, number>>;
        
        Object.keys(countedSizes).forEach(size => {
          const s = size as Size;
          const physical = countedSizes[s] || 0;
          const system = systemSizes[s] || 0;
          const diff = physical - system;
          
          if (diff !== 0) {
            differences.push({
              itemId: countedItem.id,
              itemName: countedItem.name,
              size: s,
              systemStock: system,
              physicalStock: physical,
              difference: diff
            });
            totalDifferences += Math.abs(diff);
          }
        });
      } else {
        const physical = countedItem.stock as number;
        const system = systemItem.stock as number;
        const diff = physical - system;
        
        if (diff !== 0) {
          differences.push({
            itemId: countedItem.id,
            itemName: countedItem.name,
            systemStock: system,
            physicalStock: physical,
            difference: diff
          });
          totalDifferences += Math.abs(diff);
        }
      }
    });

    if (differences.length > 0) {
      const newAudit: AuditRecord = {
        id: `AUD-${new Date().getFullYear()}-${String(audits.length + 1).padStart(3, '0')}`,
        date: new Date().toLocaleDateString(),
        differences,
        totalDifferences
      };
      setAudits([newAudit, ...audits]);

      // Update lastMovementDate for items with differences
      const itemsWithDifferences = new Set(differences.map(d => d.itemId));
      countData.forEach(item => {
        if (itemsWithDifferences.has(item.id)) {
          item.lastMovementDate = new Date().toISOString().split('T')[0];
        }
      });
    }

    try {
      const batch = writeBatch(db);
      countData.forEach(item => {
        const docRef = doc(db, 'epp_inventory', item.id);
        batch.update(docRef, { stock: item.stock, lastMovementDate: item.lastMovementDate || null });
      });
      await batch.commit();
      setIsCountingModalOpen(false);
      alert(differences.length > 0 ? `Inventario actualizado. Se detectaron ${differences.length} diferencias que han sido registradas en Auditorías.` : 'Inventario actualizado sin diferencias.');
    } catch (error) {
      console.error("Error saving counting:", error);
      alert("Hubo un error al guardar el conteo.");
    }
  };

  const handleCountChange = (itemId: string, value: number, size?: Size) => {
    setCountData(prev => prev.map(item => {
      if (item.id === itemId) {
        if (size && item.hasSizes) {
          const newStock = { ...(item.stock as Partial<Record<Size, number>>) };
          newStock[size] = value;
          return { ...item, stock: newStock };
        } else {
          return { ...item, stock: value };
        }
      }
      return item;
    }));
  };

  const handleAddIncomingItem = () => {
    const item = inventory.find(i => i.id === incomingSelectedItem);
    if (!item) return;
    
    if (item.hasSizes && !incomingSelectedSize) {
      alert('Por favor seleccione una talla.');
      return;
    }

    setIncomingItems([...incomingItems, {
      item,
      size: incomingSelectedSize as Size,
      quantity: incomingQuantity,
      unitCost: incomingUnitCost,
      expirationDate: incomingExpirationDate || undefined
    }]);

    setIncomingSelectedItem('');
    setIncomingSelectedSize('');
    setIncomingQuantity(1);
    setIncomingUnitCost(0);
    setIncomingExpirationDate('');
  };

  const handleRemoveIncomingItem = (index: number) => {
    setIncomingItems(incomingItems.filter((_, i) => i !== index));
  };

  const handleSaveIncoming = async () => {
    if (!incomingSupplier || !incomingInvoice || incomingItems.length === 0) {
      alert('Por favor complete todos los campos y agregue al menos un elemento.');
      return;
    }

    let totalCost = 0;
    const incomingRecordItems = incomingItems.map(inc => {
      const itemTotal = inc.quantity * inc.unitCost;
      totalCost += itemTotal;
      return {
        itemId: inc.item.id,
        name: inc.item.name,
        size: inc.size,
        quantity: inc.quantity,
        unitCost: inc.unitCost,
        totalCost: itemTotal,
        expirationDate: inc.expirationDate
      };
    });

    const newIncoming: IncomingRecord = {
      id: `ING-${new Date().getFullYear()}-${String(incomings.length + 1).padStart(3, '0')}`,
      date: new Date().toLocaleDateString(),
      supplier: incomingSupplier,
      invoiceNumber: incomingInvoice,
      items: incomingRecordItems,
      totalCost
    };

    try {
      const batch = writeBatch(db);
      
      incomingItems.forEach(inc => {
        const itemIndex = inventory.findIndex(i => i.id === inc.item.id);
        if (itemIndex >= 0) {
          const item = { ...inventory[itemIndex] };
          if (item.hasSizes && inc.size) {
            const currentStock = item.stock as Partial<Record<Size, number>>;
            item.stock = {
              ...currentStock,
              [inc.size]: (currentStock[inc.size] || 0) + inc.quantity
            };
          } else {
            item.stock = (item.stock as number) + inc.quantity;
          }
          item.unitCost = inc.unitCost;
          item.lastMovementDate = new Date().toISOString().split('T')[0];
          if (inc.expirationDate) {
            item.expirationDate = inc.expirationDate;
          }
          
          const docRef = doc(db, 'epp_inventory', item.id);
          batch.update(docRef, {
            stock: item.stock,
            unitCost: item.unitCost,
            lastMovementDate: item.lastMovementDate,
            expirationDate: item.expirationDate || null
          });
        }
      });

      await batch.commit();
      
      setIncomings([newIncoming, ...incomings]);
      setIsIncomingModalOpen(false);
      setIncomingSupplier('');
      setIncomingInvoice('');
      setIncomingItems([]);
      setIncomingExpirationDate('');
      alert('Ingreso registrado y stock actualizado exitosamente.');
    } catch (error) {
      console.error("Error saving incoming:", error);
      alert("Hubo un error al registrar el ingreso.");
    }
  };

  const handleSubmitDelivery = async () => {
    if (!selectedEmployee) return alert('Selecciona un empleado.');
    if (deliveryItems.length === 0) return alert('Agrega al menos un EPP a la entrega.');
    if (sigCanvas.current?.isEmpty()) return alert('La firma es obligatoria.');

    const signatureUrl = sigCanvas.current?.getCanvas().toDataURL('image/png') || '';
    const requiresActa = deliveryItems.some(d => d.item.type === 'dotacion');
    const actaNumber = requiresActa ? `ACT-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}` : undefined;

    let totalDeliveryCost = 0;

    try {
      const batch = writeBatch(db);

      deliveryItems.forEach(deliveryItem => {
        const invItem = inventory.find(i => i.id === deliveryItem.item.id);
        if (invItem) {
          let newStock = invItem.stock;
          if (!invItem.hasSizes) {
            newStock = (invItem.stock as number) - deliveryItem.quantity;
          } else {
            const sizes = { ...(invItem.stock as Partial<Record<Size, number>>) };
            if (deliveryItem.size && sizes[deliveryItem.size]) {
              sizes[deliveryItem.size]! -= deliveryItem.quantity;
            }
            newStock = sizes;
          }
          
          const docRef = doc(db, 'epp_inventory', invItem.id);
          batch.update(docRef, { 
            stock: newStock, 
            lastMovementDate: new Date().toISOString().split('T')[0] 
          });
        }
      });

      await batch.commit();

      // Create record
      const newRecord: DeliveryRecord = {
        id: `ENT-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
        date: new Date().toISOString().split('T')[0],
        employee: selectedEmployee,
        items: deliveryItems.map(d => {
          const unitCost = d.item.unitCost || 0;
          const totalCost = unitCost * d.quantity;
          totalDeliveryCost += totalCost;
          
          let nextReplacementDate = undefined;
          if (d.item.lifespanMonths) {
            const date = new Date();
            date.setMonth(date.getMonth() + d.item.lifespanMonths);
            nextReplacementDate = date.toISOString().split('T')[0];
          }

          return {
            name: d.item.name,
            size: d.size,
            quantity: d.quantity,
            type: d.item.type,
            unitCost,
            totalCost,
            nextReplacementDate
          };
        }),
        signatureUrl,
        delivererName: profile?.name || 'Sistema',
        delivererSignatureUrl: profile?.signatureUrl || '',
        requiresActa,
        actaNumber,
        totalCost: totalDeliveryCost
      };

      setDeliveries([newRecord, ...deliveries]);
      
      // Reset form
      setSelectedEmployee('');
      setDeliveryItems([]);
      sigCanvas.current?.clear();
      alert(requiresActa ? `Entrega registrada exitosamente. Se ha generado el Acta ${actaNumber}.` : 'Entrega registrada exitosamente.');
      setActiveTab('reportes');
    } catch (error) {
      console.error("Error submitting delivery:", error);
      alert("Hubo un error al registrar la entrega.");
    }
  };

  const getMovementsReport = () => {
    const allMovements: any[] = [];
    
    deliveries.forEach(d => {
      if ((!movementsStartDate || d.date >= movementsStartDate) && (!movementsEndDate || d.date <= movementsEndDate)) {
        d.items.forEach(item => {
          allMovements.push({
            date: d.date,
            type: 'Salida (Entrega)',
            reference: d.id,
            personOrSupplier: d.employee,
            itemName: item.name,
            size: item.size || 'N/A',
            quantity: item.quantity,
            unitCost: item.unitCost || 0,
            totalCost: item.totalCost || 0
          });
        });
      }
    });

    incomings.forEach(inc => {
      if ((!movementsStartDate || inc.date >= movementsStartDate) && (!movementsEndDate || inc.date <= movementsEndDate)) {
        inc.items.forEach(item => {
          allMovements.push({
            date: inc.date,
            type: 'Entrada (Compra)',
            reference: inc.id,
            personOrSupplier: inc.supplier,
            itemName: item.name,
            size: item.size || 'N/A',
            quantity: item.quantity,
            unitCost: item.unitCost,
            totalCost: item.totalCost
          });
        });
      }
    });

    allMovements.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return allMovements;
  };

  const exportToExcel = () => {
    const data = getMovementsReport();
    if (data.length === 0) {
      alert('No hay datos para exportar en el rango seleccionado.');
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(data.map(row => ({
      'Fecha': row.date,
      'Tipo de Movimiento': row.type,
      'Referencia': row.reference,
      'Empleado / Proveedor': row.personOrSupplier,
      'Elemento': row.itemName,
      'Talla': row.size,
      'Cantidad': row.quantity,
      'Costo Unitario': row.unitCost,
      'Costo Total': row.totalCost
    })));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Movimientos EPP');
    
    XLSX.writeFile(workbook, `Reporte_Movimientos_EPP_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleExportDeliveries = () => {
    const filtered = deliveries.filter(d => 
      (!deliveryStartDate || d.date >= deliveryStartDate) && 
      (!deliveryEndDate || d.date <= deliveryEndDate)
    );

    if (filtered.length === 0) {
      alert('No hay entregas en el rango de fechas seleccionado.');
      return;
    }

    const data = filtered.flatMap(d => d.items.map(item => ({
      'ID Entrega': d.id,
      'Fecha': d.date,
      'Empleado': d.employee,
      'Elemento': item.name,
      'Talla': item.size || 'N/A',
      'Cantidad': item.quantity,
      'Tipo': item.type === 'dotacion' ? 'Dotación' : 'Consumible',
      'Costo Unitario': item.unitCost,
      'Costo Total': item.totalCost,
      'Entregado Por': d.delivererName
    })));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Entregas Mensuales');
    XLSX.writeFile(workbook, `Reporte_Mensual_Entregas_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const hasDotacionItems = deliveryItems.some(d => d.item.type === 'dotacion');

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Control de EPPs</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Gestión de inventario, entregas y reportes de Elementos de Protección Personal.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 rounded-xl bg-zinc-100 p-1">
        <button
          onClick={() => setActiveTab('inventario')}
          className={cn(
            "w-full rounded-lg py-2.5 text-sm font-medium leading-5 transition-all flex items-center justify-center gap-2",
            activeTab === 'inventario'
              ? "bg-white text-indigo-700 shadow"
              : "text-zinc-600 hover:bg-white/[0.12] hover:text-zinc-900"
          )}
        >
          <Package className="w-4 h-4" /> Inventario
        </button>
        <button
          onClick={() => setActiveTab('entregas')}
          className={cn(
            "w-full rounded-lg py-2.5 text-sm font-medium leading-5 transition-all flex items-center justify-center gap-2",
            activeTab === 'entregas'
              ? "bg-white text-indigo-700 shadow"
              : "text-zinc-600 hover:bg-white/[0.12] hover:text-zinc-900"
          )}
        >
          <ClipboardSignature className="w-4 h-4" /> Registrar Entrega
        </button>
        <button
          onClick={() => setActiveTab('reportes')}
          className={cn(
            "w-full rounded-lg py-2.5 text-sm font-medium leading-5 transition-all flex items-center justify-center gap-2",
            activeTab === 'reportes'
              ? "bg-white text-indigo-700 shadow"
              : "text-zinc-600 hover:bg-white/[0.12] hover:text-zinc-900"
          )}
        >
          <FileText className="w-4 h-4" /> Reportes
        </button>
      </div>

      {/* Tab Content: Inventario */}
      {activeTab === 'inventario' && (
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-zinc-50/50">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Buscar EPP..."
                className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 pl-10 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button 
                onClick={() => setIsIncomingModalOpen(true)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-transparent bg-indigo-600 hover:bg-indigo-700 text-white h-10 px-4 py-2 flex-1 sm:flex-none"
              >
                <Plus className="w-4 h-4 mr-2" />
                Registrar Ingreso
              </button>
              <button 
                onClick={handleOpenCounting}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-10 px-4 py-2 flex-1 sm:flex-none"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Realizar Conteo
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Elemento</th>
                  <th className="px-6 py-3 font-medium">Tipo</th>
                  <th className="px-6 py-3 font-medium">Stock Total</th>
                  <th className="px-6 py-3 font-medium text-right">Costo Unitario</th>
                  <th className="px-6 py-3 font-medium text-center">Último Movimiento</th>
                  <th className="px-6 py-3 font-medium text-center">Vencimiento</th>
                  <th className="px-6 py-3 font-medium">Detalle (Tallas)</th>
                  <th className="px-6 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {inventory.filter(i => (i.name || '').toLowerCase().includes((search || '').toLowerCase())).map((item) => {
                  const lowStock = isLowStock(item);
                  
                  // Calcular días desde el último movimiento
                  let daysSinceMovement = null;
                  if (item.lastMovementDate) {
                    const lastDate = new Date(item.lastMovementDate);
                    const todayDate = new Date();
                    const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
                    daysSinceMovement = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                  }

                  // Calcular estado de vencimiento
                  let expirationStatus: 'ok' | 'warning' | 'expired' | null = null;
                  let daysToExpiration = null;
                  if (item.expirationDate) {
                    const expDate = new Date(item.expirationDate);
                    const todayDate = new Date();
                    todayDate.setHours(0, 0, 0, 0);
                    const diffTime = expDate.getTime() - todayDate.getTime();
                    daysToExpiration = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    
                    if (daysToExpiration < 0) {
                      expirationStatus = 'expired';
                    } else if (daysToExpiration <= 30) {
                      expirationStatus = 'warning';
                    } else {
                      expirationStatus = 'ok';
                    }
                  }

                  return (
                    <tr key={item.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-zinc-900">{item.name}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "inline-flex items-center px-2 py-1 rounded text-xs font-medium",
                          item.type === 'dotacion' ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-zinc-100 text-zinc-700 border border-zinc-200"
                        )}>
                          {item.type === 'dotacion' ? 'Dotación (Acta)' : 'Consumible'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-900 font-semibold">{getTotalStock(item)}</td>
                      <td className="px-6 py-4 text-right text-zinc-600">${(item.unitCost || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-center">
                        {item.lastMovementDate ? (
                          <div className="flex flex-col items-center">
                            <span className="text-zinc-900">{item.lastMovementDate}</span>
                            <span className={cn(
                              "text-[10px] px-1.5 py-0.5 rounded mt-1",
                              daysSinceMovement !== null && daysSinceMovement > 90 ? "bg-orange-100 text-orange-800" : "bg-zinc-100 text-zinc-600"
                            )}>
                              {daysSinceMovement === 0 ? 'Hoy' : `Hace ${daysSinceMovement} días`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-zinc-400 italic">Sin registro</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {item.expirationDate ? (
                          <div className="flex flex-col items-center">
                            <span className={cn(
                              "text-sm font-medium",
                              expirationStatus === 'expired' ? "text-red-600" :
                              expirationStatus === 'warning' ? "text-orange-600" : "text-zinc-900"
                            )}>
                              {item.expirationDate}
                            </span>
                            <span className={cn(
                              "text-[10px] px-1.5 py-0.5 rounded mt-1 font-medium",
                              expirationStatus === 'expired' ? "bg-red-100 text-red-800" :
                              expirationStatus === 'warning' ? "bg-orange-100 text-orange-800" : "bg-emerald-100 text-emerald-800"
                            )}>
                              {expirationStatus === 'expired' ? 'Vencido' :
                               expirationStatus === 'warning' ? `Vence en ${daysToExpiration} días` : 'Vigente'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-zinc-400 italic">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-zinc-600">
                        {item.hasSizes ? (
                          <div className="flex flex-wrap gap-1">
                            {Object.entries(item.stock as Partial<Record<Size, number>>).map(([size, qty]) => (
                              <span key={size} className={cn("text-xs px-2 py-1 rounded-md border", (qty || 0) <= 2 ? "bg-red-50 border-red-200 text-red-700" : "bg-zinc-100 border-zinc-200")}>
                                {size}: {qty}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-400 italic">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {lowStock ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <AlertTriangle className="w-3 h-3 mr-1" /> Bajo Inventario
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Stock Óptimo
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Entregas */}
      {activeTab === 'entregas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulario */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6 space-y-6">
            <h2 className="text-lg font-semibold text-zinc-900 border-b border-zinc-100 pb-2">Nueva Entrega</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Empleado</label>
                <select 
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                >
                  <option value="">Seleccione un empleado...</option>
                  {employees.map(emp => <option key={emp} value={emp}>{emp}</option>)}
                </select>
              </div>

              <div className="p-4 bg-zinc-50 rounded-lg border border-zinc-200 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-medium text-zinc-900">Agregar EPP</h3>
                  <span className="text-xs text-zinc-500">Puedes agregar varios artículos</span>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Elemento</label>
                  <select 
                    className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    value={selectedEPPId}
                    onChange={(e) => {
                      setSelectedEPPId(e.target.value);
                      setSelectedSize('');
                    }}
                  >
                    <option value="">Seleccione un elemento...</option>
                    {inventory.map(item => (
                      <option key={item.id} value={item.id} disabled={getTotalStock(item) === 0}>
                        {item.name} ({getTotalStock(item)} disp.) - {item.type === 'dotacion' ? 'Dotación' : 'Consumible'}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedEPPId && inventory.find(i => i.id === selectedEPPId)?.hasSizes && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Talla</label>
                    <select 
                      className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      value={selectedSize}
                      onChange={(e) => setSelectedSize(e.target.value as Size)}
                    >
                      <option value="">Seleccione talla...</option>
                      {Object.entries(inventory.find(i => i.id === selectedEPPId)?.stock as Partial<Record<Size, number>> || {}).map(([size, qty]) => (
                        <option key={size} value={size} disabled={(qty || 0) === 0}>
                          {size} ({qty} disp.)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex gap-4 items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Cantidad</label>
                    <input 
                      type="number" 
                      min="1"
                      className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      value={deliveryQuantity}
                      onChange={(e) => setDeliveryQuantity(parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <button 
                    onClick={handleAddItemToDelivery}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 h-9 px-4 py-2"
                  >
                    <Plus className="w-4 h-4 mr-2" /> Agregar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Resumen y Firma */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6 flex flex-col">
            <h2 className="text-lg font-semibold text-zinc-900 border-b border-zinc-100 pb-2 mb-4">Resumen de Entrega</h2>
            
            <div className="flex-1 overflow-y-auto mb-4">
              {deliveryItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 space-y-2 py-8">
                  <Package className="w-8 h-8 opacity-20" />
                  <p className="text-sm">No hay elementos agregados</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {deliveryItems.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between p-3 bg-zinc-50 rounded-lg border border-zinc-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-zinc-900">{item.item.name}</p>
                          {item.item.type === 'dotacion' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800">Dotación</span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Cant: {item.quantity} {item.size && `| Talla: ${item.size}`}
                        </p>
                      </div>
                      <button 
                        onClick={() => handleRemoveItem(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {hasDotacionItems && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800">
                  <strong>Atención:</strong> Esta entrega incluye elementos de dotación (cascos, botas, overoles). Se generará automáticamente un <strong>Acta de Entrega</strong> formal al confirmar.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700">Firma del Empleado</label>
              <div className="border border-zinc-300 rounded-lg bg-zinc-50 overflow-hidden">
                <SignatureCanvas 
                  ref={sigCanvas}
                  canvasProps={{ className: 'w-full h-32 cursor-crosshair' }}
                  backgroundColor="rgb(250, 250, 250)"
                />
              </div>
              <div className="flex justify-end">
                <button 
                  onClick={() => sigCanvas.current?.clear()}
                  className="text-xs text-zinc-500 hover:text-zinc-700 underline"
                >
                  Limpiar firma
                </button>
              </div>
            </div>

            <button 
              onClick={handleSubmitDelivery}
              className="mt-6 w-full inline-flex items-center justify-center rounded-md text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 h-11 px-4 py-2 shadow-sm transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" /> Confirmar Entrega
            </button>
          </div>
        </div>
      )}

      {/* Tab Content: Reportes */}
      {activeTab === 'reportes' && (
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex border-b border-zinc-200 bg-zinc-50/50">
            <button
              onClick={() => setReportTab('entregas')}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
                reportTab === 'entregas'
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              )}
            >
              Historial de Entregas
            </button>
            <button
              onClick={() => setReportTab('auditorias')}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
                reportTab === 'auditorias'
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              )}
            >
              Auditorías de Conteo
            </button>
            <button
              onClick={() => setReportTab('ingresos')}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
                reportTab === 'ingresos'
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              )}
            >
              Ingresos de Material
            </button>
            <button
              onClick={() => setReportTab('renovaciones')}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
                reportTab === 'renovaciones'
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              )}
            >
              Próximas Renovaciones
            </button>
            <button
              onClick={() => setReportTab('movimientos')}
              className={cn(
                "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
                reportTab === 'movimientos'
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              )}
            >
              Movimientos y Costos
            </button>
          </div>

          {reportTab === 'entregas' && (
            <>
              <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
                <h2 className="text-lg font-semibold text-zinc-900">Entregas Registradas</h2>
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-zinc-600">Desde:</label>
                    <input 
                      type="date" 
                      className="h-9 rounded-md border border-zinc-300 px-3 py-1 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={deliveryStartDate}
                      onChange={(e) => setDeliveryStartDate(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-zinc-600">Hasta:</label>
                    <input 
                      type="date" 
                      className="h-9 rounded-md border border-zinc-300 px-3 py-1 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={deliveryEndDate}
                      onChange={(e) => setDeliveryEndDate(e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={handleExportDeliveries}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-9 px-4 py-2 w-full sm:w-auto"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Reporte Mensual
                  </button>
                </div>
              </div>

              {deliveries.length === 0 ? (
                <div className="p-12 text-center text-zinc-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>No hay entregas registradas recientemente.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                      <tr>
                        <th className="px-6 py-3 font-medium">ID Entrega</th>
                        <th className="px-6 py-3 font-medium">Fecha</th>
                        <th className="px-6 py-3 font-medium">Empleado</th>
                        <th className="px-6 py-3 font-medium">Elementos Entregados</th>
                        <th className="px-6 py-3 font-medium text-right">Costo Total</th>
                        <th className="px-6 py-3 font-medium text-center">Responsable</th>
                        <th className="px-6 py-3 font-medium text-center">Firma Recibe</th>
                        <th className="px-6 py-3 font-medium text-center">Documento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {deliveries.map((record) => (
                        <tr key={record.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-zinc-900">
                            {record.id}
                          </td>
                          <td className="px-6 py-4 text-zinc-600">{record.date}</td>
                          <td className="px-6 py-4 font-medium text-zinc-900">{record.employee}</td>
                          <td className="px-6 py-4 text-zinc-600">
                            <ul className="list-disc list-inside space-y-1">
                              {record.items.map((item, idx) => (
                                <li key={idx}>
                                  {item.quantity}x {item.name} {item.size && `(Talla: ${item.size})`}
                                  {item.type === 'dotacion' && <span className="ml-2 text-[10px] bg-zinc-200 px-1.5 py-0.5 rounded text-zinc-600">Dotación</span>}
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-6 py-4 text-right font-medium text-zinc-900">
                            ${(record.totalCost || 0).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-center text-xs text-zinc-600">
                            {record.delivererName}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <img src={record.signatureUrl} alt="Firma" className="h-8 mx-auto object-contain bg-white border border-zinc-200 rounded px-1" />
                          </td>
                          <td className="px-6 py-4 text-center">
                            {record.requiresActa ? (
                              <button 
                                onClick={() => setSelectedActa(record)}
                                className="inline-flex items-center justify-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded px-3 py-1.5 transition-colors"
                              >
                                <FileBadge className="w-3.5 h-3.5" />
                                Ver {record.actaNumber}
                              </button>
                            ) : (
                              <span className="text-xs text-zinc-400 italic">Registro Simple</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {reportTab === 'auditorias' && (
            <>
              <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
                <h2 className="text-lg font-semibold text-zinc-900">Auditorías de Inventario</h2>
              </div>

              {audits.length === 0 ? (
                <div className="p-12 text-center text-zinc-500">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>No hay auditorías registradas.</p>
                  <p className="text-sm mt-1">Realiza un conteo en la pestaña de Inventario para generar una.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                      <tr>
                        <th className="px-6 py-3 font-medium">ID Auditoría</th>
                        <th className="px-6 py-3 font-medium">Fecha</th>
                        <th className="px-6 py-3 font-medium">Diferencias Detectadas</th>
                        <th className="px-6 py-3 font-medium text-center">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {audits.map((audit) => (
                        <tr key={audit.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-zinc-900">{audit.id}</td>
                          <td className="px-6 py-4 text-zinc-600">{audit.date}</td>
                          <td className="px-6 py-4">
                            <span className={cn(
                              "inline-flex items-center px-2 py-1 rounded text-xs font-medium",
                              audit.totalDifferences > 0 ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"
                            )}>
                              {audit.totalDifferences > 0 ? `${audit.totalDifferences} diferencias` : "Sin diferencias"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button 
                              onClick={() => setSelectedAudit(audit)}
                              className="inline-flex items-center justify-center rounded text-xs font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 px-3 py-1.5"
                            >
                              <FileText className="w-3.5 h-3.5 mr-1.5" />
                              Ver Detalle
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {reportTab === 'ingresos' && (
            <>
              <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
                <h2 className="text-lg font-semibold text-zinc-900">Historial de Ingresos de Material</h2>
              </div>

              {incomings.length === 0 ? (
                <div className="p-12 text-center text-zinc-500">
                  <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>No hay ingresos registrados.</p>
                  <p className="text-sm mt-1">Registra un ingreso en la pestaña de Inventario.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                      <tr>
                        <th className="px-6 py-3 font-medium">ID Ingreso</th>
                        <th className="px-6 py-3 font-medium">Fecha</th>
                        <th className="px-6 py-3 font-medium">Proveedor</th>
                        <th className="px-6 py-3 font-medium">Factura</th>
                        <th className="px-6 py-3 font-medium text-right">Costo Total</th>
                        <th className="px-6 py-3 font-medium text-center">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {incomings.map((incoming) => (
                        <tr key={incoming.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-zinc-900">{incoming.id}</td>
                          <td className="px-6 py-4 text-zinc-600">{incoming.date}</td>
                          <td className="px-6 py-4 text-zinc-900">{incoming.supplier}</td>
                          <td className="px-6 py-4 text-zinc-600">{incoming.invoiceNumber}</td>
                          <td className="px-6 py-4 text-right font-medium text-zinc-900">
                            ${incoming.totalCost.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button 
                              onClick={() => setSelectedIncoming(incoming)}
                              className="inline-flex items-center justify-center rounded text-xs font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 px-3 py-1.5"
                            >
                              <FileText className="w-3.5 h-3.5 mr-1.5" />
                              Ver Detalle
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {reportTab === 'renovaciones' && (
            <>
              <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
                <h2 className="text-lg font-semibold text-zinc-900">Próximas Renovaciones de EPP</h2>
              </div>

              {(() => {
                const renewals = deliveries.flatMap(delivery => 
                  delivery.items
                    .filter(item => item.nextReplacementDate)
                    .map(item => ({
                      employee: delivery.employee,
                      itemName: item.name,
                      deliveryDate: delivery.date,
                      nextReplacementDate: item.nextReplacementDate!,
                    }))
                ).sort((a, b) => new Date(a.nextReplacementDate).getTime() - new Date(b.nextReplacementDate).getTime());

                if (renewals.length === 0) {
                  return (
                    <div className="p-12 text-center text-zinc-500">
                      <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p className="text-lg font-medium text-zinc-900 mb-1">No hay renovaciones programadas</p>
                      <p className="text-sm">Aún no se han entregado EPP con vida útil definida.</p>
                    </div>
                  );
                }

                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                        <tr>
                          <th className="px-6 py-3 font-medium">Empleado</th>
                          <th className="px-6 py-3 font-medium">Elemento</th>
                          <th className="px-6 py-3 font-medium">Fecha de Entrega</th>
                          <th className="px-6 py-3 font-medium">Fecha de Renovación</th>
                          <th className="px-6 py-3 font-medium">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {renewals.map((renewal, index) => {
                          const repDate = new Date(renewal.nextReplacementDate);
                          const todayDate = new Date();
                          todayDate.setHours(0, 0, 0, 0);
                          const diffTime = repDate.getTime() - todayDate.getTime();
                          const daysToReplacement = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                          
                          let status: 'ok' | 'warning' | 'expired' = 'ok';
                          if (daysToReplacement < 0) status = 'expired';
                          else if (daysToReplacement <= 30) status = 'warning';

                          return (
                            <tr key={index} className="hover:bg-zinc-50">
                              <td className="px-6 py-4 font-medium text-zinc-900">{renewal.employee}</td>
                              <td className="px-6 py-4 text-zinc-600">{renewal.itemName}</td>
                              <td className="px-6 py-4 text-zinc-600">{renewal.deliveryDate}</td>
                              <td className="px-6 py-4 font-medium text-zinc-900">{renewal.nextReplacementDate}</td>
                              <td className="px-6 py-4">
                                <span className={cn(
                                  "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                                  status === 'expired' ? "bg-red-100 text-red-800" :
                                  status === 'warning' ? "bg-orange-100 text-orange-800" : "bg-emerald-100 text-emerald-800"
                                )}>
                                  {status === 'expired' ? 'Vencido' :
                                   status === 'warning' ? `Vence en ${daysToReplacement} días` : 'Vigente'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </>
          )}

          {reportTab === 'movimientos' && (
            <>
              <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
                <h2 className="text-lg font-semibold text-zinc-900">Reporte de Movimientos y Costos</h2>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-zinc-600">Desde:</label>
                    <input 
                      type="date" 
                      className="h-9 rounded-md border border-zinc-300 px-3 py-1 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={movementsStartDate}
                      onChange={(e) => setMovementsStartDate(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-zinc-600">Hasta:</label>
                    <input 
                      type="date" 
                      className="h-9 rounded-md border border-zinc-300 px-3 py-1 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={movementsEndDate}
                      onChange={(e) => setMovementsEndDate(e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={exportToExcel}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-transparent bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-4 py-2"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Excel
                  </button>
                </div>
              </div>

              {(() => {
                const reportData = getMovementsReport();
                
                if (reportData.length === 0) {
                  return (
                    <div className="p-12 text-center text-zinc-500">
                      <BarChart2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p className="text-lg font-medium text-zinc-900 mb-1">No hay movimientos</p>
                      <p className="text-sm">No se encontraron registros en el rango de fechas seleccionado.</p>
                    </div>
                  );
                }

                // Prepare chart data (aggregate by date)
                const chartDataMap = new Map<string, { date: string; entradas: number; salidas: number }>();
                reportData.forEach(item => {
                  if (!chartDataMap.has(item.date)) {
                    chartDataMap.set(item.date, { date: item.date, entradas: 0, salidas: 0 });
                  }
                  const data = chartDataMap.get(item.date)!;
                  if (item.type.includes('Entrada')) {
                    data.entradas += item.totalCost;
                  } else {
                    data.salidas += item.totalCost;
                  }
                });
                const chartData = Array.from(chartDataMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

                const totalEntradas = reportData.filter(i => i.type.includes('Entrada')).reduce((acc, curr) => acc + curr.totalCost, 0);
                const totalSalidas = reportData.filter(i => i.type.includes('Salida')).reduce((acc, curr) => acc + curr.totalCost, 0);

                return (
                  <div className="p-4 space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-emerald-800 mb-1">Total Entradas (Compras)</p>
                          <h3 className="text-2xl font-bold text-emerald-900">${totalEntradas.toLocaleString()}</h3>
                        </div>
                        <div className="bg-emerald-100 p-3 rounded-full">
                          <Package className="w-6 h-6 text-emerald-600" />
                        </div>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-blue-800 mb-1">Total Salidas (Entregas)</p>
                          <h3 className="text-2xl font-bold text-blue-900">${totalSalidas.toLocaleString()}</h3>
                        </div>
                        <div className="bg-blue-100 p-3 rounded-full">
                          <Users className="w-6 h-6 text-blue-600" />
                        </div>
                      </div>
                    </div>

                    {/* Chart */}
                    <div className="bg-white border border-zinc-200 rounded-xl p-4 h-80">
                      <h3 className="text-sm font-semibold text-zinc-900 mb-4">Costos de Movimientos por Fecha</h3>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#71717a' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#71717a' }} tickFormatter={(value) => `$${value.toLocaleString()}`} />
                          <Tooltip 
                            formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                            contentStyle={{ borderRadius: '8px', border: '1px solid #e4e4e7', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Bar dataKey="entradas" name="Entradas (Compras)" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={50} />
                          <Bar dataKey="salidas" name="Salidas (Entregas)" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={50} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Table */}
                    <div className="border border-zinc-200 rounded-xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                            <tr>
                              <th className="px-4 py-3 font-medium">Fecha</th>
                              <th className="px-4 py-3 font-medium">Tipo</th>
                              <th className="px-4 py-3 font-medium">Referencia</th>
                              <th className="px-4 py-3 font-medium">Empleado/Proveedor</th>
                              <th className="px-4 py-3 font-medium">Elemento</th>
                              <th className="px-4 py-3 font-medium text-center">Cant.</th>
                              <th className="px-4 py-3 font-medium text-right">Costo Unit.</th>
                              <th className="px-4 py-3 font-medium text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {reportData.map((row, idx) => (
                              <tr key={idx} className="hover:bg-zinc-50">
                                <td className="px-4 py-3 text-zinc-600">{row.date}</td>
                                <td className="px-4 py-3">
                                  <span className={cn(
                                    "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                    row.type.includes('Entrada') ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                                  )}>
                                    {row.type}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-zinc-600">{row.reference}</td>
                                <td className="px-4 py-3 font-medium text-zinc-900">{row.personOrSupplier}</td>
                                <td className="px-4 py-3 text-zinc-600">{row.itemName} {row.size !== 'N/A' && `(${row.size})`}</td>
                                <td className="px-4 py-3 text-center font-medium">{row.quantity}</td>
                                <td className="px-4 py-3 text-right text-zinc-600">${row.unitCost.toLocaleString()}</td>
                                <td className="px-4 py-3 text-right font-medium text-zinc-900">${row.totalCost.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {/* Modal Acta de Entrega */}
      {selectedActa && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4 sm:p-6">
          <style>{`
            @media print {
              body * { visibility: hidden; }
              #print-section, #print-section * { visibility: visible; }
              #print-section { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0; box-shadow: none; }
              .no-print { display: none !important; }
            }
          `}</style>
          <div id="print-section" className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-zinc-200 no-print">
              <h3 className="text-lg font-semibold text-zinc-900">Acta de Entrega</h3>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-9 px-3">
                  <Printer className="w-4 h-4 mr-2" /> Imprimir
                </button>
                <button onClick={() => setSelectedActa(null)} className="text-zinc-400 hover:text-zinc-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-8 sm:p-12 space-y-8 text-zinc-800">
              {/* Header Acta */}
              <div className="flex items-center justify-between border-b border-zinc-300 pb-6">
                <div className="w-1/4 flex justify-start">
                  <Logo className="h-14" />
                </div>
                <div className="w-2/4 text-center space-y-1">
                  <h1 className="text-xl font-bold text-zinc-900 uppercase tracking-wide">HQE SAS</h1>
                  <h2 className="text-sm font-semibold">ACTA DE ENTREGA DE DOTACIÓN Y EPP</h2>
                </div>
                <div className="w-1/4 text-right space-y-1">
                  <p className="text-sm font-medium text-zinc-900">N° {selectedActa.actaNumber}</p>
                  <p className="text-xs text-zinc-500">Versión: 01</p>
                </div>
              </div>
              
              {/* Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="font-semibold">Fecha de Entrega:</span> {selectedActa.date}</div>
                <div><span className="font-semibold">Empleado:</span> {selectedActa.employee}</div>
              </div>

              {/* Legal Text */}
              <div className="text-sm text-justify leading-relaxed">
                Por medio de la presente, el trabajador <strong>{selectedActa.employee}</strong> acepta haber recibido de la empresa HQE SAS los siguientes elementos de protección personal (EPP) y/o dotación, comprometiéndose a darles el uso adecuado, mantenerlos en buen estado y utilizarlos obligatoriamente durante el desarrollo de sus labores, de acuerdo con las normas de Seguridad y Salud en el Trabajo.
              </div>

              {/* Table */}
              <table className="w-full text-sm text-left border border-zinc-300">
                <thead className="bg-zinc-100 border-b border-zinc-300">
                  <tr>
                    <th className="px-4 py-2 font-semibold border-r border-zinc-300">Cant.</th>
                    <th className="px-4 py-2 font-semibold border-r border-zinc-300">Descripción del Elemento</th>
                    <th className="px-4 py-2 font-semibold border-r border-zinc-300 text-center">Talla</th>
                    <th className="px-4 py-2 font-semibold">Tipo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-300">
                  {selectedActa.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 border-r border-zinc-300 text-center">{item.quantity}</td>
                      <td className="px-4 py-2 border-r border-zinc-300">{item.name}</td>
                      <td className="px-4 py-2 border-r border-zinc-300 text-center">{item.size || 'N/A'}</td>
                      <td className="px-4 py-2">{item.type === 'dotacion' ? 'Dotación' : 'Consumible'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Signatures Dual */}
              <div className="pt-12 grid grid-cols-2 gap-12">
                <div className="space-y-4 text-center">
                  <div className="h-32 flex items-end justify-center border-b border-zinc-400 pb-2">
                    <img src={selectedActa.signatureUrl} alt="Firma Empleado" className="max-h-24 object-contain" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-sm tracking-tight">{selectedActa.employee}</p>
                    <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Recibe (Colaborador)</p>
                  </div>
                </div>
                <div className="space-y-4 text-center">
                  <div className="h-32 flex items-end justify-center border-b border-zinc-400 pb-2">
                    {selectedActa.delivererSignatureUrl ? (
                      <img src={selectedActa.delivererSignatureUrl} alt="Firma Responsable" className="max-h-24 object-contain" />
                    ) : (
                      <div className="text-zinc-300 italic text-xs mb-4">Firma no registrada</div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-sm tracking-tight">{selectedActa.delivererName}</p>
                    <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Entrega (Responsable HSEQ)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ingreso de Material */}
      {isIncomingModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 bg-zinc-50">
              <h3 className="font-semibold text-zinc-900">Registrar Ingreso de Material</h3>
              <button 
                onClick={() => setIsIncomingModalOpen(false)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-9 w-9"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-4 sm:p-6 bg-white flex-1">
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Proveedor</label>
                    <input
                      type="text"
                      className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      placeholder="Nombre del proveedor"
                      value={incomingSupplier}
                      onChange={(e) => setIncomingSupplier(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Número de Factura</label>
                    <input
                      type="text"
                      className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      placeholder="Ej. FAC-2023-001"
                      value={incomingInvoice}
                      onChange={(e) => setIncomingInvoice(e.target.value)}
                    />
                  </div>
                </div>

                <div className="border border-zinc-200 rounded-lg p-4 bg-zinc-50/50">
                  <h4 className="font-medium text-zinc-900 mb-4">Agregar Elementos</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Elemento</label>
                      <select
                        className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                        value={incomingSelectedItem}
                        onChange={(e) => {
                          setIncomingSelectedItem(e.target.value);
                          setIncomingSelectedSize('');
                        }}
                      >
                        <option value="">Seleccionar...</option>
                        {inventory.map(item => (
                          <option key={item.id} value={item.id}>{item.name}</option>
                        ))}
                      </select>
                    </div>
                    
                    {incomingSelectedItem && inventory.find(i => i.id === incomingSelectedItem)?.hasSizes ? (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-700 mb-1">Talla</label>
                        <select
                          className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={incomingSelectedSize}
                          onChange={(e) => setIncomingSelectedSize(e.target.value as Size)}
                        >
                          <option value="">Talla...</option>
                          {['S', 'M', 'L', 'XL', 'XXL', '38', '39', '40', '41', '42', '43', '44'].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="sm:col-span-2"></div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Cantidad</label>
                      <input
                        type="number"
                        min="1"
                        className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                        value={incomingQuantity}
                        onChange={(e) => setIncomingQuantity(parseInt(e.target.value) || 1)}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Costo Unitario</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                        <input
                          type="number"
                          min="0"
                          className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 pl-7 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={incomingUnitCost}
                          onChange={(e) => setIncomingUnitCost(parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Vencimiento (Opcional)</label>
                      <input
                        type="date"
                        className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                        value={incomingExpirationDate}
                        onChange={(e) => setIncomingExpirationDate(e.target.value)}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <button
                        onClick={handleAddIncomingItem}
                        disabled={!incomingSelectedItem}
                        className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Agregar
                      </button>
                    </div>
                  </div>
                </div>

                {incomingItems.length > 0 && (
                  <div>
                    <h4 className="font-medium text-zinc-900 mb-3">Resumen de Ingreso</h4>
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                          <tr>
                            <th className="px-4 py-3 font-medium">Elemento</th>
                            <th className="px-4 py-3 font-medium text-center">Cantidad</th>
                            <th className="px-4 py-3 font-medium text-right">Costo Unit.</th>
                            <th className="px-4 py-3 font-medium text-right">Total</th>
                            <th className="px-4 py-3 font-medium text-center"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {incomingItems.map((inc, idx) => (
                            <tr key={idx} className="hover:bg-zinc-50">
                              <td className="px-4 py-3 font-medium text-zinc-900">
                                {inc.item.name} {inc.size && <span className="text-zinc-500 font-normal">(Talla: {inc.size})</span>}
                              </td>
                              <td className="px-4 py-3 text-center text-zinc-600">{inc.quantity}</td>
                              <td className="px-4 py-3 text-right text-zinc-600">${inc.unitCost.toLocaleString()}</td>
                              <td className="px-4 py-3 text-right font-medium text-zinc-900">${(inc.quantity * inc.unitCost).toLocaleString()}</td>
                              <td className="px-4 py-3 text-center">
                                <button 
                                  onClick={() => handleRemoveIncomingItem(idx)}
                                  className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-zinc-50 border-t border-zinc-200">
                          <tr>
                            <td colSpan={3} className="px-4 py-3 text-right font-semibold text-zinc-900">Costo Total del Ingreso:</td>
                            <td className="px-4 py-3 text-right font-bold text-indigo-700">
                              ${incomingItems.reduce((acc, curr) => acc + (curr.quantity * curr.unitCost), 0).toLocaleString()}
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-4 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-3">
              <button 
                onClick={() => setIsIncomingModalOpen(false)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-10 px-4 py-2"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSaveIncoming}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-transparent bg-indigo-600 hover:bg-indigo-700 text-white h-10 px-4 py-2"
              >
                Guardar Ingreso
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detalle Ingreso */}
      {selectedIncoming && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 bg-zinc-50">
              <h3 className="font-semibold text-zinc-900">Detalle de Ingreso: {selectedIncoming.id}</h3>
              <button 
                onClick={() => setSelectedIncoming(null)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-9 w-9"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-4 sm:p-6 bg-white flex-1">
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-zinc-50 p-4 rounded-lg border border-zinc-200">
                  <div><span className="block text-zinc-500 text-xs mb-1">Fecha</span> <span className="font-medium">{selectedIncoming.date}</span></div>
                  <div><span className="block text-zinc-500 text-xs mb-1">Proveedor</span> <span className="font-medium">{selectedIncoming.supplier}</span></div>
                  <div><span className="block text-zinc-500 text-xs mb-1">Factura</span> <span className="font-medium">{selectedIncoming.invoiceNumber}</span></div>
                  <div><span className="block text-zinc-500 text-xs mb-1">Costo Total</span> <span className="font-bold text-indigo-700">${selectedIncoming.totalCost.toLocaleString()}</span></div>
                </div>

                <div>
                  <h4 className="font-medium text-zinc-900 mb-3">Elementos Ingresados</h4>
                  <div className="border border-zinc-200 rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                        <tr>
                          <th className="px-4 py-3 font-medium">Elemento</th>
                          <th className="px-4 py-3 font-medium text-center">Cantidad</th>
                          <th className="px-4 py-3 font-medium text-right">Costo Unit.</th>
                          <th className="px-4 py-3 font-medium text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {selectedIncoming.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-zinc-50">
                            <td className="px-4 py-3 font-medium text-zinc-900">
                              {item.name} {item.size && <span className="text-zinc-500 font-normal">(Talla: {item.size})</span>}
                            </td>
                            <td className="px-4 py-3 text-center text-zinc-600">{item.quantity}</td>
                            <td className="px-4 py-3 text-right text-zinc-600">${item.unitCost.toLocaleString()}</td>
                            <td className="px-4 py-3 text-right font-medium text-zinc-900">${item.totalCost.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Auditoria */}
      {selectedAudit && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 bg-zinc-50">
              <h3 className="font-semibold text-zinc-900">Detalle de Auditoría: {selectedAudit.id}</h3>
              <button 
                onClick={() => setSelectedAudit(null)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-9 w-9"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-4 sm:p-6 bg-white flex-1">
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="font-semibold">Fecha de Auditoría:</span> {selectedAudit.date}</div>
                  <div><span className="font-semibold">Total Diferencias:</span> {selectedAudit.totalDifferences}</div>
                </div>

                <div>
                  <h4 className="font-medium text-zinc-900 mb-3">Elementos con Diferencias</h4>
                  {selectedAudit.differences.length === 0 ? (
                    <p className="text-sm text-zinc-500">No se encontraron diferencias en este conteo.</p>
                  ) : (
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                          <tr>
                            <th className="px-4 py-3 font-medium">Elemento</th>
                            <th className="px-4 py-3 font-medium">Talla</th>
                            <th className="px-4 py-3 font-medium text-center">Stock Sistema</th>
                            <th className="px-4 py-3 font-medium text-center">Conteo Físico</th>
                            <th className="px-4 py-3 font-medium text-center">Diferencia</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {selectedAudit.differences.map((diff, idx) => (
                            <tr key={idx} className="hover:bg-zinc-50">
                              <td className="px-4 py-3 font-medium text-zinc-900">{diff.itemName}</td>
                              <td className="px-4 py-3 text-zinc-600">{diff.size || 'N/A'}</td>
                              <td className="px-4 py-3 text-center text-zinc-600">{diff.systemStock}</td>
                              <td className="px-4 py-3 text-center font-medium">{diff.physicalStock}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={cn(
                                  "inline-flex items-center px-2 py-1 rounded text-xs font-medium",
                                  diff.difference > 0 ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
                                )}>
                                  {diff.difference > 0 ? `+${diff.difference}` : diff.difference}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Realizar Conteo */}
      {isCountingModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 bg-zinc-50">
              <h3 className="font-semibold text-zinc-900">Conteo de Inventario Físico</h3>
              <button 
                onClick={() => setIsCountingModalOpen(false)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 h-9 w-9"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-4 sm:p-6 bg-white flex-1">
              <div className="space-y-4">
                <p className="text-sm text-zinc-600">
                  Actualiza las cantidades físicas de cada elemento. Al guardar, el inventario se actualizará con estos nuevos valores.
                </p>
                <div className="border border-zinc-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-zinc-500 uppercase bg-zinc-50 border-b border-zinc-200">
                      <tr>
                        <th className="px-4 py-3 font-medium">Elemento</th>
                        <th className="px-4 py-3 font-medium">Stock Actual (Sistema)</th>
                        <th className="px-4 py-3 font-medium">Nuevo Stock (Conteo)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {countData.map((item) => (
                        <tr key={item.id} className="hover:bg-zinc-50">
                          <td className="px-4 py-3 font-medium text-zinc-900">{item.name}</td>
                          <td className="px-4 py-3 text-zinc-600">
                            {item.hasSizes ? (
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(item.stock as Partial<Record<Size, number>>).map(([size, qty]) => (
                                  <span key={size} className="text-xs px-2 py-1 bg-zinc-100 rounded border border-zinc-200">
                                    {size}: {qty}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span>{item.stock as number}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {item.hasSizes ? (
                              <div className="flex flex-wrap gap-2">
                                {Object.entries(item.stock as Partial<Record<Size, number>>).map(([size, qty]) => (
                                  <div key={size} className="flex items-center gap-1">
                                    <span className="text-xs font-medium w-6">{size}</span>
                                    <input 
                                      type="number" 
                                      min="0"
                                      value={qty || 0}
                                      onChange={(e) => handleCountChange(item.id, parseInt(e.target.value) || 0, size as Size)}
                                      className="w-16 h-8 px-2 text-sm border border-zinc-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <input 
                                type="number" 
                                min="0"
                                value={item.stock as number}
                                onChange={(e) => handleCountChange(item.id, parseInt(e.target.value) || 0)}
                                className="w-24 h-8 px-2 text-sm border border-zinc-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                              />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-zinc-200 bg-zinc-50 flex justify-end gap-3">
              <button 
                onClick={() => setIsCountingModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSaveCounting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                Guardar Conteo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
