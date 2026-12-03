import type { Resultado } from '../api/types';
import { claseDeParametro, TIPOS_MUESTREO } from '../lib/domain';
import { formatearNumero } from '../lib/format';
import { ClaseBadge, EstadoBadge } from './Estado';

/** Muestra el resultado de un análisis según su tipo (turbidez, caudal, pH, oxígeno disuelto o temperatura). */
export function ResultadoView({ resultado }: { resultado: Resultado }) {
  if (resultado.tipo === 'TURBIDEZ') {
    return (
      <div className="resultado">
        <span className="resultado-valor">
          {formatearNumero(resultado.ntu)} <small>NTU</small>
        </span>
        <EstadoBadge estado={resultado.clasificacion} />
      </div>
    );
  }

  if (resultado.tipo === 'CAUDAL') {
    return (
      <div className="resultado resultado-caudal">
        <span className="resultado-valor">
          {formatearNumero(resultado.caudal, 3)} <small>m³/s</small>
        </span>
        <span className="muted small">
          Área {formatearNumero(resultado.area)} m² = {formatearNumero(resultado.ancho)} m × {formatearNumero(resultado.profundidadMedia)} m · velocidad {formatearNumero(resultado.velocidad, 3)} m/s
        </span>
      </div>
    );
  }

  // pH, oxígeno disuelto, temperatura
  const clase = claseDeParametro(resultado.tipo, resultado.clasificacion);
  const unidad = TIPOS_MUESTREO[resultado.tipo].unidad;
  return (
    <div className="resultado">
      <span className="resultado-valor">
        {formatearNumero(resultado.valor)} {unidad && <small>{unidad}</small>}
      </span>
      {clase && <ClaseBadge info={clase} />}
    </div>
  );
}
