/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Preoperacional from './pages/hseq/Preoperacional';
import EPP from './pages/hseq/EPP';
import IngresosSalidas from './pages/admin/IngresosSalidas';
import Requisiciones from './pages/admin/Requisiciones';
import Tareas from './pages/admin/Tareas';
import Opciones from './pages/admin/Opciones';
import Colaboradores from './pages/admin/Colaboradores';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="hseq/preoperacional" element={<Preoperacional />} />
          <Route path="hseq/epp" element={<EPP />} />
          <Route path="admin/ingresos-salidas" element={<IngresosSalidas />} />
          <Route path="admin/requisiciones" element={<Requisiciones />} />
          <Route path="admin/tareas" element={<Tareas />} />
          <Route path="admin/colaboradores" element={<Colaboradores />} />
          <Route path="admin/opciones" element={<Opciones />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
