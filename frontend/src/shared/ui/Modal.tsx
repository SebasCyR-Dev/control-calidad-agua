import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  tamano?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
  /** Pie con acciones (botones). */
  pie?: ReactNode;
  /** Evita cerrar con Esc / clic fuera (p. ej. mientras se guarda). */
  bloqueado?: boolean;
}

const SELECTOR_FOCO = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Modal({ abierto, onCerrar, titulo, descripcion, tamano = 'md', children, pie, bloqueado }: ModalProps) {
  const dialogo = useRef<HTMLDivElement>(null);
  const anterior = useRef<Element | null>(null);

  useEffect(() => {
    if (!abierto) return;
    anterior.current = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Foco inicial en el primer campo (o en el diálogo)
    const primero = dialogo.current?.querySelector<HTMLElement>('input,select,textarea') ?? dialogo.current?.querySelector<HTMLElement>(SELECTOR_FOCO);
    (primero ?? dialogo.current)?.focus();

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !bloqueado) {
        e.stopPropagation();
        onCerrar();
      }
      // Trampa de foco: Tab no sale del diálogo
      if (e.key === 'Tab' && dialogo.current) {
        const focuseables = [...dialogo.current.querySelectorAll<HTMLElement>(SELECTOR_FOCO)];
        if (focuseables.length === 0) return;
        const primeroF = focuseables[0];
        const ultimoF = focuseables[focuseables.length - 1];
        if (e.shiftKey && document.activeElement === primeroF) {
          e.preventDefault();
          ultimoF.focus();
        } else if (!e.shiftKey && document.activeElement === ultimoF) {
          e.preventDefault();
          primeroF.focus();
        }
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflow;
      (anterior.current as HTMLElement | null)?.focus?.();
    };
  }, [abierto, bloqueado, onCerrar]);

  if (!abierto) return null;

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !bloqueado) onCerrar();
      }}
    >
      <div ref={dialogo} className={clsx('modal', `modal-${tamano}`)} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <header className="modal-header">
          <div className="grow">
            <h2>{titulo}</h2>
            {descripcion && <p className="muted small">{descripcion}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onCerrar} disabled={bloqueado} aria-label="Cerrar">
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {pie && <footer className="modal-footer">{pie}</footer>}
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmDialogProps {
  abierto: boolean;
  titulo: string;
  mensaje: ReactNode;
  confirmar?: string;
  cancelar?: string;
  peligroso?: boolean;
  cargando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function ConfirmDialog({ abierto, titulo, mensaje, confirmar = 'Confirmar', cancelar = 'Cancelar', peligroso, cargando, onConfirmar, onCancelar }: ConfirmDialogProps) {
  return (
    <Modal
      abierto={abierto}
      onCerrar={onCancelar}
      titulo={titulo}
      tamano="sm"
      bloqueado={cargando}
      pie={
        <>
          <Button variant="secondary" onClick={onCancelar} disabled={cargando}>{cancelar}</Button>
          <Button variant={peligroso ? 'danger' : 'primary'} onClick={onConfirmar} loading={cargando}>{confirmar}</Button>
        </>
      }
    >
      <div className="muted">{mensaje}</div>
    </Modal>
  );
}
