import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { ClipboardList, PlusCircle, LogOut } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';

export default function EmployeeLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-blue-700 text-white shadow-md sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🚗</span>
            <div>
              <p className="font-bold text-base leading-tight">Chocba</p>
              <p className="text-blue-200 text-xs">{user?.name}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="p-2 rounded-lg hover:bg-blue-600 transition">
            <LogOut size={20} />
          </button>
        </div>

        {/* Nav tabs */}
        <nav className="flex border-t border-blue-600">
          <NavLink
            to="/empleado"
            end
            className={({ isActive }) =>
              `flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition
              ${isActive ? 'bg-blue-800 text-white' : 'text-blue-200 hover:bg-blue-600'}`
            }
          >
            <ClipboardList size={18} />
            Cola de servicio
          </NavLink>
          <NavLink
            to="/empleado/recepcion"
            className={({ isActive }) =>
              `flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition
              ${isActive ? 'bg-blue-800 text-white' : 'text-blue-200 hover:bg-blue-600'}`
            }
          >
            <PlusCircle size={18} />
            Recibir vehículo
          </NavLink>
        </nav>
      </header>

      <main className="flex-1 p-4 max-w-2xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
}
