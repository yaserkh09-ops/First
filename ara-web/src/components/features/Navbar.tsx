import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { UserRole } from '../../types';

const navItems: { path: string; label: string; roles: UserRole[] }[] = [
  { path: '/dashboard',  label: 'Dashboard',  roles: ['ara_admin','pharma_admin','rep','customer_admin'] },
  { path: '/inventory',  label: 'Inventory',  roles: ['ara_admin','pharma_admin','rep','customer_admin'] },
  { path: '/products',   label: 'Products',   roles: ['ara_admin','pharma_admin','rep'] },
  { path: '/customers',  label: 'Customers',  roles: ['ara_admin','pharma_admin','rep'] },
  { path: '/alerts',     label: 'Alerts',     roles: ['ara_admin','pharma_admin','rep'] },
  { path: '/reps',       label: 'Reps',       roles: ['ara_admin','pharma_admin'] },
  { path: '/admin',      label: 'Admin',      roles: ['ara_admin'] },
];

export function Navbar() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  const visibleItems = navItems.filter(item => item.roles.includes(user.role));

  return (
    <nav className="bg-ara-primary text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center gap-2">
              <span className="text-2xl font-bold text-ara-secondary">ARA</span>
              <span className="text-sm text-white/60 hidden sm:block">أرى</span>
            </Link>
            <div className="hidden md:flex items-center gap-1">
              {visibleItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`
                    px-3 py-2 rounded-md text-sm font-medium transition-colors
                    ${location.pathname.startsWith(item.path)
                      ? 'bg-ara-secondary/20 text-ara-secondary'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                    }
                  `}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium">{user.full_name}</p>
              <p className="text-xs text-white/60 capitalize">{user.role.replace('_', ' ')}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-white/70 hover:text-white text-sm transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
