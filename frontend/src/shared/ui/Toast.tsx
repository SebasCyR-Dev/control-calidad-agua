import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type TipoToast = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  tipo: TipoToast;
  mensaje: string;
}

interface Notificador {
  exito: (mensaje: string) => void;
  error: (mensaje: string) => void;
  info: (mensaje: string) => void;
}

const ToastContext = createContext<Notificador | null>(null);

/** Patrón Observer/Context: cualquier componente notifica con `useToast()` sin conocer cómo se muestra. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const contador = useRef(0);

  const quitar = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const agregar = useCallback(
    (tipo: TipoToast, mensaje: string) => {
      const id = ++contador.current;
      setToasts((t) => [...t.slice(-3), { id, tipo, mensaje }]);
      setTimeout(() => quitar(id), tipo === 'error' ? 7000 : 4500);
    },
    [quitar],
  );

  const api = useMemo<Notificador>(
    () => ({
      exito: (m) => agregar('success', m),
      error: (m) => agregar('error', m),
      info: (m) => agregar('info', m),
    }),
    [agregar],
  );

  const ICONOS = { success: CheckCircle2, error: AlertCircle, info: Info };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => {
          const Icono = ICONOS[t.tipo];
          return (
            <div key={t.id} className={`toast toast-${t.tipo}`} role={t.tipo === 'error' ? 'alert' : 'status'}>
              <Icono size={20} aria-hidden />
              <span className="grow">{t.mensaje}</span>
              <button type="button" className="toast-close" onClick={() => quitar(t.id)} aria-label="Cerrar aviso">
                <X size={16} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): Notificador {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>');
  return ctx;
}
