import { ShieldAlert, HardHat, Users, FileText, CheckSquare, ArrowRight, UserCircle, Bell, Calendar, IdCard, AlertTriangle, Clock, Package, CheckCircle2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Colaborador } from '../hooks/useColaboradores';

const carouselImages = [
  {
    url: 'https://images.unsplash.com/photo-1516383274235-5f42d6c6426d?q=80&w=2070&auto=format&fit=crop',
    label: 'Refinería y Operaciones de Crudo'
  },
  {
    url: 'https://images.unsplash.com/photo-1543059231-18e470876612?q=80&w=2070&auto=format&fit=crop',
    label: 'Infraestructura de Hidrocarburos'
  },
  {
    url: 'https://images.unsplash.com/photo-1621619856624-42fd193a0661?q=80&w=2058&auto=format&fit=crop',
    label: 'Control y Desempeño Operativo'
  },
  {
    url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2070&auto=format&fit=crop',
    label: 'Gestión de Datos e Indicadores'
  },
];
const modules = [
  {
    title: 'Control Preoperacional',
    description: 'Registro y validación de equipos antes de operación.',
    icon: ShieldAlert,
    href: '/hseq/preoperacional',
    color: 'bg-orange-50 text-orange-600',
    borderColor: 'border-orange-200',
    hoverColor: 'group-hover:bg-orange-500 group-hover:text-white',
  },
  {
    title: 'Control de EPPs',
    description: 'Asignación y seguimiento de Elementos de Protección Personal.',
    icon: HardHat,
    href: '/hseq/epp',
    color: 'bg-yellow-50 text-yellow-600',
    borderColor: 'border-yellow-200',
    hoverColor: 'group-hover:bg-yellow-500 group-hover:text-white',
  },
  {
    title: 'Ingresos y Salidas',
    description: 'Control de acceso de personal y visitantes.',
    icon: Users,
    href: '/admin/ingresos-salidas',
    color: 'bg-blue-50 text-blue-600',
    borderColor: 'border-blue-200',
    hoverColor: 'group-hover:bg-blue-500 group-hover:text-white',
  },
  {
    title: 'Requisiciones',
    description: 'Solicitudes de materiales y servicios.',
    icon: FileText,
    href: '/admin/requisiciones',
    color: 'bg-emerald-50 text-emerald-600',
    borderColor: 'border-emerald-200',
    hoverColor: 'group-hover:bg-emerald-500 group-hover:text-white',
  },
  {
    title: 'Seguimiento de Tareas',
    description: 'Gestión de actividades y proyectos.',
    icon: CheckSquare,
    href: '/admin/tareas',
    color: 'bg-indigo-50 text-indigo-600',
    borderColor: 'border-indigo-200',
    hoverColor: 'group-hover:bg-indigo-500 group-hover:text-white',
  },
  {
    title: 'Directorio de Colaboradores',
    description: 'Gestión del personal, licencias y fechas importantes.',
    icon: UserCircle,
    href: '/admin/colaboradores',
    color: 'bg-purple-50 text-purple-600',
    borderColor: 'border-purple-200',
    hoverColor: 'group-hover:bg-purple-500 group-hover:text-white',
  },
];

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  type: 'warning' | 'info' | 'success' | 'error';
  icon: any;
  link: string;
  category: 'alert' | 'emergency' | 'task' | 'event';
}

export default function Dashboard() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const { profile } = useAuth();

  // Auto-advance carousel every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCarouselIndex(i => (i + 1) % carouselImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const toggleCategory = (category: string) => {
    setActiveCategory(prev => prev === category ? null : category);
  };

  useEffect(() => {
    // Escuchar colaboradores para cumpleaños y licencias
    const unsubColaboradores = onSnapshot(collection(db, 'colaboradores'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Colaborador[];
      const activeColaboradores = data.filter(c => c.status === 'Activo');
      
      const newNotifications: NotificationItem[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      activeColaboradores.forEach(c => {
        // Verificar cumpleaños (próximos 15 días)
        if (c.birthDate) {
          const bday = new Date(c.birthDate);
          bday.setFullYear(today.getFullYear());
          if (bday < today) bday.setFullYear(today.getFullYear() + 1);
          
          const diffDays = Math.ceil((bday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays <= 15) {
            newNotifications.push({
              id: `bday-${c.id}`,
              title: `Cumpleaños próximo: ${c.name}`,
              description: diffDays === 0 ? '¡Es hoy!' : `En ${diffDays} días (${c.birthDate})`,
              type: 'info',
              icon: Calendar,
              link: '/admin/colaboradores',
              category: 'event'
            });
          }
        }

        // Verificar licencias por vencer (próximos 30 días) o vencidas
        if (c.hasLicense && c.licenseExpiration) {
          const expDate = new Date(c.licenseExpiration);
          const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (diffDays < 0) {
            newNotifications.push({
              id: `lic-exp-${c.id}`,
              title: `Licencia vencida: ${c.name}`,
              description: `La licencia ${c.licenseType} venció hace ${Math.abs(diffDays)} días.`,
              type: 'error',
              icon: AlertTriangle,
              link: '/admin/colaboradores',
              category: 'alert'
            });
          } else if (diffDays <= 30) {
            newNotifications.push({
              id: `lic-warn-${c.id}`,
              title: `Licencia por vencer: ${c.name}`,
              description: `La licencia ${c.licenseType} vence en ${diffDays} días.`,
              type: 'warning',
              icon: IdCard,
              link: '/admin/colaboradores',
              category: 'alert'
            });
          }
        }
      });

      setNotifications(prev => {
        // Filtrar las notificaciones anteriores de colaboradores y agregar las nuevas
        const others = prev.filter(n => !n.id.startsWith('bday-') && !n.id.startsWith('lic-'));
        return [...others, ...newNotifications].sort((a, b) => {
          const priority = { error: 0, warning: 1, info: 2, success: 3 };
          return priority[a.type] - priority[b.type];
        });
      });
    });

    // Escuchar tareas (asumiendo que en el futuro se guardarán en la colección 'tareas')
    const unsubTareas = onSnapshot(collection(db, 'tareas'), (snapshot) => {
      let openTasks = 0;
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.status === 'Pendiente' || data.status === 'En Progreso') openTasks++;
      });
      
      setNotifications(prev => {
        const others = prev.filter(n => n.id !== 'tareas-abiertas');
        if (openTasks > 0) {
          others.push({
            id: 'tareas-abiertas',
            title: 'Tareas Abiertas',
            description: `Hay ${openTasks} tareas pendientes o en progreso.`,
            type: 'warning',
            icon: CheckSquare,
            link: '/admin/tareas',
            category: 'task'
          });
        }
        return others;
      });
    });

    // Escuchar requisiciones
    const unsubReqs = onSnapshot(collection(db, 'requisiciones'), (snapshot) => {
      let activeReqs = 0;
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.status === 'Pendiente' || data.status === 'En Proceso') activeReqs++;
      });
      
      setNotifications(prev => {
        const others = prev.filter(n => n.id !== 'reqs-activas');
        if (activeReqs > 0) {
          others.push({
            id: 'reqs-activas',
            title: 'Requisiciones Activas',
            description: `Hay ${activeReqs} requisiciones en proceso.`,
            type: 'info',
            icon: FileText,
            link: '/admin/requisiciones',
            category: 'task'
          });
        }
        return others;
      });
    });

    // Escuchar ingresos y salidas (personal y vehículos en base)
    const unsubIngresos = onSnapshot(collection(db, 'ingresos_salidas'), (snapshot) => {
      let personalEnBase = 0;
      let vehiculosEnBase = 0;
      
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.status === 'En Base') {
          personalEnBase++;
          if (data.entryVehicle) vehiculosEnBase++;
        }
      });
      
      setNotifications(prev => {
        const others = prev.filter(n => n.id !== 'personal-base' && n.id !== 'vehiculos-base');
        if (personalEnBase > 0) {
          others.push({
            id: 'personal-base',
            title: 'Personal en Base',
            description: `Hay ${personalEnBase} personas registradas en la base actualmente.`,
            type: 'info',
            icon: Users,
            link: '/admin/ingresos-salidas',
            category: 'emergency'
          });
        }
        if (vehiculosEnBase > 0) {
          others.push({
            id: 'vehiculos-base',
            title: 'Vehículos en Base',
            description: `Hay ${vehiculosEnBase} vehículos registrados en la base.`,
            type: 'info',
            icon: ShieldAlert,
            link: '/admin/ingresos-salidas',
            category: 'emergency'
          });
        }
        return others;
      });
    });

    // Escuchar inventario EPP
    const unsubEpp = onSnapshot(collection(db, 'epp_inventory'), (snapshot) => {
      const newNotifications: NotificationItem[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      snapshot.docs.forEach(doc => {
        const item = doc.data();
        
        // Check low stock
        let isLowStock = false;
        if (!item.hasSizes) {
          isLowStock = (item.stock as number) <= (item.minStock || 5);
        } else {
          const sizes = item.stock as Record<string, number>;
          const total = Object.values(sizes).reduce((a, b) => (a || 0) + (b || 0), 0) || 0;
          if (total <= (item.minStock || 5)) {
            isLowStock = true;
          } else {
            isLowStock = Object.values(sizes).some(qty => (qty || 0) <= 2);
          }
        }

        if (isLowStock) {
          newNotifications.push({
            id: `epp-stock-${doc.id}`,
            title: `Inventario bajo: ${item.name}`,
            description: `El elemento de dotación está por debajo del stock mínimo.`,
            type: 'warning',
            icon: Package,
            link: '/hseq/epp',
            category: 'alert'
          });
        }

        // Check expiration
        if (item.expirationDate) {
          const expDate = new Date(item.expirationDate);
          const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          if (diffDays < 0) {
            newNotifications.push({
              id: `epp-exp-${doc.id}`,
              title: `Artículo vencido: ${item.name}`,
              description: `El artículo venció hace ${Math.abs(diffDays)} días.`,
              type: 'error',
              icon: AlertTriangle,
              link: '/hseq/epp',
              category: 'alert'
            });
          } else if (diffDays <= 30) {
            newNotifications.push({
              id: `epp-warn-${doc.id}`,
              title: `Artículo por vencer: ${item.name}`,
              description: `El artículo vence en ${diffDays} días.`,
              type: 'warning',
              icon: Clock,
              link: '/hseq/epp',
              category: 'alert'
            });
          }
        }
      });

      setNotifications(prev => {
        const others = prev.filter(n => !n.id.startsWith('epp-'));
        return [...others, ...newNotifications].sort((a, b) => {
          const priority = { error: 0, warning: 1, info: 2, success: 3 };
          return priority[a.type] - priority[b.type];
        });
      });
    });

    return () => {
      unsubColaboradores();
      unsubTareas();
      unsubReqs();
      unsubIngresos();
      unsubEpp();
    };
  }, []);

  const handleSeed = async () => {
    try {
      setIsSeeding(true);
      await seedDatabase();
      alert('¡Datos de prueba insertados correctamente en Firebase!');
    } catch (error) {
      console.error('Error seeding database:', error);
      alert('Hubo un error al insertar los datos. Revisa la consola para más detalles.');
    } finally {
      setIsSeeding(false);
    }
  };

  const getTypeStyles = (type: string) => {
    switch (type) {
      case 'error': return 'bg-red-50 text-red-700 border-red-200';
      case 'warning': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'success': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default: return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case 'error': return 'text-red-500';
      case 'warning': return 'text-amber-500';
      case 'success': return 'text-emerald-500';
      default: return 'text-blue-500';
    }
  };

  return (
    <div className="space-y-10 pb-10">
      {/* Hero Section — Compact with Carousel */}
      <div className="relative overflow-hidden rounded-2xl shadow-xl" style={{ height: '220px' }}>
        {/* Carousel background images */}
        {carouselImages.map((img, i) => (
          <div
            key={img.url}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: i === carouselIndex ? 1 : 0 }}
          >
            <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
          </div>
        ))}
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-linear-to-r from-slate-900/90 via-slate-900/70 to-slate-900/40" />

        {/* Content */}
        <div className="relative z-10 h-full flex flex-col justify-center px-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
              Sector Hidrocarburos
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Menú Principal
          </h1>
          <p className="text-slate-300 text-sm mt-1 max-w-xl">
            Bienvenido{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}. Selecciona un módulo para gestionar operaciones HSEQ y administrativas.
          </p>
          {/* Carousel dots */}
          <div className="flex gap-1.5 mt-3">
            {carouselImages.map((_, i) => (
              <button
                key={i}
                onClick={() => setCarouselIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === carouselIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Panel de Notificaciones Categorizado */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Bell className="w-6 h-6 text-zinc-900" />
          <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Centro de Control y Notificaciones</h2>
        </div>
        
        {/* Botones compactos (Cuadros pequeños) */}
        <div className="flex flex-wrap gap-3">
          {[
            { id: 'alert', label: 'Alertas', icon: AlertTriangle, color: 'red', bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-200', activeBg: 'bg-red-100', badgeBg: 'bg-red-200', badgeText: 'text-red-800' },
            { id: 'emergency', label: 'En Base', icon: ShieldAlert, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', activeBg: 'bg-emerald-100', badgeBg: 'bg-emerald-200', badgeText: 'text-emerald-800' },
            { id: 'task', label: 'Tareas', icon: CheckSquare, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-700', ring: 'ring-blue-200', activeBg: 'bg-blue-100', badgeBg: 'bg-blue-200', badgeText: 'text-blue-800' },
            { id: 'event', label: 'Eventos', icon: Calendar, color: 'purple', bg: 'bg-purple-50', text: 'text-purple-700', ring: 'ring-purple-200', activeBg: 'bg-purple-100', badgeBg: 'bg-purple-200', badgeText: 'text-purple-800' }
          ].map(cat => {
            const count = notifications.filter(n => n.category === cat.id).length;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => toggleCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${isActive ? `ring-2 ${cat.ring} ${cat.activeBg} border-transparent shadow-sm` : 'bg-white border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300'}`}
              >
                <cat.icon className={`w-5 h-5 ${cat.text}`} />
                <span className={`font-semibold ${isActive ? cat.text : 'text-zinc-700'}`}>{cat.label}</span>
                <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold ${isActive ? `${cat.badgeBg} ${cat.badgeText}` : 'bg-zinc-100 text-zinc-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Panel de Contención (Contenido Expandido) */}
        {activeCategory && (
          <div className="bg-white rounded-2xl shadow-lg ring-1 ring-zinc-200 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Header del panel */}
            <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
              <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                {activeCategory === 'alert' && <><AlertTriangle className="w-5 h-5 text-red-600" /> Alertas Críticas</>}
                {activeCategory === 'emergency' && <><ShieldAlert className="w-5 h-5 text-emerald-600" /> Control de Emergencias (En Base)</>}
                {activeCategory === 'task' && <><CheckSquare className="w-5 h-5 text-blue-600" /> Gestión de Tareas</>}
                {activeCategory === 'event' && <><Calendar className="w-5 h-5 text-purple-600" /> Eventos y Bienestar</>}
              </h3>
              <button onClick={() => setActiveCategory(null)} className="p-1 rounded-full text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Contenido del panel */}
            <div className="p-4 max-h-[400px] overflow-y-auto">
              {notifications.filter(n => n.category === activeCategory).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {notifications.filter(n => n.category === activeCategory).map((notif) => (
                    <Link key={notif.id} to={notif.link} className={`flex items-start gap-3 p-4 rounded-xl border transition-all hover:shadow-md ${getTypeStyles(notif.type)}`}>
                      <div className={`mt-0.5 ${getIconColor(notif.type)}`}>
                        <notif.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm leading-tight">{notif.title}</h4>
                        <p className="text-xs mt-1.5 opacity-90">{notif.description}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 opacity-60">
                  {activeCategory === 'alert' && <><CheckCircle2 className="w-10 h-10 text-emerald-500 mb-3" /><p className="text-zinc-600 font-medium">No hay alertas críticas</p></>}
                  {activeCategory === 'emergency' && <><Users className="w-10 h-10 text-zinc-400 mb-3" /><p className="text-zinc-600 font-medium">Base despejada</p></>}
                  {activeCategory === 'task' && <><CheckSquare className="w-10 h-10 text-zinc-400 mb-3" /><p className="text-zinc-600 font-medium">Sin tareas pendientes</p></>}
                  {activeCategory === 'event' && <><Calendar className="w-10 h-10 text-zinc-400 mb-3" /><p className="text-zinc-600 font-medium">No hay eventos próximos</p></>}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modules Grid — Compact */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {modules.map((module) => (
          <Link
            key={module.title}
            to={module.href}
            className="group relative overflow-hidden rounded-xl bg-white p-5 shadow-sm ring-1 ring-zinc-200 transition-all hover:shadow-lg hover:-translate-y-0.5"
          >
            <div className={`absolute right-0 top-0 -mr-6 -mt-6 h-20 w-20 rounded-full opacity-10 transition-transform duration-500 group-hover:scale-[2.5] ${module.color.split(' ')[0]}`} />
            
            <div className={`relative inline-flex rounded-lg p-3 ${module.color} ring-1 ${module.borderColor} mb-3 shadow-sm transition-colors duration-300 ${module.hoverColor}`}>
              <module.icon className="h-5 w-5" />
            </div>
            
            <h3 className="relative text-sm font-bold text-zinc-900 group-hover:text-indigo-600 transition-colors leading-tight">
              {module.title}
            </h3>
            
            <p className="relative mt-1 text-xs text-zinc-500 leading-relaxed">
              {module.description}
            </p>
            
            <div className="relative mt-3 flex items-center text-xs font-medium text-indigo-600 opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-1">
              Acceder <ArrowRight className="ml-1 h-3 w-3" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
