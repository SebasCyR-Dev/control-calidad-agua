import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { normalizar } from '../lib/format';
import { Input } from './Field';

export interface OpcionMulti {
  valor: string;
  etiqueta: string;
  detalle?: string;
  grupo?: string;
}

interface MultiSelectProps {
  opciones: OpcionMulti[];
  seleccionados: string[];
  onCambiar: (valores: string[]) => void;
  etiquetaAria: string;
  placeholderBusqueda?: string;
  invalido?: boolean;
  vacio?: string;
}

/** Lista con búsqueda y casillas: más cómoda que un <select multiple> para decenas de opciones. */
export function MultiSelect({ opciones, seleccionados, onCambiar, etiquetaAria, placeholderBusqueda = 'Buscar…', invalido, vacio = 'No hay opciones disponibles.' }: MultiSelectProps) {
  const [busqueda, setBusqueda] = useState('');

  const visibles = useMemo(() => {
    const q = normalizar(busqueda);
    return q ? opciones.filter((o) => normalizar(`${o.etiqueta} ${o.detalle ?? ''} ${o.grupo ?? ''}`).includes(q)) : opciones;
  }, [opciones, busqueda]);

  const alternar = (valor: string) =>
    onCambiar(seleccionados.includes(valor) ? seleccionados.filter((v) => v !== valor) : [...seleccionados, valor]);

  // Agrupa respetando el orden de aparición: un grupo = un encabezado, aunque las opciones lleguen mezcladas.
  const grupos = useMemo(() => {
    const mapa = new Map<string, OpcionMulti[]>();
    for (const o of visibles) mapa.set(o.grupo ?? '', [...(mapa.get(o.grupo ?? '') ?? []), o]);
    return [...mapa.entries()];
  }, [visibles]);

  return (
    <div className="multiselect" role="group" aria-label={etiquetaAria} aria-invalid={invalido || undefined}>
      <Input
        className="multiselect-search"
        iconoIzquierdo={<Search size={16} />}
        placeholder={placeholderBusqueda}
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        aria-label={`Buscar en ${etiquetaAria}`}
      />
      <div className="multiselect-list">
        {visibles.length === 0 && <p className="multiselect-empty">{opciones.length === 0 ? vacio : 'Sin coincidencias.'}</p>}
        {grupos.map(([grupo, items]) => (
          <div key={grupo || 'sin-grupo'}>
            {grupo && <div className="multiselect-group">{grupo}</div>}
            {items.map((o) => (
              <label key={o.valor} className="multiselect-option">
                <input type="checkbox" checked={seleccionados.includes(o.valor)} onChange={() => alternar(o.valor)} />
                <span className="grow">
                  <span className="cell-primary">{o.etiqueta}</span>
                  {o.detalle && <span className="cell-secondary" style={{ display: 'block' }}>{o.detalle}</span>}
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
      <div className="multiselect-footer">
        <span>{seleccionados.length} seleccionado{seleccionados.length === 1 ? '' : 's'}</span>
        {seleccionados.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onCambiar([])}>
            Limpiar
          </button>
        )}
      </div>
    </div>
  );
}
