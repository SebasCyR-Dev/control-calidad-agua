import { useState } from 'react';
import { CalendarDays, CheckCircle2, ClipboardPlus, ImagePlus, Trash2, User, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { textoDeError } from '../../shared/api/client';
import type { Medio, MuestreoVista, SalidaVista } from '../../shared/api/types';
import { MiniaturasMedios } from '../../shared/components/Galeria';
import { ResultadoView } from '../../shared/components/Resultado';
import { estadoDeSalida, ETIQUETA_SALIDA, TIPOS_MUESTREO } from '../../shared/lib/domain';
import { formatearFechaHora, formatearRango } from '../../shared/lib/format';
import { AvatarGroup, Badge, Button, ConfirmDialog, Dropzone, useToast, validarArchivo } from '../../shared/ui';
import { useAuth } from '../auth/AuthContext';
import { useEliminarMuestreo, usePublicarMuestreo, useQuitarMedioMuestreo, useSubirMedioMuestreo } from './queries';

/** Etiqueta de estado de una salida (programada / en curso / finalizada) calculada por sus fechas. */
export function EstadoSalidaBadge({ salida }: { salida: Pick<SalidaVista, 'fechaInicio' | 'fechaFin'> }) {
  const { etiqueta, tono } = ETIQUETA_SALIDA[estadoDeSalida(salida.fechaInicio, salida.fechaFin)];
  return <Badge tono={tono}>{etiqueta}</Badge>;
}

/** Tarjeta resumen de una salida (usada en el panel y en listados). */
export function SalidaResumenCard({ salida, accion }: { salida: SalidaVista; accion?: string }) {
  return (
    <Link to={`/panel/salidas/${salida.id}`} className="outing-card">
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <EstadoSalidaBadge salida={salida} />
        <AvatarGroup nombres={salida.tecnicos.map((t) => t.nombre)} />
      </div>
      <h3>{salida.descripcion}</h3>
      <p className="muted small">
        <CalendarDays size={14} aria-hidden style={{ verticalAlign: '-2px' }} /> {formatearRango(salida.fechaInicio, salida.fechaFin)}
      </p>
      <div className="chips-static">
        {salida.cuerposAgua.slice(0, 3).map((c) => (
          <Badge key={c.id} tono="neutral">{c.nombre}</Badge>
        ))}
        {salida.cuerposAgua.length > 3 && <Badge tono="neutral">+{salida.cuerposAgua.length - 3}</Badge>}
      </div>
      <div className="outing-card-foot small">
        <span className="muted">{salida.totalMuestreos} {salida.totalMuestreos === 1 ? 'análisis' : 'análisis'}</span>
        {accion && <strong style={{ color: 'var(--primary)' }}>{accion} →</strong>}
      </div>
    </Link>
  );
}

interface MuestreoCardProps {
  muestreo: MuestreoVista;
  /** Muestra el nombre del cuerpo de agua (en listas que mezclan varios). */
  mostrarCuerpo?: boolean;
  /** Información extra bajo el título (p. ej. la salida a la que pertenece). */
  contexto?: React.ReactNode;
}

/**
 * Tarjeta de un análisis. Muestra resultado, estado, técnico y evidencias, y ofrece
 * las acciones que corresponden al rol (publicar, eliminar borrador, agregar/quitar evidencias).
 */
export function MuestreoCard({ muestreo, mostrarCuerpo = true, contexto }: MuestreoCardProps) {
  const { usuario, esAdmin } = useAuth();
  const toast = useToast();
  const publicar = usePublicarMuestreo();
  const eliminar = useEliminarMuestreo();
  const subir = useSubirMedioMuestreo(muestreo.id);
  const quitar = useQuitarMedioMuestreo(muestreo.id);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [mostrarSubida, setMostrarSubida] = useState(false);

  const esBorrador = muestreo.estado === 'BORRADOR';
  const esDueno = usuario?.id === muestreo.tecnico.id;
  const puedeEliminar = esBorrador && (esAdmin || esDueno);
  const puedeEvidencias = esBorrador && esDueno;
  const TipoIcono = TIPOS_MUESTREO[muestreo.tipo].icono;

  const alPublicar = () =>
    publicar.mutate(muestreo.id, {
      onSuccess: () => toast.exito('Análisis publicado: ya es visible en la página pública.'),
      onError: (e) => toast.error(textoDeError(e)),
    });

  const alSubir = async (archivos: File[]) => {
    const validos: File[] = [];
    for (const a of archivos) {
      const problema = validarArchivo(a);
      if (problema) toast.error(problema);
      else validos.push(a);
    }
    let subidos = 0;
    for (const a of validos) {
      try {
        await subir.mutateAsync(a);
        subidos++;
      } catch (e) {
        toast.error(`No se pudo subir "${a.name}": ${textoDeError(e)}`);
      }
    }
    if (subidos > 0) toast.exito(subidos === 1 ? 'Evidencia agregada.' : `${subidos} evidencias agregadas.`);
    setMostrarSubida(false);
  };

  const alQuitar = (medio: Medio) =>
    quitar.mutate(medio.id, { onSuccess: () => toast.info('Archivo eliminado.'), onError: (e) => toast.error(textoDeError(e)) });

  return (
    <article className="sample-card" data-estado={muestreo.estado}>
      <header className="sample-card-head">
        <span className="sample-type" aria-hidden>
          <TipoIcono size={20} />
        </span>
        <div className="grow">
          <h4>
            {TIPOS_MUESTREO[muestreo.tipo].etiqueta}
            {mostrarCuerpo && <span className="muted"> · {muestreo.cuerpoAgua.nombre}</span>}
          </h4>
          {contexto && <div className="small muted">{contexto}</div>}
        </div>
        {esBorrador ? (
          <Badge tono="warning" icon={ClipboardPlus}>En revisión</Badge>
        ) : (
          <Badge tono="success" icon={CheckCircle2}>Publicado</Badge>
        )}
      </header>

      <ResultadoView resultado={muestreo.resultado} />

      {muestreo.observaciones && <p className="sample-notes small">“{muestreo.observaciones}”</p>}

      {muestreo.medios.length > 0 && (
        <MiniaturasMedios
          medios={muestreo.medios}
          alt={`Evidencia de ${TIPOS_MUESTREO[muestreo.tipo].etiqueta.toLowerCase()} en ${muestreo.cuerpoAgua.nombre}`}
          renderAccion={
            puedeEvidencias
              ? (m) => (
                  <button type="button" className="thumb-remove" onClick={() => alQuitar(m)} aria-label="Quitar archivo" title="Quitar archivo">
                    <X size={12} aria-hidden />
                  </button>
                )
              : undefined
          }
        />
      )}

      {puedeEvidencias && mostrarSubida && <Dropzone onArchivos={alSubir} ocupado={subir.isPending} />}

      <footer className="sample-card-foot">
        <span className="small muted">
          <User size={13} aria-hidden style={{ verticalAlign: '-2px' }} /> {muestreo.tecnico.nombre} · {formatearFechaHora(muestreo.fecha)}
          {muestreo.publicadoEn && <> · publicado {formatearFechaHora(muestreo.publicadoEn)}</>}
        </span>
        <div className="row" style={{ gap: 6 }}>
          {puedeEvidencias && !mostrarSubida && (
            <Button size="sm" variant="ghost" icon={<ImagePlus size={15} />} onClick={() => setMostrarSubida(true)}>
              Evidencias
            </Button>
          )}
          {puedeEliminar && (
            <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => setConfirmarEliminar(true)} aria-label="Eliminar análisis">
              Eliminar
            </Button>
          )}
          {esAdmin && esBorrador && (
            <Button size="sm" icon={<CheckCircle2 size={15} />} onClick={alPublicar} loading={publicar.isPending}>
              Publicar
            </Button>
          )}
        </div>
      </footer>

      <ConfirmDialog
        abierto={confirmarEliminar}
        titulo="Eliminar análisis"
        peligroso
        confirmar="Eliminar"
        cargando={eliminar.isPending}
        mensaje="Se eliminará este análisis en borrador junto con sus evidencias. Esta acción no se puede deshacer."
        onCancelar={() => setConfirmarEliminar(false)}
        onConfirmar={() =>
          eliminar.mutate(muestreo.id, {
            onSuccess: () => {
              setConfirmarEliminar(false);
              toast.info('Análisis eliminado.');
            },
            onError: (e) => {
              setConfirmarEliminar(false);
              toast.error(textoDeError(e));
            },
          })
        }
      />
    </article>
  );
}
