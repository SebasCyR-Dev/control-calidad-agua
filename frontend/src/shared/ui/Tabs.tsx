import clsx from 'clsx';
import type { ReactNode } from 'react';

export interface TabItem<T extends string> {
  valor: T;
  etiqueta: string;
  icono?: ReactNode;
  contador?: number;
}

interface TabsProps<T extends string> {
  valor: T;
  onCambiar: (valor: T) => void;
  items: TabItem<T>[];
  etiquetaAria: string;
  variante?: 'linea' | 'segmentado';
}

/** Pestañas accesibles (role=tablist) con navegación por flechas. */
export function Tabs<T extends string>({ valor, onCambiar, items, etiquetaAria, variante = 'linea' }: TabsProps<T>) {
  const alTeclear = (e: React.KeyboardEvent, indice: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const siguiente = items[(indice + delta + items.length) % items.length];
    onCambiar(siguiente.valor);
    (e.currentTarget.parentElement?.querySelectorAll('[role=tab]')[(indice + delta + items.length) % items.length] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className={clsx('tabs', `tabs-${variante}`)} role="tablist" aria-label={etiquetaAria}>
      {items.map((item, i) => (
        <button
          key={item.valor}
          type="button"
          role="tab"
          aria-selected={item.valor === valor}
          tabIndex={item.valor === valor ? 0 : -1}
          className={clsx('tab', item.valor === valor && 'tab-active')}
          onClick={() => onCambiar(item.valor)}
          onKeyDown={(e) => alTeclear(e, i)}
        >
          {item.icono}
          <span>{item.etiqueta}</span>
          {item.contador !== undefined && <span className="tab-count">{item.contador}</span>}
        </button>
      ))}
    </div>
  );
}
