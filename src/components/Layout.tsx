import { Link, Outlet, useLocation } from 'react-router-dom';
import { 
  ShieldAlert, 
  HardHat, 
  Users, 
  FileText, 
  CheckSquare, 
  Menu,
  LayoutDashboard,
  Settings,
  UserCircle,
  ShieldCheck,
  Copyright
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '../lib/utils';
import { Logo } from './Logo';
import { LegalModal } from './LegalModal';
import { useDesktopNotifications } from '../hooks/useDesktopNotifications';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const location = useLocation();
  useDesktopNotifications();

  const navigation = [
    { name: 'Menú Principal', href: '/', icon: LayoutDashboard },
    {
      name: 'HSEQ',
      items: [
        { name: 'Control Preoperacional', href: '/hseq/preoperacional', icon: ShieldAlert },
        { name: 'Control de EPPs', href: '/hseq/epp', icon: HardHat },
      ],
    },
    {
      name: 'Administrativo',
      items: [
        { name: 'Colaboradores', href: '/admin/colaboradores', icon: UserCircle },
        { name: 'Ingresos y Salidas', href: '/admin/ingresos-salidas', icon: Users },
        { name: 'Requisiciones', href: '/admin/requisiciones', icon: FileText },
        { name: 'Seguimiento de Tareas', href: '/admin/tareas', icon: CheckSquare },
      ],
    },
    {
      name: 'Configuración',
      items: [
        { name: 'Opciones', href: '/admin/opciones', icon: Settings },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex print:block">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50 print:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 bg-white rounded-md shadow-sm border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-zinc-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:block print:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-full flex flex-col">
          <div className="h-20 flex items-center px-6 border-b border-zinc-200 bg-zinc-50/50">
            <Logo className="h-10 w-auto mr-3" showText={false} />
            <span className="text-xl font-extrabold text-zinc-900 tracking-tight">HQE SAS</span>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-8 overflow-y-auto">
            {/* Dashboard Link */}
            <div>
              <Link
                to="/"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  location.pathname === '/' 
                    ? "bg-indigo-50 text-indigo-600" 
                    : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                )}
                onClick={() => setSidebarOpen(false)}
              >
                <LayoutDashboard className="w-5 h-5" />
                Menú Principal
              </Link>
            </div>

            {/* Sections */}
            {navigation.filter(item => item.items).map((section) => (
              <div key={section.name}>
                <h3 className="px-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                  {section.name}
                </h3>
                <div className="space-y-1">
                  {section.items?.map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                          isActive
                            ? "bg-indigo-50 text-indigo-600"
                            : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                        )}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <item.icon className={cn("w-5 h-5", isActive ? "text-indigo-600" : "text-zinc-400")} />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Credits and Legal Footer */}
          <div className="p-4 border-t border-zinc-100 bg-zinc-50/30">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-medium uppercase tracking-widest">
                <Copyright className="w-3 h-3" /> © 2026 HQE SAS
              </div>
              <div className="text-xs text-zinc-500">
                Creado por <span className="font-bold text-zinc-700">Jason Muñoz</span>
              </div>
              <div className="mt-2 flex items-center gap-4">
                <button
                  onClick={() => setLegalModalOpen(true)}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700 transition-colors flex items-center gap-1 uppercase tracking-tighter"
                >
                  <ShieldCheck className="w-3 h-3" /> Políticas y Privacidad
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden print:block print:overflow-visible">
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 pt-16 lg:pt-8 print:p-0 print:pt-0">
          <div className="max-w-6xl mx-auto print:max-w-none">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-zinc-900/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Legal Modal */}
      <LegalModal 
        isOpen={legalModalOpen} 
        onClose={() => setLegalModalOpen(false)} 
      />
    </div>
  );
}
