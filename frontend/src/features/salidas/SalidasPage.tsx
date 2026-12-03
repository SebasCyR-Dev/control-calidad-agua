import { useState } from 'react';
import { CalendarSearch, ClipboardList, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { textoDeError } from '../../shared/api/client';
import type { SalidaVista } from '../../shared/api/types';
import { usePageTitle } from '../../shared/hooks/hooks';
import { formatearRango } from '../../shared/lib/format';
import { AvatarGroup, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, FilterSelect, IconButton, Input, LoadingBlock, PageHeader, useToast } from '../../shared/ui';
import { useAuth } from '../auth/AuthContext';
import { useCuerpos } from '../cuerpos/queries';
import { useDepartamentos } from '../localidades/queries';
import { useUsuarios } from '../usuarios/queries';
import { EstadoSalidaBadge } from './componentes';
import { useEliminarSalida, useSalidas, type FiltrosSalidas } from './queries';

export default function SalidasPage() {
  const { esAdmin } = useAuth();
  usePageTitle(esAdmin ? 'Salidas de campo' : 'Mis salidas de campo');
  const toast = useToast();

  const [filtros, setFiltros] = useState<FiltrosSalidas>({});
  const cambiar = (campo: keyof FiltrosSalidas, valor: string) => setFiltros((f) => ({ ...f, [campo]: valor || undefined }));

  const { data, isLoading, error, refetch } = useSalidas(filtros);
  const departamentos = useDepartamentos();
  const cuerpos = useCuerpos();
  const tecnicos = useUsuarios({ rol: 'TECNICO' });
  const eliminar = useEliminarSalida();
  const [aEliminar, setAEliminar] = useState<SalidaVista | null>(null);

  const hayFiltros = Object.values(filtros).some(Boolean);

  const confirmarEliminar = () =>
    aEliminar &&
    eliminar.mutate(aEliminar.id, {
      onSuccess: () => {
        toast.exito('Salida de campo eliminada.');
        setAEliminar(null);
      },
      onError: (e) => {
        toast.error(textoDeError(e));
        setAEliminar(null);
      },
    });

  return (
    <>
      <PageHeader
        titulo={esAdmin ? 'Salidas de campo' : 'Mis salidas de campo'}
        descripcion={esAdmin ? 'Programa las salidas, asigna técnicos y cuerpos de agua, y consulta los análisis realizados.' : 'Salidas en las que fuiste asignado. Entra a una para registrar tus análisis.'}
        acciones={esAdmin && <Link to="/panel/salidas/nueva" className="btn btn-primary btn-md"><Plus size={17} aria-hidden /> Nueva salida</Link>}
      />

      <Card className="card-flush">
        <div className="toolbar" role="search">
          {esAdmin && (
            <>
              <FilterSelect aria-label="Departamento" value={filtros.departamentoId ?? ''} onChange={(e) => cambiar('departamentoId', e.target.value)} placeholder="Todos los departamentos">
                {departamentos.data?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </FilterSelect>
              <FilterSelect aria-label="Cuerpo de agua" value={filtros.cuerpoAguaId ?? ''} onChange={(e) => cambiar('cuerpoAguaId', e.target.value)} placeholder="Todos los cuerpos de agua">
                {cuerpos.data?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </FilterSelect>
              <FilterSelect aria-label="Técnico" value={filtros.tecnicoId ?? ''} onChange={(e) => cambiar('tecnicoId', e.target.value)} placeholder="Todos los técnicos">
                {tecnicos.data?.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </FilterSelect>
            </>
          )}
          <Field label="Desde" className="filter-date"><Input type="date" value={filtros.desde ?? ''} onChange={(e) => cambiar('desde', e.target.value)} /></Field>
          <Field label="Hasta" className="filter-date"><Input type="date" value={filtros.hasta ?? ''} onChange={(e) => cambiar('hasta', e.target.value)} /></Field>
          {hayFiltros && <Button variant="ghost" size="sm" onClick={() => setFiltros({})}>Limpiar</Button>}
        </div>

        {isLoading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState mensaje={textoDeError(error)} onReintentar={() => refetch()} />
        ) : (data ?? []).length === 0 ? (
          <EmptyState
            icon={hayFiltros ? CalendarSearch : ClipboardList}
            titulo={hayFiltros ? 'Sin resultados' : esAdmin ? 'Aún no hay salidas de campo' : 'No tienes salidas asignadas'}
            descripcion={hayFiltros ? 'Ninguna salida coincide con los filtros elegidos.' : esAdmin ? 'Programa la primera salida para que los técnicos puedan registrar análisis.' : 'Cuando un administrador te asigne a una salida aparecerá aquí.'}
            accion={!hayFiltros && esAdmin ? <Link to="/panel/salidas/nueva" className="btn btn-primary btn-md"><Plus size={17} /> Nueva salida</Link> : undefined}
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Salida</th>
                  <th>Fechas</th>
                  <th>Cuerpos de agua</th>
                  <th>Técnicos</th>
                  <th className="col-num">Análisis</th>
                  <th className="col-actions"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {data!.map((s) => (
                  <tr key={s.id}>
                    <td className="cell-wide" style={{ maxWidth: 340 }}>
                      <div className="cell-primary"><Link to={`/panel/salidas/${s.id}`}>{s.descripcion}</Link></div>
                    </td>
                    <td className="nowrap">
                      <div>{formatearRango(s.fechaInicio, s.fechaFin)}</div>
                      <EstadoSalidaBadge salida={s} />
                    </td>
                    <td>
                      <div className="chips-static">
                        {s.cuerposAgua.slice(0, 2).map((c) => <Badge key={c.id} tono="neutral">{c.nombre}</Badge>)}
                        {s.cuerposAgua.length > 2 && <Badge tono="neutral">+{s.cuerposAgua.length - 2}</Badge>}
                      </div>
                    </td>
                    <td><AvatarGroup nombres={s.tecnicos.map((t) => t.nombre)} /></td>
                    <td className="col-num">{s.totalMuestreos}</td>
                    <td className="col-actions">
                      <Link to={`/panel/salidas/${s.id}`} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ver ${s.descripcion}`} title="Ver detalle"><Eye size={17} aria-hidden /></Link>
                      {esAdmin && (
                        <>
                          {s.editable ? (
                            <Link to={`/panel/salidas/${s.id}/editar`} className="btn btn-ghost btn-sm btn-icon" aria-label="Editar" title="Editar"><Pencil size={16} aria-hidden /></Link>
                          ) : (
                            <IconButton label="Ya tiene análisis: no se puede editar" size="sm" disabled><Pencil size={16} /></IconButton>
                          )}
                          <IconButton label={s.editable ? 'Eliminar' : 'Ya tiene análisis: no se puede eliminar'} size="sm" disabled={!s.editable} onClick={() => setAEliminar(s)}><Trash2 size={16} /></IconButton>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        abierto={!!aEliminar}
        titulo="Eliminar salida de campo"
        peligroso
        confirmar="Eliminar"
        cargando={eliminar.isPending}
        mensaje={<>Se eliminará la salida <strong>“{aEliminar?.descripcion}”</strong>. Solo es posible porque aún no tiene análisis registrados.</>}
        onCancelar={() => setAEliminar(null)}
        onConfirmar={confirmarEliminar}
      />
    </>
  );
}
