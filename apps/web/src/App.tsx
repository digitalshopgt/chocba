import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth.store';
import LoginPage from './pages/auth/LoginPage';
import PinLoginPage from './pages/auth/PinLoginPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOrders from './pages/admin/AdminOrders';
import AdminServices from './pages/admin/AdminServices';
import AdminCommissions from './pages/admin/AdminCommissions';
import AdminCashRegister from './pages/admin/AdminCashRegister';
import AdminUsers from './pages/admin/AdminUsers';
import EmployeeLayout from './pages/employee/EmployeeLayout';
import EmployeeReception from './pages/employee/EmployeeReception';
import EmployeeQueue from './pages/employee/EmployeeQueue';

function RequireAuth({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/empleado" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user } = useAuthStore();

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/pin" element={<PinLoginPage />} />

        {/* Admin */}
        <Route path="/admin" element={<RequireAuth adminOnly><AdminLayout /></RequireAuth>}>
          <Route index element={<AdminDashboard />} />
          <Route path="ordenes" element={<AdminOrders />} />
          <Route path="servicios" element={<AdminServices />} />
          <Route path="comisiones" element={<AdminCommissions />} />
          <Route path="caja" element={<AdminCashRegister />} />
          <Route path="usuarios" element={<AdminUsers />} />
        </Route>

        {/* Empleado */}
        <Route path="/empleado" element={<RequireAuth><EmployeeLayout /></RequireAuth>}>
          <Route index element={<EmployeeQueue />} />
          <Route path="recepcion" element={<EmployeeReception />} />
        </Route>

        {/* Redirect raíz según rol */}
        <Route path="/" element={
          user
            ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/empleado'} replace />
            : <Navigate to="/login" replace />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
