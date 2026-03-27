import { useState, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Plus, Search, X, Camera, Trash2, Printer, CheckCircle2, AlertTriangle, XCircle, FileText, Truck, Car, Download, Calendar, Filter } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Logo } from '../../components/Logo';

type CheckStatus = 'Bueno' | 'Malo' | 'N/A';
type VehicleType = 'Camioneta' | 'Tractocamión';

interface CheckItem {
  status: CheckStatus;
  observations: string;
}

interface DocumentCheck {
  valid: boolean;
  expirationDate: string;
  number?: string;
}

interface PreoperacionalRecord {
  id: string;
  date: string;
  vehicleType: VehicleType;
  equipment: string;
  operator: string;
  operatorLicense: string;
  mileage: string;
  nextOilChange: string;
  fuelLevel: string;
  checks: Record<string, CheckItem>;
  documents: {
    soat: DocumentCheck;
    tecnicoMecanica: DocumentCheck;
    seguros: DocumentCheck;
    tarjetaPropiedad: DocumentCheck;
    licencia: DocumentCheck;
  };
  photos: string[];
  diagram: string;
  signature: string;
  status: 'Aprobado' | 'Rechazado' | 'Aprobado con Observaciones';
}

const CHECK_CATEGORIES = {
  general: [
    { key: 'carroceria', label: 'Carrocería (Golpes, rayones, estado general)' },
    { key: 'vidrios', label: 'Vidrios y panorámico (Sin fisuras)' },
    { key: 'espejos', label: 'Espejos Retrovisores (Interiores y exteriores)' },
    { key: 'luces', label: 'Luces (Altas, Bajas, Direccionales, Freno, Reversa, Parqueo)' },
    { key: 'pito', label: 'Pito / Bocina / Alarma de Reversa' },
    { key: 'fluidos', label: 'Nivel de Fluidos (Aceite, Refrigerante, Frenos, Dirección, Limpiaparabrisas)' },
    { key: 'fugas', label: 'Ausencia de fugas (Goteos debajo del vehículo)' },
    { key: 'bateria', label: 'Batería (Bornes limpios y ajustados)' },
    { key: 'frenos', label: 'Frenos (Pedal y de estacionamiento)' },
    { key: 'direccion', label: 'Dirección (Juego, ruidos)' },
    { key: 'tablero', label: 'Indicadores del tablero (Testigos, relojes)' },
    { key: 'limpiaparabrisas', label: 'Limpiaparabrisas y Plumillas' },
    { key: 'cinturones', label: 'Cinturones de Seguridad (Estado y anclaje)' },
    { key: 'asientos', label: 'Estado de asientos y tapicería' },
    { key: 'botiquin', label: 'Botiquín de Primeros Auxilios (Dotación completa)' },
    { key: 'extintor', label: 'Extintor (Carga, vigencia y pasador)' },
    { key: 'herramientas', label: 'Kit de Carretera (Tacos, señales, herramienta, gato, cruceta)' },
  ],
  llantasCamioneta: [
    { key: 'llantas_delanteras', label: 'Llantas Delanteras (Labrado > 2mm, presión, sin cortes)' },
    { key: 'llantas_traseras', label: 'Llantas Traseras (Labrado > 2mm, presión, sin cortes)' },
    { key: 'llanta_repuesto', label: 'Llanta de Repuesto (Estado y presión)' },
    { key: 'pernos_camioneta', label: 'Pernos / Tuercas completos y ajustados' },
  ],
  llantasTractocamion: [
    { key: 'llantas_direccionales', label: 'Llantas Direccionales Cabina (2) (Labrado, presión)' },
    { key: 'llantas_traccion', label: 'Llantas de Tracción Cabina (4) (Labrado, presión)' },
    { key: 'llantas_remolque', label: 'Llantas del Remolque (8) (Labrado, presión)' },
    { key: 'llanta_repuesto_tracto', label: 'Llantas de Repuesto (Estado y presión)' },
    { key: 'pernos_tracto', label: 'Pernos / Tuercas completos y ajustados' },
  ],
  tractocamionExtras: [
    { key: 'quinta_rueda', label: 'Quinta Rueda (Engrase, pin de seguridad)' },
    { key: 'mangueras_aire', label: 'Mangueras de Aire (Gladhands, sin fugas)' },
    { key: 'conexiones_electricas', label: 'Conexiones Eléctricas al Remolque (Siete vías)' },
    { key: 'tanques_aire', label: 'Tanques de Aire (Drenaje de humedad)' },
    { key: 'frenos_aire', label: 'Sistema de Frenos de Aire (Presión, respuesta)' },
    { key: 'patas_remolque', label: 'Patas de Apoyo del Remolque (Funcionamiento)' },
    { key: 'suspension_neumatica', label: 'Suspensión Neumática (Bolsas de aire sin fugas)' },
    { key: 'chasis', label: 'Chasis (Sin fisuras visibles)' },
    { key: 'carpa_furgon', label: 'Estado de Carpa / Furgón / Contenedor' },
    { key: 'amarres', label: 'Sistemas de amarre (Eslingas, cadenas, raches)' },
  ]
};

const generateInitialChecks = (type: VehicleType) => {
  const checks: Record<string, CheckItem> = {};
  const categories = [
    ...CHECK_CATEGORIES.general,
    ...(type === 'Camioneta' ? CHECK_CATEGORIES.llantasCamioneta : []),
    ...(type === 'Tractocamión' ? CHECK_CATEGORIES.llantasTractocamion : []),
    ...(type === 'Tractocamión' ? CHECK_CATEGORIES.tractocamionExtras : [])
  ];
  
  categories.forEach(item => {
    checks[item.key] = { status: 'Bueno', observations: '' };
  });
  return checks;
};

const initialFormState = {
  vehicleType: 'Camioneta' as VehicleType,
  equipment: '',
  operator: '',
  operatorLicense: '',
  mileage: '',
  nextOilChange: '',
  fuelLevel: 'Medio',
  checks: generateInitialChecks('Camioneta'),
  documents: {
    soat: { valid: true, expirationDate: '' } as DocumentCheck,
    tecnicoMecanica: { valid: true, expirationDate: '' } as DocumentCheck,
    seguros: { valid: true, expirationDate: '' } as DocumentCheck,
    tarjetaPropiedad: { valid: true, expirationDate: '', number: '' } as DocumentCheck,
    licencia: { valid: true, expirationDate: '' } as DocumentCheck,
  },
  photos: [] as string[],
  diagram: '',
  signature: ''
};

export default function Preoperacional() {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingRecord, setViewingRecord] = useState<PreoperacionalRecord | null>(null);
  const [employees, setEmployees] = useState<{name: string, license: string, licenseExpiration: string}[]>([]);
  const [formData, setFormData] = useState(initialFormState);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  const diagramCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawingDiagram, setIsDrawingDiagram] = useState(false);
  const [activeTab, setActiveTab] = useState<'lista' | 'reporte'>('lista');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const drawVehicleBackground = (canvas: HTMLCanvasElement, type: VehicleType) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear and fill background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#f1f5f9';
    
    if (type === 'Camioneta') {
      // --- Front View ---
      ctx.save();
      ctx.translate(20, 20);
      // Tires
      ctx.fillRect(10, 100, 20, 40); ctx.strokeRect(10, 100, 20, 40);
      ctx.fillRect(120, 100, 20, 40); ctx.strokeRect(120, 100, 20, 40);
      
      // Body lower
      ctx.fillRect(20, 60, 110, 60); ctx.strokeRect(20, 60, 110, 60);
      
      // Cabin
      ctx.beginPath(); 
      ctx.moveTo(25, 60); 
      ctx.lineTo(40, 10); 
      ctx.lineTo(110, 10); 
      ctx.lineTo(125, 60); 
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      
      // Windshield
      ctx.beginPath(); 
      ctx.moveTo(35, 55); 
      ctx.lineTo(45, 20); 
      ctx.lineTo(105, 20); 
      ctx.lineTo(115, 55); 
      ctx.closePath();
      ctx.stroke();
      
      // Headlights
      ctx.strokeRect(30, 70, 25, 15); 
      ctx.strokeRect(95, 70, 25, 15);
      
      // Grille
      ctx.strokeRect(60, 70, 30, 25);
      
      // Bumper
      ctx.strokeRect(20, 100, 110, 15);

      // Mirrors
      ctx.strokeRect(5, 40, 15, 10);
      ctx.strokeRect(130, 40, 15, 10);
      
      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FRENTE', 75, 165);
      ctx.restore();

      // --- Rear View ---
      ctx.save();
      ctx.translate(190, 20);
      // Tires
      ctx.fillRect(10, 100, 20, 40); ctx.strokeRect(10, 100, 20, 40);
      ctx.fillRect(120, 100, 20, 40); ctx.strokeRect(120, 100, 20, 40);
      
      // Body lower
      ctx.fillRect(20, 60, 110, 60); ctx.strokeRect(20, 60, 110, 60);
      
      // Cabin
      ctx.beginPath(); 
      ctx.moveTo(25, 60); 
      ctx.lineTo(40, 10); 
      ctx.lineTo(110, 10); 
      ctx.lineTo(125, 60); 
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      
      // Rear window
      ctx.beginPath(); 
      ctx.moveTo(35, 55); 
      ctx.lineTo(45, 20); 
      ctx.lineTo(105, 20); 
      ctx.lineTo(115, 55); 
      ctx.closePath();
      ctx.stroke();
      
      // Taillights
      ctx.strokeRect(25, 70, 20, 30); 
      ctx.strokeRect(105, 70, 20, 30);
      
      // Tailgate handle
      ctx.strokeRect(65, 75, 20, 10);
      
      // Bumper
      ctx.strokeRect(20, 100, 110, 15);

      // Mirrors
      ctx.strokeRect(5, 40, 15, 10);
      ctx.strokeRect(130, 40, 15, 10);
      
      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ATRÁS', 75, 165);
      ctx.restore();

      // --- Top View ---
      ctx.save();
      ctx.translate(360, 10);
      // Tires
      ctx.fillRect(15, 30, 10, 30); ctx.strokeRect(15, 30, 10, 30);
      ctx.fillRect(125, 30, 10, 30); ctx.strokeRect(125, 30, 10, 30);
      ctx.fillRect(15, 190, 10, 30); ctx.strokeRect(15, 190, 10, 30);
      ctx.fillRect(125, 190, 10, 30); ctx.strokeRect(125, 190, 10, 30);
      
      // Body main
      ctx.fillRect(25, 10, 100, 240); ctx.strokeRect(25, 10, 100, 240);
      
      // Hood
      ctx.strokeRect(25, 10, 100, 60);
      
      // Cabin
      ctx.fillRect(20, 70, 110, 70); ctx.strokeRect(20, 70, 110, 70);
      
      // Windshield
      ctx.strokeRect(25, 75, 100, 20);
      // Roof
      ctx.strokeRect(30, 95, 90, 30);
      // Rear window
      ctx.strokeRect(25, 125, 100, 10);
      
      // Bed (Platón)
      ctx.strokeRect(30, 145, 90, 100);
      
      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ARRIBA', 75, 275);
      ctx.restore();

      // --- Left Side View ---
      ctx.save();
      ctx.translate(500, 20);
      
      // Body
      ctx.beginPath();
      ctx.moveTo(10, 80); // Front bottom
      ctx.lineTo(10, 50); // Front top
      ctx.lineTo(70, 45); // Hood
      ctx.lineTo(100, 10); // Windshield
      ctx.lineTo(170, 10); // Roof
      ctx.lineTo(170, 45); // Rear cabin
      ctx.lineTo(290, 45); // Bed top
      ctx.lineTo(290, 80); // Rear bottom
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Windows
      ctx.beginPath();
      ctx.moveTo(75, 45);
      ctx.lineTo(102, 15);
      ctx.lineTo(135, 15);
      ctx.lineTo(135, 45);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeRect(140, 15, 25, 30);

      // Tires
      ctx.fillStyle = '#f8fafc'; // to clear line behind
      ctx.beginPath(); ctx.arc(60, 80, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(240, 80, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      
      // Inner wheels
      ctx.beginPath(); ctx.arc(60, 80, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(240, 80, 12, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LADO IZQUIERDO', 150, 120);
      ctx.restore();

      // --- Right Side View ---
      ctx.save();
      ctx.translate(500, 160);
      
      // Body (mirrored)
      ctx.beginPath();
      ctx.moveTo(290, 80); // Front bottom (now on right)
      ctx.lineTo(290, 50); // Front top
      ctx.lineTo(230, 45); // Hood
      ctx.lineTo(200, 10); // Windshield
      ctx.lineTo(130, 10); // Roof
      ctx.lineTo(130, 45); // Rear cabin
      ctx.lineTo(10, 45); // Bed top
      ctx.lineTo(10, 80); // Rear bottom
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Windows
      ctx.beginPath();
      ctx.moveTo(225, 45);
      ctx.lineTo(198, 15);
      ctx.lineTo(165, 15);
      ctx.lineTo(165, 45);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeRect(135, 15, 25, 30);

      // Tires
      ctx.fillStyle = '#f8fafc'; // to clear line behind
      ctx.beginPath(); ctx.arc(240, 80, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(60, 80, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      
      // Inner wheels
      ctx.beginPath(); ctx.arc(240, 80, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(60, 80, 12, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LADO DERECHO', 150, 120);
      ctx.restore();
      
    } else {
      // Draw Truck Side View
      ctx.save();
      ctx.translate(100, 80);
      
      // Tractor
      ctx.fillRect(0, 40, 150, 80); ctx.strokeRect(0, 40, 150, 80);
      ctx.fillRect(50, 0, 100, 40); ctx.strokeRect(50, 0, 100, 40);
      // Window
      ctx.strokeRect(60, 10, 40, 25);
      
      // Trailer
      ctx.fillRect(160, -20, 400, 140); ctx.strokeRect(160, -20, 400, 140);
      
      // Connection
      ctx.strokeRect(150, 100, 10, 10);
      
      // Wheels
      ctx.fillStyle = '#f8fafc';
      const drawWheel = (x: number, y: number) => {
        ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
      };
      drawWheel(40, 120);
      drawWheel(120, 120);
      
      drawWheel(450, 120);
      drawWheel(500, 120);
      drawWheel(550, 120);
      
      ctx.fillStyle = '#64748b';
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CABINA', 75, 160);
      ctx.fillText('REMOLQUE', 360, 160);
      
      ctx.restore();
    }
  };

  useEffect(() => {
    if (isModalOpen && diagramCanvasRef.current) {
      drawVehicleBackground(diagramCanvasRef.current, formData.vehicleType);
    }
  }, [isModalOpen, formData.vehicleType]);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'colaboradores'), (snapshot) => {
      const activeEmployees = snapshot.docs
        .map(doc => doc.data())
        .filter(data => data.status === 'Activo')
        .map(data => ({ 
          name: data.name, 
          license: data.licenseNumber || '',
          licenseExpiration: data.licenseExpiration || ''
        }));
      setEmployees(activeEmployees);
    });
    return () => unsubscribe();
  }, []);

  // Mock data
  const [records, setRecords] = useState<PreoperacionalRecord[]>([
    { 
      id: 'PRE-001', 
      date: '2026-03-10', 
      vehicleType: 'Camioneta',
      equipment: 'Camioneta Hilux H1', 
      operator: 'Juan Pérez', 
      operatorLicense: '1020304050',
      mileage: '45000',
      nextOilChange: '50000',
      fuelLevel: 'Lleno',
      checks: generateInitialChecks('Camioneta'),
      documents: { 
        soat: { valid: true, expirationDate: '2026-12-31' }, 
        tecnicoMecanica: { valid: true, expirationDate: '2026-12-31' }, 
        seguros: { valid: true, expirationDate: '2026-12-31' }, 
        tarjetaPropiedad: { valid: true, expirationDate: '', number: 'TP-123456' }, 
        licencia: { valid: true, expirationDate: '2028-05-15' } 
      } as PreoperacionalRecord['documents'],
      photos: ['https://picsum.photos/seed/truck1/400/300'],
      diagram: '',
      signature: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgNTAiPjxwYXRoIGQ9Ik0xMCw0MCBDMzAsMTAgNTAsMTAgNzAsNDAgQzkwLDEwIDExMCwxMCAxMzAsNDAgQzE1MCwxMCAxNzAsMTAgMTkwLDQwIiBzdHJva2U9ImJsYWNrIiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9Im5vbmUiLz48L3N2Zz4=',
      status: 'Aprobado' 
    },
    { 
      id: 'PRE-002', 
      date: '2026-03-12', 
      vehicleType: 'Tractocamión',
      equipment: 'Tracto Kenworth T800', 
      operator: 'Carlos Rodríguez', 
      operatorLicense: '80907060',
      mileage: '125000',
      nextOilChange: '124500', // Overdue
      fuelLevel: 'Medio',
      checks: generateInitialChecks('Tractocamión'),
      documents: { 
        soat: { valid: true, expirationDate: '2026-10-15' }, 
        tecnicoMecanica: { valid: true, expirationDate: '2026-11-20' }, 
        seguros: { valid: true, expirationDate: '2026-09-01' }, 
        tarjetaPropiedad: { valid: true, expirationDate: '', number: 'TP-998877' }, 
        licencia: { valid: true, expirationDate: '2027-12-12' } 
      } as PreoperacionalRecord['documents'],
      photos: ['https://picsum.photos/seed/truck2/400/300', 'https://picsum.photos/seed/truck3/400/300'],
      diagram: '',
      signature: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgNTAiPjxwYXRoIGQ9Ik0xMCw0MCBDMzAsMTAgNTAsMTAgNzAsNDAgQzkwLDEwIDExMCwxMCAxMzAsNDAgQzE1MCwxMCAxNzAsMTAgMTkwLDQwIiBzdHJva2U9ImJsYWNrIiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9Im5vbmUiLz48L3N2Zz4=',
      status: 'Aprobado con Observaciones' 
    },
    { 
      id: 'PRE-003', 
      date: '2026-03-15', 
      vehicleType: 'Camioneta',
      equipment: 'Camioneta Ford F-150', 
      operator: 'Andrés Gómez', 
      operatorLicense: '55443322',
      mileage: '12000',
      nextOilChange: '15000',
      fuelLevel: 'Bajo',
      checks: {
        ...generateInitialChecks('Camioneta'),
        'frenos': { status: 'Malo', observations: 'Pedal de freno muy largo, requiere revisión inmediata' }
      },
      documents: { 
        soat: { valid: false, expirationDate: '2026-03-01' }, // Expired
        tecnicoMecanica: { valid: true, expirationDate: '2026-12-31' }, 
        seguros: { valid: true, expirationDate: '2026-12-31' }, 
        tarjetaPropiedad: { valid: true, expirationDate: '', number: 'TP-556677' }, 
        licencia: { valid: true, expirationDate: '2028-01-01' } 
      } as PreoperacionalRecord['documents'],
      photos: [],
      diagram: '',
      signature: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgNTAiPjxwYXRoIGQ9Ik0xMCw0MCBDMzAsMTAgNTAsMTAgNzAsNDAgQzkwLDEwIDExMCwxMCAxMzAsNDAgQzE1MCwxMCAxNzAsMTAgMTkwLDQwIiBzdHJva2U9ImJsYWNrIiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9Im5vbmUiLz48L3N2Zz4=',
      status: 'Rechazado' 
    },
    { 
      id: 'PRE-004', 
      date: '2026-02-28', // Last month
      vehicleType: 'Tractocamión',
      equipment: 'Tracto Volvo FH16', 
      operator: 'Luis Martínez', 
      operatorLicense: '77665544',
      mileage: '88000',
      nextOilChange: '95000',
      fuelLevel: 'Lleno',
      checks: generateInitialChecks('Tractocamión'),
      documents: { 
        soat: { valid: true, expirationDate: '2027-01-01' }, 
        tecnicoMecanica: { valid: true, expirationDate: '2027-01-01' }, 
        seguros: { valid: true, expirationDate: '2027-01-01' }, 
        tarjetaPropiedad: { valid: true, expirationDate: '', number: 'TP-112233' }, 
        licencia: { valid: true, expirationDate: '2029-01-01' } 
      } as PreoperacionalRecord['documents'],
      photos: ['https://picsum.photos/seed/truck4/400/300'],
      diagram: '',
      signature: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgNTAiPjxwYXRoIGQ9Ik0xMCw0MCBDMzAsMTAgNTAsMTAgNzAsNDAgQzkwLDEwIDExMCwxMCAxMzAsNDAgQzE1MCwxMCAxNzAsMTAgMTkwLDQwIiBzdHJva2U9ImJsYWNrIiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9Im5vbmUiLz48L3N2Zz4=',
      status: 'Aprobado' 
    }
  ]);

  // Canvas Drawing Functions
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setIsDrawing(true);
    
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        let x, y;
        if ('touches' in e) {
          x = (e.touches[0].clientX - rect.left) * scaleX;
          y = (e.touches[0].clientY - rect.top) * scaleY;
        } else {
          x = ((e as React.MouseEvent).clientX - rect.left) * scaleX;
          y = ((e as React.MouseEvent).clientY - rect.top) * scaleY;
        }
        ctx.beginPath();
        ctx.moveTo(x, y);
        // Draw a dot for a single click
        ctx.lineTo(x, y);
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#000';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
      }
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.beginPath();
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let x, y;
    
    if ('touches' in e) {
      x = (e.touches[0].clientX - rect.left) * scaleX;
      y = (e.touches[0].clientY - rect.top) * scaleY;
    } else {
      x = ((e as React.MouseEvent).clientX - rect.left) * scaleX;
      y = ((e as React.MouseEvent).clientY - rect.top) * scaleY;
    }

    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  // Diagram Drawing Functions
  const startDrawingDiagram = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setIsDrawingDiagram(true);
    
    const canvas = diagramCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        let x, y;
        if ('touches' in e) {
          x = (e.touches[0].clientX - rect.left) * scaleX;
          y = (e.touches[0].clientY - rect.top) * scaleY;
        } else {
          x = ((e as React.MouseEvent).clientX - rect.left) * scaleX;
          y = ((e as React.MouseEvent).clientY - rect.top) * scaleY;
        }
        ctx.beginPath();
        ctx.moveTo(x, y);
        // Draw a dot for a single click
        ctx.lineTo(x, y);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ef4444';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
      }
    }
  };

  const stopDrawingDiagram = () => {
    setIsDrawingDiagram(false);
    const canvas = diagramCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.beginPath();
    }
  };

  const drawOnDiagram = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingDiagram) return;
    const canvas = diagramCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let x, y;
    
    if ('touches' in e) {
      x = (e.touches[0].clientX - rect.left) * scaleX;
      y = (e.touches[0].clientY - rect.top) * scaleY;
    } else {
      x = ((e as React.MouseEvent).clientX - rect.left) * scaleX;
      y = ((e as React.MouseEvent).clientY - rect.top) * scaleY;
    }

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ef4444'; // Red color for marking damages

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clearDiagram = () => {
    if (diagramCanvasRef.current) {
      drawVehicleBackground(diagramCanvasRef.current, formData.vehicleType);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          photos: [...prev.photos, reader.result as string]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get signature
    const canvas = canvasRef.current;
    const signatureData = canvas ? canvas.toDataURL() : '';

    // Get diagram
    const diagramCanvas = diagramCanvasRef.current;
    const diagramData = diagramCanvas ? diagramCanvas.toDataURL() : '';

    const today = new Date().toISOString().split('T')[0];
    let finalStatus: PreoperacionalRecord['status'] = 'Aprobado';
    const hasMalo = Object.values(formData.checks).some(c => c.status === 'Malo');
    
    const updatedDocuments = { ...formData.documents };
    let hasVencido = false;

    Object.entries(updatedDocuments).forEach(([key, doc]) => {
      if (!doc.valid) {
        hasVencido = true;
      } else if (doc.expirationDate && doc.expirationDate < today) {
        hasVencido = true;
        updatedDocuments[key as keyof typeof updatedDocuments].valid = false;
      }
    });

    const oilChangeExceeded = Number(formData.nextOilChange) - Number(formData.mileage) <= 0;

    if (hasVencido) {
      finalStatus = 'Rechazado';
    } else if (hasMalo || oilChangeExceeded) {
      finalStatus = 'Aprobado con Observaciones';
    }

    const record: PreoperacionalRecord = {
      id: `PRE-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      date: today,
      ...formData,
      documents: updatedDocuments,
      signature: signatureData,
      diagram: diagramData,
      status: finalStatus
    };

    setRecords([record, ...records]);
    setIsModalOpen(false);
    setFormData(initialFormState);
  };

  const filteredRecords = records.filter(r => 
    (r.equipment || '').toLowerCase().includes((search || '').toLowerCase()) ||
    (r.operator || '').toLowerCase().includes((search || '').toLowerCase())
  );

  const updateCheck = (key: string, field: 'status' | 'observations', value: string) => {
    setFormData(prev => ({
      ...prev,
      checks: {
        ...prev.checks,
        [key]: {
          ...prev.checks[key],
          [field]: value
        }
      }
    }));
  };

  const handleVehicleTypeChange = (type: VehicleType) => {
    setFormData(prev => ({
      ...prev,
      vehicleType: type,
      checks: generateInitialChecks(type)
    }));
  };

  const handleOperatorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const opName = e.target.value;
    const op = employees.find(emp => emp.name === opName);
    const today = new Date().toISOString().split('T')[0];

    setFormData(prev => ({
      ...prev,
      operator: opName,
      operatorLicense: op ? op.license : '',
      documents: {
        ...prev.documents,
        licencia: {
          valid: op && op.licenseExpiration ? op.licenseExpiration >= today : prev.documents.licencia.valid,
          expirationDate: op ? op.licenseExpiration : prev.documents.licencia.expirationDate
        }
      }
    }));
  };

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const generatePDF = async (elementId: string, filename: string) => {
    const element = document.getElementById(elementId);
    if (!element) return;

    try {
      setIsGeneratingPDF(true);
      
      // Wait a tick for UI to update
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      const pageHeight = pdf.internal.pageSize.getHeight();

      let heightLeft = pdfHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(filename);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Hubo un error al generar el PDF. Por favor intente de nuevo.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const printDocument = () => {
    if (viewingRecord) {
      generatePDF('acta-document', `Preoperacional_${viewingRecord.id}.pdf`);
    }
  };

  const monthlyRecords = records.filter(r => r.date.startsWith(reportMonth));

  const downloadMonthlyReport = async () => {
    setIsGeneratingReport(true);
    await new Promise(resolve => setTimeout(resolve, 100));
    await generatePDF('monthly-report-document', `Informe_Mensual_${reportMonth}.pdf`);
    setIsGeneratingReport(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Control Preoperacional</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Registro y validación diaria de equipos y maquinaria.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => {
              setFormData(initialFormState);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-4 py-2"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Registro
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 print:hidden">
        <button
          onClick={() => setActiveTab('lista')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'lista'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-zinc-500 hover:text-zinc-700 hover:border-zinc-300'
          }`}
        >
          Historial de Registros
        </button>
        <button
          onClick={() => setActiveTab('reporte')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'reporte'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-zinc-500 hover:text-zinc-700 hover:border-zinc-300'
          }`}
        >
          Informe Mensual
        </button>
      </div>

      {activeTab === 'lista' ? (
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden print:hidden">
          <div className="p-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50/50">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Buscar por equipo u operador..."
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
                  <th className="px-6 py-3 font-medium">ID</th>
                  <th className="px-6 py-3 font-medium">Fecha</th>
                  <th className="px-6 py-3 font-medium">Equipo</th>
                  <th className="px-6 py-3 font-medium">Operador</th>
                  <th className="px-6 py-3 font-medium">Estado</th>
                  <th className="px-6 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-zinc-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-zinc-900">{record.id}</td>
                    <td className="px-6 py-4 text-zinc-600">{record.date}</td>
                    <td className="px-6 py-4 text-zinc-600">{record.equipment}</td>
                    <td className="px-6 py-4 text-zinc-600">{record.operator}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                        ${record.status === 'Aprobado' ? 'bg-emerald-100 text-emerald-800' : 
                          record.status === 'Rechazado' ? 'bg-red-100 text-red-800' : 
                          'bg-yellow-100 text-yellow-800'}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => setViewingRecord(record)}
                        className="text-indigo-600 hover:text-indigo-900 font-medium text-sm inline-flex items-center"
                      >
                        <FileText className="w-4 h-4 mr-1" />
                        Ver Acta
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-zinc-500">
                      No se encontraron registros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-6 print:hidden">
            <div className="flex flex-col sm:flex-row justify-between items-end gap-4">
              <div className="space-y-2 w-full sm:w-auto">
                <label className="text-sm font-medium text-zinc-700 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-zinc-400" />
                  Seleccionar Mes del Informe
                </label>
                <input 
                  type="month"
                  className="w-full sm:w-64 rounded-lg border border-zinc-300 px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-600"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                />
              </div>
              <button
                onClick={downloadMonthlyReport}
                disabled={monthlyRecords.length === 0 || isGeneratingPDF}
                className="inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors bg-indigo-600 text-white hover:bg-indigo-700 h-10 px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4 mr-2" />
                {isGeneratingPDF ? 'Generando...' : 'Descargar Informe Mensual (PDF)'}
              </button>
            </div>
          </div>

          {/* Monthly Report View */}
          <div className={`bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden ${isGeneratingReport ? 'print:block print:static print:border-none print:shadow-none' : 'print:hidden'}`}>
            <div className="p-8 sm:p-12 bg-white" id="monthly-report-document">
              {/* Report Header */}
              <div className="flex justify-between items-start border-b-2 border-zinc-800 pb-6 mb-8">
                <div>
                  <Logo className="h-12 mb-4" />
                  <h2 className="text-2xl font-bold text-zinc-900 uppercase">Informe Mensual de Inspecciones</h2>
                  <p className="text-zinc-500">Periodo: {new Date(reportMonth + '-02').toLocaleString('es-ES', { month: 'long', year: 'numeric' })}</p>
                  <p className="text-[10px] text-red-600 font-bold mt-2 uppercase tracking-widest">*** DOCUMENTO PRIVADO Y CONFIDENCIAL - HQE SAS ***</p>
                </div>
                <div className="text-right">
                  <div className="inline-block border border-zinc-300 rounded-lg p-3 bg-zinc-50 text-left">
                    <p className="text-xs text-zinc-500 uppercase font-semibold">Total Inspecciones</p>
                    <p className="text-2xl font-bold text-zinc-900">{monthlyRecords.length}</p>
                  </div>
                </div>
              </div>

              {/* Summary Table */}
              <div className="mb-12">
                <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                  <Filter className="w-5 h-5 text-indigo-600" />
                  Resumen de Actividades
                </h3>
                <div className="border border-zinc-400 rounded-lg overflow-hidden">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-zinc-800 text-white">
                        <th className="border border-zinc-600 px-4 py-2 text-left">FECHA</th>
                        <th className="border border-zinc-600 px-4 py-2 text-left">EQUIPO / VEHÍCULO</th>
                        <th className="border border-zinc-600 px-4 py-2 text-left">OPERADOR RESPONSABLE</th>
                        <th className="border border-zinc-600 px-4 py-2 text-left">KM ACTUAL</th>
                        <th className="border border-zinc-600 px-4 py-2 text-left">ESTADO FINAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyRecords.map((record, idx) => (
                        <tr key={record.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'}>
                          <td className="border border-zinc-300 px-4 py-2 font-medium">{record.date}</td>
                          <td className="border border-zinc-300 px-4 py-2 font-bold text-indigo-900">{record.equipment}</td>
                          <td className="border border-zinc-300 px-4 py-2 uppercase text-xs">{record.operator}</td>
                          <td className="border border-zinc-300 px-4 py-2 font-mono">{record.mileage} KM</td>
                          <td className="border border-zinc-300 px-4 py-2">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase border ${
                              record.status === 'Aprobado' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                              record.status === 'Rechazado' ? 'bg-red-50 text-red-700 border-red-200' : 
                              'bg-yellow-50 text-yellow-700 border-yellow-200'
                            }`}>
                              {record.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {monthlyRecords.length === 0 && (
                  <div className="p-8 text-center text-zinc-500 italic border border-t-0 border-zinc-300 rounded-b-lg">
                    No hay registros para este periodo.
                  </div>
                )}
              </div>

              {/* Evidence Section */}
              {monthlyRecords.length > 0 && (
                <div className="space-y-8">
                  <h3 className="text-lg font-bold text-zinc-900 border-b pb-2">Evidencia Fotográfica y Firmas</h3>
                  <div className="grid grid-cols-1 gap-8">
                    {monthlyRecords.filter(r => r.photos.length > 0 || r.signature).map(record => (
                      <div key={record.id} className="border border-zinc-100 rounded-lg p-4 bg-zinc-50/30 break-inside-avoid">
                        <div className="flex justify-between items-center mb-4">
                          <p className="font-bold text-zinc-800">{record.date} - {record.equipment}</p>
                          <p className="text-xs text-zinc-500 uppercase">ID: {record.id}</p>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          {record.photos.map((photo, idx) => (
                            <div key={idx} className="aspect-square rounded-lg overflow-hidden border border-zinc-200 bg-white">
                              <img src={photo} alt="Evidencia" className="w-full h-full object-cover" />
                            </div>
                          ))}
                          {record.signature && (
                            <div className="col-span-1 flex flex-col items-center justify-center p-2 border border-zinc-200 rounded-lg bg-white relative overflow-hidden" style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
                              <img src={record.signature} alt="Firma" className="max-h-20 object-contain" style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }} />
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 select-none">
                                <div className="text-zinc-900 font-black text-[6px] rotate-[-25deg] whitespace-nowrap uppercase tracking-tighter">
                                  CONFIDENCIAL HQE SAS - {record.id}
                                </div>
                              </div>
                              <p className="text-[10px] text-zinc-400 mt-1 uppercase">Firma Operador</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="mt-16 pt-8 border-t border-zinc-200 text-center text-xs text-zinc-400">
                <p>Este documento es un reporte automático generado por el Sistema de Gestión HQE SAS.</p>
                <p>© {new Date().getFullYear()} HQE SAS - Todos los derechos reservados.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nuevo Registro */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-start justify-center p-4 sm:p-6 overflow-y-auto print:hidden">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-zinc-200 sticky top-0 bg-white rounded-t-xl z-10">
              <h3 className="text-xl font-bold text-zinc-900">Inspección Preoperacional de Vehículo/Equipo</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-600 bg-zinc-100 p-2 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreate} className="p-6 space-y-8">
              {/* Sección 1: Información General */}
              <div>
                <h4 className="text-lg font-semibold text-zinc-900 mb-4 border-b pb-2">1. Información General</h4>
                
                <div className="mb-6">
                  <label className="block text-sm font-medium text-zinc-700 mb-3">Tipo de Vehículo</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => handleVehicleTypeChange('Camioneta')}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                        formData.vehicleType === 'Camioneta' 
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                          : 'border-zinc-200 bg-white text-zinc-500 hover:border-indigo-200 hover:bg-indigo-50/50'
                      }`}
                    >
                      <Car className={`w-8 h-8 mb-2 ${formData.vehicleType === 'Camioneta' ? 'text-indigo-600' : 'text-zinc-400'}`} />
                      <span className="font-medium">Camioneta / Liviano</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVehicleTypeChange('Tractocamión')}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                        formData.vehicleType === 'Tractocamión' 
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                          : 'border-zinc-200 bg-white text-zinc-500 hover:border-indigo-200 hover:bg-indigo-50/50'
                      }`}
                    >
                      <Truck className={`w-8 h-8 mb-2 ${formData.vehicleType === 'Tractocamión' ? 'text-indigo-600' : 'text-zinc-400'}`} />
                      <span className="font-medium">Tractocamión / Pesado</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Equipo / Vehículo</label>
                    <input
                      type="text"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.equipment}
                      onChange={e => setFormData({...formData, equipment: e.target.value})}
                      placeholder="Placa o ID del equipo"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Operador</label>
                    <select
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.operator}
                      onChange={handleOperatorChange}
                    >
                      <option value="">Seleccione un operador...</option>
                      {employees.map(emp => (
                        <option key={emp.name} value={emp.name}>{emp.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Licencia N°</label>
                    <input
                      type="text"
                      readOnly
                      className="w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
                      value={formData.operatorLicense}
                      placeholder="Autocompletado"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Kilometraje Actual</label>
                    <input
                      type="number"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.mileage}
                      onChange={e => setFormData({...formData, mileage: e.target.value})}
                      placeholder="Ej. 45000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Km Próximo Cambio de Aceite</label>
                    <input
                      type="number"
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.nextOilChange}
                      onChange={e => setFormData({...formData, nextOilChange: e.target.value})}
                      placeholder="Ej. 50000"
                    />
                  </div>
                  <div className="flex items-end">
                    {formData.mileage && formData.nextOilChange && (
                      <div className={`w-full p-2 rounded-md text-xs font-medium border ${
                        Number(formData.nextOilChange) - Number(formData.mileage) <= 0
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : Number(formData.nextOilChange) - Number(formData.mileage) <= 500
                          ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {Number(formData.nextOilChange) - Number(formData.mileage) <= 0 ? (
                          <div className="flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>¡Cambio de aceite vencido! ({Math.abs(Number(formData.nextOilChange) - Number(formData.mileage))} km exceso)</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Faltan {Number(formData.nextOilChange) - Number(formData.mileage)} km para el cambio</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Nivel de Combustible</label>
                    <select
                      required
                      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      value={formData.fuelLevel}
                      onChange={e => setFormData({...formData, fuelLevel: e.target.value})}
                    >
                      <option value="Reserva">Reserva</option>
                      <option value="1/4">1/4</option>
                      <option value="Medio">Medio (1/2)</option>
                      <option value="3/4">3/4</option>
                      <option value="Lleno">Lleno</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Sección 2: Inspección Visual y Mecánica */}
              <div>
                <h4 className="text-lg font-semibold text-zinc-900 mb-4 border-b pb-2">2. Inspección Visual y Mecánica</h4>
                <div className="space-y-4">
                  {[
                    ...CHECK_CATEGORIES.general,
                    ...(formData.vehicleType === 'Camioneta' ? CHECK_CATEGORIES.llantasCamioneta : []),
                    ...(formData.vehicleType === 'Tractocamión' ? CHECK_CATEGORIES.llantasTractocamion : []),
                    ...(formData.vehicleType === 'Tractocamión' ? CHECK_CATEGORIES.tractocamionExtras : [])
                  ].map((item) => (
                    <div key={item.key} className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                      <div className="w-full sm:w-1/3 font-medium text-sm text-zinc-800">{item.label}</div>
                      <div className="flex gap-4 sm:w-1/3">
                        {['Bueno', 'Malo', 'N/A'].map(status => (
                          <label key={status} className="flex items-center gap-1.5 cursor-pointer">
                            <input 
                              type="radio" 
                              name={`check-${item.key}`} 
                              value={status}
                              checked={formData.checks[item.key]?.status === status}
                              onChange={(e) => updateCheck(item.key, 'status', e.target.value)}
                              className="text-indigo-600 focus:ring-indigo-600"
                            />
                            <span className="text-sm text-zinc-700">{status}</span>
                          </label>
                        ))}
                      </div>
                      <div className="w-full sm:w-1/3">
                        <input 
                          type="text" 
                          placeholder="Observaciones..." 
                          className="w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                          value={formData.checks[item.key]?.observations || ''}
                          onChange={(e) => updateCheck(item.key, 'observations', e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sección 3: Documentación */}
              <div>
                <h4 className="text-lg font-semibold text-zinc-900 mb-4 border-b pb-2">3. Documentación del Vehículo</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { key: 'soat', label: 'SOAT' },
                    { key: 'tecnicoMecanica', label: 'Revisión Técnico Mecánica' },
                    { key: 'seguros', label: 'Seguro Todo Riesgo / Contractual' },
                    { key: 'tarjetaPropiedad', label: 'Tarjeta de Propiedad' },
                    { key: 'licencia', label: 'Licencia de Conducción' },
                  ].map((doc) => {
                    const docData = formData.documents[doc.key as keyof typeof formData.documents];
                    const isTarjeta = doc.key === 'tarjetaPropiedad';
                    
                    return (
                      <div key={doc.key} className="p-4 border border-zinc-200 rounded-lg bg-white flex flex-col gap-3 shadow-sm">
                        <span className="font-medium text-sm text-zinc-800 text-center">{doc.label}</span>
                        {!isTarjeta && (
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ ...prev, documents: { ...prev.documents, [doc.key]: { ...prev.documents[doc.key as keyof typeof prev.documents], valid: true } } }))}
                              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${docData.valid ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-zinc-100 text-zinc-600 border border-zinc-200 hover:bg-zinc-200'}`}
                            >
                              Vigente
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ ...prev, documents: { ...prev.documents, [doc.key]: { ...prev.documents[doc.key as keyof typeof prev.documents], valid: false } } }))}
                              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${!docData.valid ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-zinc-100 text-zinc-600 border border-zinc-200 hover:bg-zinc-200'}`}
                            >
                              Vencido
                            </button>
                          </div>
                        )}
                        
                        {isTarjeta ? (
                          <div className="mt-2">
                            <label className="block text-xs text-zinc-500 mb-1">Número de Tarjeta</label>
                            <input 
                              type="text" 
                              required
                              className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-600"
                              value={docData.number || ''}
                              onChange={(e) => setFormData(prev => ({ ...prev, documents: { ...prev.documents, [doc.key]: { ...prev.documents[doc.key as keyof typeof prev.documents], number: e.target.value } } }))}
                              placeholder="Ingrese el número"
                            />
                          </div>
                        ) : docData.valid && (
                          <div className="mt-2">
                            <label className="block text-xs text-zinc-500 mb-1">Fecha de Vencimiento</label>
                            <input 
                              type="date" 
                              required
                              className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-600"
                              value={docData.expirationDate}
                              onChange={(e) => setFormData(prev => ({ ...prev, documents: { ...prev.documents, [doc.key]: { ...prev.documents[doc.key as keyof typeof prev.documents], expirationDate: e.target.value } } }))}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sección 4: Diagrama del Vehículo */}
              <div>
                <h4 className="text-lg font-semibold text-zinc-900 mb-4 border-b pb-2">4. Diagrama del Vehículo (Marcar Daños)</h4>
                <div className="border border-zinc-300 rounded-lg overflow-hidden bg-white">
                  <div className="bg-zinc-50 px-4 py-2 border-b border-zinc-200 flex justify-between items-center">
                    <span className="text-sm font-medium text-zinc-700">Dibuje sobre el diagrama para indicar rayones, golpes o daños</span>
                    <button 
                      type="button" 
                      onClick={clearDiagram}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Limpiar diagrama
                    </button>
                  </div>
                  <canvas
                    ref={diagramCanvasRef}
                    width={800}
                    height={300}
                    className="w-full h-auto touch-none cursor-crosshair bg-zinc-50"
                    onMouseDown={startDrawingDiagram}
                    onMouseMove={drawOnDiagram}
                    onMouseUp={stopDrawingDiagram}
                    onMouseOut={stopDrawingDiagram}
                    onTouchStart={startDrawingDiagram}
                    onTouchMove={drawOnDiagram}
                    onTouchEnd={stopDrawingDiagram}
                  />
                </div>
              </div>

              {/* Sección 5: Evidencia Fotográfica */}
              <div>
                <h4 className="text-lg font-semibold text-zinc-900 mb-4 border-b pb-2">5. Evidencia Fotográfica</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-zinc-300 border-dashed rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Camera className="w-8 h-8 mb-3 text-zinc-400" />
                        <p className="mb-2 text-sm text-zinc-500"><span className="font-semibold">Haz clic para subir fotos</span> o arrastra y suelta</p>
                        <p className="text-xs text-zinc-500">PNG, JPG (Max. 5MB)</p>
                      </div>
                      <input type="file" className="hidden" multiple accept="image/*" onChange={handlePhotoUpload} />
                    </label>
                  </div>
                  
                  {formData.photos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                      {formData.photos.map((photo, idx) => (
                        <div key={idx} className="relative group rounded-lg overflow-hidden border border-zinc-200 aspect-square">
                          <img src={photo} alt={`Evidencia ${idx + 1}`} className="w-full h-full object-cover" />
                          <button 
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Sección 6: Firma */}
              <div>
                <h4 className="text-lg font-semibold text-zinc-900 mb-4 border-b pb-2">6. Firma del Operador</h4>
                <div className="border border-zinc-300 rounded-lg overflow-hidden bg-white">
                  <div className="bg-zinc-50 px-4 py-2 border-b border-zinc-200 flex justify-between items-center">
                    <span className="text-sm font-medium text-zinc-700">Firme en el recuadro inferior</span>
                    <button 
                      type="button" 
                      onClick={clearSignature}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Limpiar firma
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={800}
                    height={200}
                    className="w-full h-48 touch-none cursor-crosshair"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseOut={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-6 border-t border-zinc-200 flex gap-3 sticky bottom-0 bg-white pb-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-3 border border-zinc-300 text-zinc-700 rounded-lg text-sm font-medium hover:bg-zinc-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  Guardar y Generar Acta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ver Acta (Documento Generado) */}
      {viewingRecord && (
        <div className="fixed inset-0 bg-zinc-900/80 z-50 flex items-start justify-center p-4 sm:p-6 overflow-y-auto print:block print:static print:bg-white print:p-0">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl my-8 print:m-0 print:shadow-none print:w-full print:max-w-none print:rounded-none">
            {/* Toolbar (No imprimible) */}
            <div className="flex justify-between items-center p-4 border-b border-zinc-200 bg-zinc-50 rounded-t-xl print:hidden sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <button onClick={printDocument} disabled={isGeneratingPDF} className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-indigo-600 text-white hover:bg-indigo-700 h-9 px-4 disabled:opacity-50">
                  <Printer className="w-4 h-4 mr-2" />
                  {isGeneratingPDF ? 'Generando...' : 'Descargar PDF'}
                </button>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium
                  ${viewingRecord.status === 'Aprobado' ? 'bg-emerald-100 text-emerald-800' : 
                    viewingRecord.status === 'Rechazado' ? 'bg-red-100 text-red-800' : 
                    'bg-yellow-100 text-yellow-800'}`}>
                  {viewingRecord.status === 'Aprobado' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                  {viewingRecord.status === 'Rechazado' && <XCircle className="w-3 h-3 mr-1" />}
                  {viewingRecord.status === 'Aprobado con Observaciones' && <AlertTriangle className="w-3 h-3 mr-1" />}
                  Estado: {viewingRecord.status}
                </span>
              </div>
              <button onClick={() => setViewingRecord(null)} className="text-zinc-500 hover:text-zinc-800 bg-white p-1.5 rounded-md shadow-sm border border-zinc-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Documento a Imprimir */}
            <div className="p-8 sm:p-12 print:p-0 bg-white" id="acta-document">
              {/* Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b-2 border-zinc-800 pb-6 mb-6">
                <div className="flex-1">
                  <Logo 
                    className="h-12 mb-4"
                  />
                  <h2 className="text-2xl font-bold text-zinc-900 uppercase tracking-tight">Acta de Inspección Preoperacional</h2>
                  <p className="text-sm text-zinc-500 mt-1">Sistema de Gestión de Seguridad y Salud en el Trabajo</p>
                </div>
                <div className="sm:text-right shrink-0">
                  <div className="inline-block border border-zinc-300 rounded-lg p-3 bg-zinc-50 text-left min-w-[200px]">
                    <p className="text-xs text-zinc-500 uppercase font-semibold">N° de Registro</p>
                    <p className="text-lg font-bold text-zinc-900 break-all">{viewingRecord.id}</p>
                    <div className="mt-2 pt-2 border-t border-zinc-200">
                      <p className="text-xs text-zinc-500 uppercase font-semibold">Fecha</p>
                      <p className="text-sm font-medium text-zinc-900">{viewingRecord.date}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Info General */}
              <div className="mb-8">
                <h3 className="text-sm font-bold text-zinc-900 uppercase bg-zinc-100 p-2 mb-3 border-l-4 border-indigo-600">1. Información General</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-y-6 gap-x-4 p-4 border border-zinc-200 rounded-lg">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Tipo</p>
                    <p className="font-semibold text-zinc-900 flex items-center gap-1 truncate">
                      {viewingRecord.vehicleType === 'Tractocamión' ? <Truck className="w-4 h-4" /> : <Car className="w-4 h-4" />}
                      {viewingRecord.vehicleType}
                    </p>
                  </div>
                  <div className="col-span-1 min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Equipo/Vehículo</p>
                    <p className="font-semibold text-zinc-900 break-words">{viewingRecord.equipment}</p>
                  </div>
                  <div className="col-span-1 min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Operador</p>
                    <p className="font-semibold text-zinc-900 break-words">{viewingRecord.operator}</p>
                  </div>
                  <div className="col-span-1 min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Licencia N°</p>
                    <p className="font-semibold text-zinc-900 break-words">{viewingRecord.operatorLicense || 'N/A'}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Kilometraje</p>
                    <p className="font-semibold text-zinc-900 truncate">{viewingRecord.mileage} km</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Próx. Cambio</p>
                    <p className="font-semibold text-zinc-900 truncate">{viewingRecord.nextOilChange} km</p>
                    {viewingRecord.mileage && viewingRecord.nextOilChange && (
                      <p className={`text-[10px] font-bold mt-0.5 ${
                        Number(viewingRecord.nextOilChange) - Number(viewingRecord.mileage) <= 0
                          ? 'text-red-600'
                          : Number(viewingRecord.nextOilChange) - Number(viewingRecord.mileage) <= 500
                          ? 'text-yellow-600'
                          : 'text-emerald-600'
                      }`}>
                        {Number(viewingRecord.nextOilChange) - Number(viewingRecord.mileage) <= 0 
                          ? `VENCIDO (${Math.abs(Number(viewingRecord.nextOilChange) - Number(viewingRecord.mileage))} km)`
                          : `Faltan ${Number(viewingRecord.nextOilChange) - Number(viewingRecord.mileage)} km`}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 uppercase">Combustible</p>
                    <p className="font-semibold text-zinc-900 truncate">{viewingRecord.fuelLevel}</p>
                  </div>
                </div>
              </div>

              {/* Inspección Visual */}
              <div className="mb-8">
                <h3 className="text-sm font-bold text-zinc-900 uppercase bg-zinc-100 p-2 mb-3 border-l-4 border-indigo-600">2. Inspección Visual y Mecánica (Lista de Chequeo)</h3>
                <div className="border border-zinc-300 rounded-lg overflow-hidden">
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-zinc-800 text-white">
                        <th className="border border-zinc-600 p-2 text-left">ÍTEM / ELEMENTO EVALUADO</th>
                        <th className="border border-zinc-600 p-2 text-center w-20">BUENO</th>
                        <th className="border border-zinc-600 p-2 text-center w-20">MALO</th>
                        <th className="border border-zinc-600 p-2 text-center w-20">N/A</th>
                        <th className="border border-zinc-600 p-2 text-left">OBSERVACIONES ESPECÍFICAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ...CHECK_CATEGORIES.general,
                        ...(viewingRecord.vehicleType === 'Camioneta' ? CHECK_CATEGORIES.llantasCamioneta : []),
                        ...(viewingRecord.vehicleType === 'Tractocamión' ? CHECK_CATEGORIES.llantasTractocamion : []),
                        ...(viewingRecord.vehicleType === 'Tractocamión' ? CHECK_CATEGORIES.tractocamionExtras : [])
                      ].map((item, idx) => {
                        const check = viewingRecord.checks[item.key];
                        if (!check) return null;
                        return (
                          <tr key={item.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'}>
                            <td className="border border-zinc-300 p-2 font-semibold text-zinc-800 uppercase">{item.label}</td>
                            <td className="border border-zinc-300 p-2 text-center">
                              {check.status === 'Bueno' ? <div className="mx-auto w-4 h-4 bg-emerald-500 rounded-sm flex items-center justify-center text-white font-bold">X</div> : ''}
                            </td>
                            <td className="border border-zinc-300 p-2 text-center">
                              {check.status === 'Malo' ? <div className="mx-auto w-4 h-4 bg-red-500 rounded-sm flex items-center justify-center text-white font-bold">X</div> : ''}
                            </td>
                            <td className="border border-zinc-300 p-2 text-center">
                              {check.status === 'N/A' ? <div className="mx-auto w-4 h-4 bg-zinc-400 rounded-sm flex items-center justify-center text-white font-bold">X</div> : ''}
                            </td>
                            <td className="border border-zinc-300 p-2 text-zinc-600 italic">
                              {check.observations || '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Documentación */}
              <div className="mb-8">
                <h3 className="text-sm font-bold text-zinc-900 uppercase bg-zinc-100 p-2 mb-3 border-l-4 border-indigo-600">3. Documentación</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {[
                    { key: 'soat', label: 'SOAT' },
                    { key: 'tecnicoMecanica', label: 'Revisión Técnico Mecánica' },
                    { key: 'seguros', label: 'Seguro Todo Riesgo' },
                    { key: 'tarjetaPropiedad', label: 'Tarjeta de Propiedad' },
                    { key: 'licencia', label: 'Licencia de Conducción' },
                  ].map(doc => {
                    const docData = viewingRecord.documents[doc.key as keyof typeof viewingRecord.documents];
                    const isTarjeta = doc.key === 'tarjetaPropiedad';

                    return (
                      <div key={doc.key} className="border border-zinc-200 p-3 rounded-lg flex flex-col items-center justify-center text-center gap-2">
                        <span className="text-xs font-medium text-zinc-800 leading-tight">{doc.label}</span>
                        {isTarjeta ? (
                          <div className="flex flex-col items-center">
                            <span className="text-[10px] font-bold px-2 py-1 rounded w-full bg-zinc-100 text-zinc-800">
                              NÚMERO
                            </span>
                            <span className="text-[10px] text-zinc-600 font-bold mt-1">
                              {docData.number || 'N/A'}
                            </span>
                          </div>
                        ) : (
                          <>
                            <span className={`text-[10px] font-bold px-2 py-1 rounded w-full ${docData.valid ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                              {docData.valid ? 'VIGENTE' : 'VENCIDO'}
                            </span>
                            {docData.valid && docData.expirationDate && (
                              <span className="text-[10px] text-zinc-500 font-medium mt-1">
                                Vence: {docData.expirationDate}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Diagrama del Vehículo */}
              {viewingRecord.diagram && (
                <div className="mb-8 print:break-inside-avoid">
                  <h3 className="text-sm font-bold text-zinc-900 uppercase bg-zinc-100 p-2 mb-3 border-l-4 border-indigo-600">4. Diagrama de Daños</h3>
                  <div className="border border-zinc-200 rounded-lg p-2 bg-white">
                    <img src={viewingRecord.diagram} alt="Diagrama del Vehículo" className="w-full h-auto object-contain max-h-[300px]" />
                  </div>
                </div>
              )}

              {/* Evidencia Fotográfica */}
              {viewingRecord.photos && viewingRecord.photos.length > 0 && (
                <div className="mb-8 print:break-inside-avoid">
                  <h3 className="text-sm font-bold text-zinc-900 uppercase bg-zinc-100 p-2 mb-3 border-l-4 border-indigo-600">5. Evidencia Fotográfica</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {viewingRecord.photos.map((photo, idx) => (
                      <div key={idx} className="border border-zinc-200 rounded-lg p-1">
                        <img src={photo} alt={`Evidencia ${idx + 1}`} className="w-full h-32 object-cover rounded" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Firmas y Resultado */}
              <div className="mt-12 pt-8 border-t-2 border-zinc-800 print:break-inside-avoid">
                <div className="flex justify-between items-end">
                  <div className="w-1/2">
                    {viewingRecord.signature ? (
                      <div className="relative inline-block mb-2 border-b border-zinc-400" style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
                        <img src={viewingRecord.signature} alt="Firma Operador" className="h-24 object-contain" style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }} />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 select-none overflow-hidden">
                          <div className="text-zinc-900 font-black text-[8px] rotate-[-25deg] whitespace-nowrap uppercase tracking-widest">
                            DOCUMENTO CONFIDENCIAL HQE SAS - PROPIEDAD INTELECTUAL - NO REPRODUCIR - {viewingRecord.id}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-24 border-b border-zinc-400 mb-2"></div>
                    )}
                    <p className="font-bold text-zinc-900">{viewingRecord.operator}</p>
                    <p className="text-xs text-zinc-500 uppercase">Operador / Conductor</p>
                  </div>
                  
                  <div className="w-1/3 text-right">
                    <div className={`inline-block border-2 p-4 rounded-lg ${
                      viewingRecord.status === 'Aprobado' ? 'border-emerald-500 text-emerald-700 bg-emerald-50' :
                      viewingRecord.status === 'Rechazado' ? 'border-red-500 text-red-700 bg-red-50' :
                      'border-yellow-500 text-yellow-700 bg-yellow-50'
                    }`}>
                      <p className="text-xs uppercase font-bold mb-1">Dictamen Final</p>
                      <p className="text-xl font-black uppercase">{viewingRecord.status}</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
