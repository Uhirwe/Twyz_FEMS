import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Flame,
  ClipboardCheck,
  Wrench,
  BarChart3,
  UserCircle,
  LogOut,
  Menu,
  X,
  Bell,
  ScrollText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from './ConfirmDialog';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'inspector', 'user'] },
  { to: '/extinguishers', icon: Flame, label: 'Extinguishers', roles: ['admin', 'inspector', 'user'] },
  { to: '/inspections', icon: ClipboardCheck, label: 'Inspections', roles: ['admin', 'inspector', 'user'] },
  { to: '/maintenance', icon: Wrench, label: 'Maintenance', roles: ['admin', 'inspector'] },
  { to: '/reports', icon: BarChart3, label: 'Reports', roles: ['admin', 'inspector'] },
  { to: '/system-logs', icon: ScrollText, label: 'System Logs', roles: ['admin'] },
  { to: '/users', icon: Users, label: 'Users', roles: ['admin'] },
  { to: '/profile', icon: UserCircle, label: 'Profile', roles: ['admin', 'inspector', 'user'] },
];

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const filteredNav = navItems.filter((item) => hasRole(...item.roles));

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 text-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-flame-500 to-flame-700">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold">FEMS</h1>
            <p className="text-xs text-slate-400">Fire Safety Platform</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {filteredNav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'bg-flame-600 text-white shadow-lg shadow-flame-600/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/5 p-3">
            <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs capitalize text-slate-400">{user?.role}</p>
          </div>
          <button
            onClick={() => setLogoutOpen(true)}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-4 backdrop-blur-md lg:px-8">
          <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden lg:block">
            <p className="text-sm text-slate-500">Welcome back,</p>
            <p className="font-display font-semibold text-slate-900">{user?.firstName}</p>
          </div>
          <Link to="/profile" className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
            <Bell className="h-4 w-4 text-flame-600" />
            Notifications
          </Link>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title="Logout"
        message="Are you sure you want to logout? You will need to sign in again to access the system."
        onConfirm={() => {
          setLogoutOpen(false);
          handleLogout();
        }}
        onCancel={() => setLogoutOpen(false)}
        confirmText="Yes, Logout"
        cancelText="Cancel"
        variant="logout"
        danger
      />
    </div>
  );
}
