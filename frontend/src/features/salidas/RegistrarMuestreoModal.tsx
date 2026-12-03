import { useMemo, useState, type FormEvent } from 'react';
import { textoDeError } from '../../shared/api/client';
import type { CuerpoAguaEnSalida, DatosMuestreo, TipoMuestreo } from '../../shared/api/types';
import { ClaseBadge, EscalaTurbidez, EstadoBadge } from '../../shared/components/Estado';
import { useValidacionEnVivo } from '../../shared/hooks/hooks';
import {
  calcularCaudal,
  clasificarNtu,
  clasificarOxigeno,
  clasificarPh,
  CLASES_OXIGENO,
  CLASES_PH,
  esParametro,
  LISTA_TIPOS_MUESTREO,
  RANGOS_PARAMETRO,
  TIPOS_MUESTREO,
} from '../../shared/lib/domain';
import { formatearNumero } from '../../shared/lib/format';
import { Alert, Button, Field, Input, Modal, Select, Textarea, useToast } from '../../shared/ui';
import { useRegistrarMuestreo } from './queries';

const aNumero = (texto: string): number | null => {
  const limpio = texto.trim().replace(',', '.');
  if (limpio === '') return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
};

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  salidaId: string;
  cuerpos: CuerpoAguaEnSalida[];
  cuerpoInicial?: string;
}

/**
 * Formulario de registro de un análisis. Muestra una vista previa en vivo de la clasificación
 * (turbidez, pH, oxígeno disuelto) o del área y el caudal (Q = A × V); el servidor vuelve a
 * calcular y es quien decide el resultado final.
 */
export function RegistrarMuestreoModal({ abierto, onCerrar, salidaId, cuerpos, cuerpoInicial }: Props) {
  const toast = useToast();
  const registrar = useRegistrarMuestreo(salidaId);

  const [tipo, setTipo] = useState<TipoMuestreo>('TURBIDEZ');
  const [cuerpoId, setCuerpoId] = useState(cuerpoInicial ?? (cuerpos.length === 1 ? cuerpos[0].id : ''));
  const [ntu, setNtu] = useState('');
  const [ancho, setAncho] = useState('');
  const [profundidad, setProfundidad] = useState('');
  const [velocidad, setVelocidad] = useState('');
  const [valor, setValor] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const vNtu = aNumero(ntu);
  const vAncho = aNumero(ancho);
  const vProf = aNumero(profundidad);
  const vVel = aNumero(velocidad);
  const vValor = aNumero(valor);

  const previaTurbidez = vNtu !== null && vNtu >= 0 ? clasificarNtu(Math.round(vNtu * 100) / 100) : null;
  const previaCaudal = useMemo(
    () => (vAncho && vAncho > 0 && vProf && vProf > 0 && vVel !== null && vVel >= 0 ? calcularCaudal(vAncho, vProf, vVel) : null),
    [vAncho, vProf, vVel],
  );

  const parametro = esParametro(tipo) ? tipo : null;
  const rango = parametro ? RANGOS_PARAMETRO[parametro] : null;
  const valorEnRango = rango !== null && vValor !== null && vValor >= rango.min && vValor <= rango.max;
  const redondeado = vValor !== null ? Math.round(vValor * 100) / 100 : null;
  const clasePrevia =
    valorEnRango && redondeado !== null
      ? parametro === 'PH'
        ? CLASES_PH[clasificarPh(redondeado)]
        : parametro === 'OXIGENO_DISUELTO'
          ? CLASES_OXIGENO[clasificarOxigeno(redondeado)]
          : null
      : null;

  const validar = () => {
    const e: Record<string, string> = {};
    if (!cuerpoId) e.cuerpo = 'Elige el cuerpo de agua analizado.';
    if (tipo === 'TURBIDEZ') {
      if (vNtu === null) e.ntu = 'Ingresa la turbidez en NTU.';
      else if (vNtu < 0) e.ntu = 'La turbidez no puede ser negativa.';
    } else if (tipo === 'CAUDAL') {
      if (vAncho === null || vAncho <= 0) e.ancho = 'El ancho debe ser mayor a 0.';
      if (vProf === null || vProf <= 0) e.profundidad = 'La profundidad debe ser mayor a 0.';
      if (vVel === null || vVel < 0) e.velocidad = 'La velocidad no puede ser negativa.';
    } else if (rango) {
      if (vValor === null) e.valor = 'Ingresa el valor medido.';
      else if (!valorEnRango) e.valor = `Debe estar entre ${formatearNumero(rango.min, 0)} y ${formatearNumero(rango.max, 0)}.`;
    }
    if (observaciones.length > 1000) e.observaciones = 'Máximo 1000 caracteres.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const validarAlEnviar = useValidacionEnVivo(validar, [tipo, cuerpoId, ntu, ancho, profundidad, velocidad, valor, observaciones]);

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    setErrorServidor(null);
    if (!validarAlEnviar()) return;
    const base = { cuerpoAguaId: cuerpoId, tipo, observaciones: observaciones.trim() || undefined };
    const datos: DatosMuestreo =
      tipo === 'TURBIDEZ'
        ? { ...base, ntu: vNtu! }
        : tipo === 'CAUDAL'
          ? { ...base, ancho: vAncho!, profundidadMedia: vProf!, velocidad: vVel! }
          : { ...base, valor: vValor! };
    registrar.mutate(datos, {
      onSuccess: () => {
        toast.exito('Análisis registrado. Queda en revisión hasta que un administrador lo publique.');
        onCerrar();
      },
      onError: (e) => setErrorServidor(textoDeError(e)),
    });
  };

  const infoTipo = TIPOS_MUESTREO[tipo];

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Registrar análisis"
      descripcion="Los datos quedarán en revisión hasta que un administrador los publique."
      tamano="md"
      bloqueado={registrar.isPending}
      pie={
        <>
          <Button variant="secondary" onClick={onCerrar} disabled={registrar.isPending}>Cancelar</Button>
          <Button type="submit" form="form-muestreo" loading={registrar.isPending}>Guardar análisis</Button>
        </>
      }
    >
      <form id="form-muestreo" className="stack" onSubmit={alEnviar} noValidate>
        {errorServidor && <Alert tono="danger">{errorServidor}</Alert>}

        <Field label="Cuerpo de agua" required error={errores.cuerpo}>
          <Select value={cuerpoId} onChange={(e) => setCuerpoId(e.target.value)} placeholder="Selecciona…">
            {cuerpos.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre} — {c.comunidad.nombre}</option>
            ))}
          </Select>
        </Field>

        <div>
          <span className="field-label" id="etiqueta-tipo">Tipo de análisis</span>
          <div className="option-cards" role="group" aria-labelledby="etiqueta-tipo" style={{ marginTop: 6 }}>
            {LISTA_TIPOS_MUESTREO.map((t) => {
              const { etiqueta, descripcion, icono: Icono } = TIPOS_MUESTREO[t];
              return (
                <button key={t} type="button" className="option-card" aria-pressed={tipo === t} onClick={() => setTipo(t)}>
                  <strong><Icono size={17} aria-hidden /> {etiqueta}</strong>
                  <span className="small muted">{descripcion}</span>
                </button>
              );
            })}
          </div>
        </div>

        {tipo === 'TURBIDEZ' && (
          <>
            <Field label="Turbidez (NTU)" required error={errores.ntu} hint="Se redondea a 2 decimales. Puedes usar coma o punto.">
              <Input inputMode="decimal" placeholder="Ej. 12,5" value={ntu} onChange={(e) => setNtu(e.target.value)} />
            </Field>
            <div className="preview-box" aria-live="polite">
              {previaTurbidez ? (
                <>
                  <div className="row-between">
                    <span className="small muted">Clasificación resultante</span>
                    <EstadoBadge estado={previaTurbidez} grande />
                  </div>
                  <EscalaTurbidez ntu={vNtu} clasificacion={previaTurbidez} />
                </>
              ) : (
                <p className="small muted">Escribe el valor para ver la clasificación del agua.</p>
              )}
            </div>
          </>
        )}

        {tipo === 'CAUDAL' && (
          <>
            <div className="form-grid">
              <Field label="Ancho (m)" required error={errores.ancho}>
                <Input inputMode="decimal" placeholder="Ej. 5" value={ancho} onChange={(e) => setAncho(e.target.value)} />
              </Field>
              <Field label="Profundidad media (m)" required error={errores.profundidad}>
                <Input inputMode="decimal" placeholder="Ej. 1,5" value={profundidad} onChange={(e) => setProfundidad(e.target.value)} />
              </Field>
              <Field label="Velocidad media (m/s)" required error={errores.velocidad} className="span-2">
                <Input inputMode="decimal" placeholder="Ej. 0,8" value={velocidad} onChange={(e) => setVelocidad(e.target.value)} />
              </Field>
            </div>
            <div className="preview-box" aria-live="polite">
              {previaCaudal ? (
                <div className="stack" style={{ gap: 6 }}>
                  <p className="small muted">A = ancho × profundidad media = <strong>{formatearNumero(previaCaudal.area, 3)} m²</strong></p>
                  <p className="small muted">Q = A × V = <strong className="preview-big">{formatearNumero(previaCaudal.caudal, 3)} m³/s</strong></p>
                </div>
              ) : (
                <p className="small muted">Completa los tres valores para calcular el área y el caudal (Q = A × V).</p>
              )}
            </div>
          </>
        )}

        {parametro && rango && (
          <>
            <Field label={`${infoTipo.etiqueta}${infoTipo.unidad ? ` (${infoTipo.unidad})` : ''}`} required error={errores.valor} hint={rango.ayuda}>
              <Input inputMode="decimal" placeholder={`Ej. ${rango.ejemplo}`} value={valor} onChange={(e) => setValor(e.target.value)} />
            </Field>
            <div className="preview-box" aria-live="polite">
              {valorEnRango && redondeado !== null ? (
                clasePrevia ? (
                  <>
                    <div className="row-between">
                      <span className="small muted">Valoración resultante</span>
                      <ClaseBadge info={clasePrevia} grande />
                    </div>
                    <p className="small muted">{clasePrevia.descripcion}</p>
                  </>
                ) : (
                  <p className="small muted">
                    Se registrará <strong>{formatearNumero(redondeado)} {infoTipo.unidad}</strong>. La temperatura no se clasifica: depende del clima y la altitud del sitio.
                  </p>
                )
              ) : (
                <p className="small muted">Escribe el valor para ver cómo se valora.</p>
              )}
            </div>
          </>
        )}

        <Field label="Observaciones" hint="Opcional: condiciones del muestreo, clima, olor, color…" error={errores.observaciones}>
          <Textarea rows={3} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={1100} />
        </Field>
      </form>
    </Modal>
  );
}
