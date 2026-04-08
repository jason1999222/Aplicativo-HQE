import React from 'react';
import { X, ShieldCheck, FileText, Copyright } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-zinc-200 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-zinc-900">Información Legal y Políticas</h3>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-8">
          {/* Derechos de Autor */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Copyright className="w-4 h-4 text-zinc-900" />
              <h4 className="font-bold text-zinc-900 uppercase text-xs tracking-wider">Derechos de Autor</h4>
            </div>
            <div className="text-sm text-zinc-600 leading-relaxed space-y-2">
              <p>
                © 2026 <strong>HQE SAS</strong>. Todos los derechos reservados. 
                El contenido, diseño y código fuente de esta aplicación son propiedad de HQE SAS y su creador <strong>Jason Muñoz</strong>.
              </p>
              <p>
                Queda prohibida la reproducción total o parcial, así como su uso no autorizado en entornos externos sin el consentimiento previo por escrito.
              </p>
            </div>
          </section>

          {/* Política de Privacidad */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-indigo-500" />
              <h4 className="font-bold text-zinc-900 uppercase text-xs tracking-wider">Política de Privacidad</h4>
            </div>
            <div className="text-sm text-zinc-600 leading-relaxed space-y-3">
              <p>
                En HQE SAS valoramos la privacidad de los datos personales de nuestros colaboradores. 
                Esta aplicación procesa información personal y archivos (fotos y documentos) exclusivamente para fines de:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Gestión de personal y nómina.</li>
                <li>Control de entrega de Elementos de Protección Personal (EPP).</li>
                <li>Seguimiento de tareas administrativas y operativas.</li>
              </ul>
              <p>
                Los datos se almacenan de forma segura utilizando los servicios de Google Cloud Firebase, y no se comparten con terceros ajenos a la organización.
              </p>
            </div>
          </section>

          {/* Términos de Uso */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-zinc-500" />
              <h4 className="font-bold text-zinc-900 uppercase text-xs tracking-wider">Términos de Uso</h4>
            </div>
            <div className="text-sm text-zinc-600 leading-relaxed space-y-2">
              <p>
                El acceso a esta herramienta es para uso exclusivo de personal autorizado de HQE SAS. 
                Cada usuario es responsable de la integridad y veracidad de los datos que ingresa en el sistema.
              </p>
              <p>
                El uso indebido de la plataforma o el acceso no autorizado a información privilegiada podrá ser sancionado según las políticas internas de la empresa.
              </p>
            </div>
          </section>

          {/* Pie de Nota */}
          <div className="pt-6 border-t border-zinc-100 text-center">
            <p className="text-xs text-zinc-400 italic">
              Desarrollado con excelencia por <strong>Jason Muñoz</strong>
            </p>
          </div>
        </div>

        <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex justify-end shrink-0">
          <button
            autoFocus
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-medium transition-colors shadow-sm"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
