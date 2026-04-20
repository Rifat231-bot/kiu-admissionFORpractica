import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, LayoutDashboard, Shield, User, PlusCircle } from 'lucide-react';
import { useAuthStore } from '../store/auth';
import toast from 'react-hot-toast';
import s from './Layout.module.css';

interface LayoutProps { children: React.ReactNode; title?: string; }

export default function Layout({ children, title }: LayoutProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    toast.success('Вы вышли из системы');
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className={s.root}>
      <aside className={s.sidebar}>
        <div className={s.logo}>
          <div className={s.logoIcon}>КИУ</div>
          <div>
            <div className={s.logoTitle}>КИУ</div>
            <div className={s.logoSub}>Приёмная комиссия</div>
          </div>
        </div>

        <nav className={s.nav}>
          {user?.role === 'admin' ? (
            <Link to="/admin" className={`${s.navLink} ${isActive('/admin') ? s.active : ''}`}>
              <Shield size={18} /> Панель администратора
            </Link>
          ) : (
            <>
              <Link to="/dashboard" className={`${s.navLink} ${isActive('/dashboard') ? s.active : ''}`}>
                <LayoutDashboard size={18} /> Мои заявления
              </Link>
              <Link to="/applications/new" className={`${s.navLink} ${isActive('/applications/new') ? s.active : ''}`}>
                <PlusCircle size={18} /> Подать заявление
              </Link>
            </>
          )}
        </nav>

        <div className={s.userSection}>
          <div className={s.userInfo}>
            <div className={s.avatar}><User size={16} /></div>
            <div>
              <div className={s.userName}>{user?.first_name} {user?.last_name}</div>
              <div className={s.userRole}>{user?.role === 'admin' ? 'Администратор' : 'Абитуриент'}</div>
            </div>
          </div>
          <button onClick={handleLogout} className={s.logoutBtn}><LogOut size={16} /></button>
        </div>
      </aside>

      <main className={s.main}>
        {title && <div className={s.pageHeader}><h1 className={s.pageTitle}>{title}</h1></div>}
        <div className={s.content}>{children}</div>
      </main>
    </div>
  );
}