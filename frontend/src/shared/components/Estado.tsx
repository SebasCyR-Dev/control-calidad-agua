import type { CSSProperties } from 'react';
import clsx from 'clsx';
import type { Clasificacion, EstadoPublico, TipoCuerpoAgua } from '../api/types';
import { ESCALA_TURBIDEZ, ESTADOS, type InfoClase, tipoDe } from '../lib/domain';
import { Badge } from '../ui';

const colorDe = (estado: EstadoPublico) => ({ '--estado-color': ESTADOS[estado].color }) as CSSProperties;

/** Insignia del estado del agua. El color sale de la tabla ESTADOS: ningún `if` por estado. */
export function EstadoBadge({ estado, grande, className }: { estado: EstadoPublico; grande?: boolean; className?: string }) {
  const info = ESTADOS[estado];
  const Icono = info.icono;
  return (
    <span className={clsx('badge badge-estado', grande && 'badge-lg', className)} style={colorDe(estado)} title={info.descripcion}>
      <Icono size={grande ? 16 : 13} aria-hidden />
      {info.etiqueta}
    </span>
  );
}

/** Clasificación de un parámetro (pH u oxígeno disuelto): mismo estilo que EstadoBadge, con su propio color. */
export function ClaseBadge({ info, grande }: { info: InfoClase; grande?: boolean }) {
  return (
    <span className={clsx('badge badge-estado', grande && 'badge-lg')} style={{ '--estado-color': info.color } as CSSProperties} title={info.descripcion}>
      {info.etiqueta}
    </span>
  );
}

export function TipoBadge({ tipo }: { tipo: TipoCuerpoAgua | string }) {
  const { etiqueta, icono } = tipoDe(tipo);
  return (
    <Badge tono="neutral" icon={icono}>
      {etiqueta}
    </Badge>
  );
}

// Rangos de NTU de cada categoría (para ubicar el marcador dentro de su segmento)
const LIMITES: Record<Clasificacion, [number, number]> = {
  MUY_CLARA: [0, 1],
  CLARA: [1, 5],
  LIGERAMENTE_TURBIA: [5, 10],
  TURBIA: [10, 50],
  MUY_TURBIA: [50, 100],
};

function posicion(ntu: number, clase: Clasificacion): number {
  const indice = ESCALA_TURBIDEZ.indexOf(clase);
  const [min, max] = LIMITES[clase];
  const fraccion = Math.min(1, Math.max(0, (ntu - min) / (max - min)));
  return ((indice + fraccion) / ESCALA_TURBIDEZ.length) * 100;
}

interface EscalaProps {
  /** Si se indica, se muestra un marcador en la posición de esta medición. */
  ntu?: number | null;
  clasificacion?: Clasificacion | null;
  /** Incluye debajo la descripción de cada categoría. */
  detallada?: boolean;
}

/** Escala visual de turbidez con las 5 categorías del enunciado. */
export function EscalaTurbidez({ ntu, clasificacion, detallada }: EscalaProps) {
  const marcador = ntu !== null && ntu !== undefined && clasificacion ? posicion(ntu, clasificacion) : null;
  return (
    <div className="scale">
      <div className="scale-track" role="img" aria-label="Escala de turbidez de muy clara a muy turbia">
        {ESCALA_TURBIDEZ.map((c) => (
          <span key={c} className={clsx('scale-seg', clasificacion === c && 'scale-seg-active')} style={{ background: ESTADOS[c].color }} />
        ))}
        {marcador !== null && (
          <span className="scale-marker" style={{ left: `${marcador}%` }}>
            <span className="scale-marker-pin" />
          </span>
        )}
      </div>
      <div className="scale-labels">
        {ESCALA_TURBIDEZ.map((c) => (
          <span key={c}>
            <strong>{ESTADOS[c].etiqueta}</strong>
            <small>{ESTADOS[c].rango}</small>
          </span>
        ))}
      </div>
      {detallada && (
        <ul className="scale-legend">
          {ESCALA_TURBIDEZ.map((c) => {
            const Icono = ESTADOS[c].icono;
            return (
              <li key={c}>
                <span className="scale-legend-icon" style={{ background: ESTADOS[c].color }} aria-hidden>
                  <Icono size={16} />
                </span>
                <div>
                  <strong>
                    {ESTADOS[c].etiqueta} <span className="muted small">· {ESTADOS[c].rango}</span>
                  </strong>
                  <p className="muted small">{ESTADOS[c].descripcion}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
