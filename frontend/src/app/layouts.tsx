import { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  Droplets,
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPinned,
  Menu,
  Users,
  Waves,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { useMuestreosPendientes } from '../features/salidas/queries';
import { ROLES } from '../shared/lib/domain';
import { Avatar, Button } from '../shared/ui';
import { ThemeToggle } from './theme';

export function Logo({ claro }: { claro?: boolean }) {
  return (
    <Link to="/" className={clsx('logo', claro && 'logo-claro')} aria-label="AquaControl, ir al inicio">
      <span className="logo-mark" aria-hidden>
        <Droplets size={20} />
      </span>
      <span className="logo-text">
        Aqua<strong>Control</strong>
      </span>
    </Link>
  );
}

// ───────────── Sitio público ─────────────
export function PublicLayout() {
  const { estado } = useAuth();
  const { pathname } = useLocation();
  const [conSombra, setConSombra] = useState(false);

  useEffect(() => {
    const alDesplazar = () => setConSombra(window.scrollY > 8);
    alDesplazar();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    return () => window.removeEventListener('scroll', alDesplazar);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="public-shell">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <header className={clsx('public-header', conSombra && 'public-header-sombra')}>
        <div className="container public-header-inner">
          <Logo />
          <nav className="public-nav" aria-label="Principal">
            <a href="/#cuerpos">Cuerpos de agua</a>
            <a href="/#turbidez">¿Cómo se mide?</a>
          </nav>
          <div className="row public-header-actions">
            <ThemeToggle />
            {estado === 'autenticado' ? (
              <Link to="/panel" className="btn btn-primary btn-md" aria-label="Ir al panel">
                <LayoutDashboard size={16} aria-hidden /> <span className="hide-sm">Ir al panel</span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-secondary btn-md" aria-label="Iniciar sesión">
                <LogIn size={16} aria-hidden /> <span className="hide-sm">Iniciar sesión</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      <main id="contenido" className="public-main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="public-footer">
        <div className="container public-footer-inner">
          <Logo />
          <p className="muted small">
            Información pública sobre la calidad del agua de ríos, arroyos, lagos y humedales. Los datos provienen de análisis de campo realizados y revisados por técnicos especializados.
          </p>
        </div>
      </footer>
    </div>
  );
}

// ───────────── Panel privado ─────────────
interface ItemMenu {
  a: string;
  etiqueta: string;
  icono: LucideIcon;
  fin?: boolean;
  badge?: number;
}

export function AppLayout() {
  const { usuario, esAdmin, cerrarSesion } = useAuth();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  const pendientes = useMuestreosPendientes(esAdmin);
  const cantidadPendientes = pendientes.data?.length ?? 0;

  useEffect(() => {
    setMenuAbierto(false);
  }, [pathname]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const items: ItemMenu[] = esAdmin
    ? [
        { a: '/panel', etiqueta: 'Panel', icono: LayoutDashboard, fin: true },
        { a: '/panel/salidas', etiqueta: 'Salidas de campo', icono: ClipboardList },
        { a: '/panel/revision', etiqueta: 'Revisión', icono: ClipboardCheck, badge: cantidadPendientes },
        { a: '/panel/cuerpos-agua', etiqueta: 'Cuerpos de agua', icono: Waves },
        { a: '/panel/localidades', etiqueta: 'Localidades', icono: MapPinned },
        { a: '/panel/usuarios', etiqueta: 'Usuarios', icono: Users },
        { a: '/panel/reportes', etiqueta: 'Reportes', icono: BarChart3 },
      ]
    : [
        { a: '/panel', etiqueta: 'Panel', icono: LayoutDashboard, fin: true },
        { a: '/panel/salidas', etiqueta: 'Mis salidas de campo', icono: ClipboardList },
      ];

  return (
    <div className="app-shell">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      {menuAbierto && <div className="sidebar-backdrop" onClick={() => setMenuAbierto(false)} aria-hidden />}
      <aside className={clsx('sidebar', menuAbierto && 'sidebar-abierto')} aria-label="Navegación del panel">
        <div className="sidebar-top">
          <Logo claro />
          <button type="button" className="sidebar-cerrar" onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú">
            <X size={20} aria-hidden />
          </button>
        </div>
        <nav className="sidebar-nav">
          {items.map(({ a, etiqueta, icono: Icono, fin, badge }) => (
            <NavLink key={a} to={a} end={fin} className={({ isActive }) => clsx('sidebar-link', isActive && 'sidebar-link-activo')}>
              <Icono size={19} aria-hidden />
              <span className="grow">{etiqueta}</span>
              {badge ? <span className="sidebar-badge" aria-label={`${badge} pendientes`}>{badge}</span> : null}
            </NavLink>
          ))}
          <div className="sidebar-sep" />
          <Link to="/" className="sidebar-link">
            <Globe size={19} aria-hidden />
            <span className="grow">Ver sitio público</span>
          </Link>
        </nav>
        <div className="sidebar-user">
          <Avatar nombre={usuario?.nombre ?? '?'} size={38} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="truncate sidebar-user-name">{usuario?.nombre}</div>
            <div className="sidebar-user-role">{usuario ? ROLES[usuario.rol] : ''}</div>
          </div>
          <button type="button" className="sidebar-logout" onClick={cerrarSesion} aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut size={18} aria-hidden />
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button type="button" className="topbar-menu" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">
            <Menu size={22} aria-hidden />
          </button>
          <div className="grow" />
          <ThemeToggle />
          <Button variant="ghost" size="sm" icon={<LogOut size={16} />} onClick={cerrarSesion} className="topbar-logout">
            Cerrar sesión
          </Button>
        </header>
        <main id="contenido" className="app-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
