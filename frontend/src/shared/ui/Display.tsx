import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { iniciales } from '../lib/format';

// ───── Badge ─────
export type Tono = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export function Badge({
  tono = 'neutral',
  children,
  icon: Icono,
  className,
  style,
  ...rest
}: { tono?: Tono; icon?: LucideIcon; children: ReactNode; style?: CSSProperties } & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={clsx('badge', `badge-${tono}`, className)} style={style} {...rest}>
      {Icono && <Icono size={13} aria-hidden />}
      {children}
    </span>
  );
}

// ───── Card (compuesto) ─────
export function Card({ children, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section className={clsx('card', className)} {...rest}>
      {children}
    </section>
  );
}

Card.Header = function CardHeader({ titulo, descripcion, accion, icon: Icono }: { titulo: ReactNode; descripcion?: ReactNode; accion?: ReactNode; icon?: LucideIcon }) {
  return (
    <header className="card-header">
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        {Icono && (
          <span className="card-header-icon" aria-hidden>
            <Icono size={18} />
          </span>
        )}
        <div className="grow">
          <h3>{titulo}</h3>
          {descripcion && <p className="muted small">{descripcion}</p>}
        </div>
      </div>
      {accion}
    </header>
  );
};

Card.Body = function CardBody({ children, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('card-body', className)} {...rest}>
      {children}
    </div>
  );
};

// ───── Cabecera de página + migas de pan ─────
export interface Miga {
  etiqueta: string;
  a?: string;
}

export function PageHeader({ titulo, descripcion, acciones, migas }: { titulo: ReactNode; descripcion?: ReactNode; acciones?: ReactNode; migas?: Miga[] }) {
  return (
    <header className="page-header">
      {migas && migas.length > 0 && (
        <nav aria-label="Ruta de navegación" className="breadcrumbs">
          {migas.map((m, i) => (
            <span key={`${m.etiqueta}-${i}`} className="breadcrumb">
              {m.a ? <Link to={m.a}>{m.etiqueta}</Link> : <span aria-current="page">{m.etiqueta}</span>}
              {i < migas.length - 1 && <ChevronRight size={14} aria-hidden />}
            </span>
          ))}
        </nav>
      )}
      <div className="row-between">
        <div className="grow">
          <h1>{titulo}</h1>
          {descripcion && <p className="muted page-header-desc">{descripcion}</p>}
        </div>
        {acciones && <div className="row">{acciones}</div>}
      </div>
    </header>
  );
}

// ───── Tarjeta de indicador ─────
export function StatCard({
  icon: Icono,
  valor,
  etiqueta,
  detalle,
  tono = 'primary',
  to,
}: {
  icon: LucideIcon;
  valor: ReactNode;
  etiqueta: string;
  detalle?: ReactNode;
  tono?: Tono;
  to?: string;
}) {
  const contenido = (
    <>
      <span className={clsx('stat-icon', `stat-icon-${tono}`)} aria-hidden>
        <Icono size={22} />
      </span>
      <div className="stat-body">
        <span className="stat-value">{valor}</span>
        <span className="stat-label">{etiqueta}</span>
        {detalle && <span className="stat-detail">{detalle}</span>}
      </div>
    </>
  );
  return to ? (
    <Link to={to} className="stat-card stat-card-link">
      {contenido}
    </Link>
  ) : (
    <div className="stat-card">{contenido}</div>
  );
}

// ───── Avatar con iniciales ─────
export function Avatar({ nombre, size = 36 }: { nombre: string; size?: number }) {
  // Color estable por nombre
  let hash = 0;
  for (const c of nombre) hash = (hash * 31 + c.charCodeAt(0)) % 360;
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hash} 55% 42%)` }}
      title={nombre}
      aria-hidden
    >
      {iniciales(nombre)}
    </span>
  );
}

export function AvatarGroup({ nombres, max = 3 }: { nombres: string[]; max?: number }) {
  const visibles = nombres.slice(0, max);
  const resto = nombres.length - visibles.length;
  return (
    <span className="avatar-group" aria-label={nombres.join(', ')}>
      {visibles.map((n) => (
        <Avatar key={n} nombre={n} size={28} />
      ))}
      {resto > 0 && <span className="avatar avatar-more" style={{ width: 28, height: 28 }}>+{resto}</span>}
    </span>
  );
}
