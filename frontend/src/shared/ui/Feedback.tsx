import type { ReactNode } from 'react';
import clsx from 'clsx';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, type LucideIcon } from 'lucide-react';

export function Spinner({ size = 20, label }: { size?: number; label?: string }) {
  return (
    <span className="spinner" style={{ width: size, height: size }} role="status" aria-label={label ?? 'Cargando'} />
  );
}

/** Pantalla/sección completa mientras carga. */
export function LoadingBlock({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="loading-block" role="status">
      <Spinner size={28} />
      <span className="muted">{texto}</span>
    </div>
  );
}

export function Skeleton({ height = 16, width = '100%', radius }: { height?: number; width?: number | string; radius?: number }) {
  return <span className="skeleton" style={{ height, width, borderRadius: radius }} aria-hidden />;
}

interface EmptyStateProps {
  icon?: LucideIcon;
  titulo: string;
  descripcion?: ReactNode;
  accion?: ReactNode;
}

export function EmptyState({ icon: Icono, titulo, descripcion, accion }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {Icono && (
        <span className="empty-state-icon" aria-hidden>
          <Icono size={28} />
        </span>
      )}
      <h3>{titulo}</h3>
      {descripcion && <p className="muted">{descripcion}</p>}
      {accion && <div className="empty-state-action">{accion}</div>}
    </div>
  );
}

type Tono = 'info' | 'success' | 'warning' | 'danger';
const ICONOS_ALERTA: Record<Tono, LucideIcon> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: AlertCircle,
};

interface AlertProps {
  tono?: Tono;
  titulo?: string;
  children?: ReactNode;
  accion?: ReactNode;
  className?: string;
}

export function Alert({ tono = 'info', titulo, children, accion, className }: AlertProps) {
  const Icono = ICONOS_ALERTA[tono];
  return (
    <div className={clsx('alert', `alert-${tono}`, className)} role={tono === 'danger' ? 'alert' : 'status'}>
      <Icono size={20} className="alert-icon" aria-hidden />
      <div className="alert-body">
        {titulo && <strong>{titulo}</strong>}
        {children && <div>{children}</div>}
      </div>
      {accion}
    </div>
  );
}

/** Estado de error de una consulta, con botón de reintento. */
export function ErrorState({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <EmptyState
      icon={AlertCircle}
      titulo="No se pudo cargar"
      descripcion={mensaje}
      accion={
        onReintentar && (
          <button type="button" className="btn btn-secondary btn-md" onClick={onReintentar}>
            Reintentar
          </button>
        )
      }
    />
  );
}
