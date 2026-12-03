import { useMemo, useState } from 'react';
import { CalendarDays, ClipboardList, FlaskConical, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, textoDeError } from '../../shared/api/client';
import { usePageTitle } from '../../shared/hooks/hooks';
import { formatearRango } from '../../shared/lib/format';
import { Alert, Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, LoadingBlock, PageHeader, useToast } from '../../shared/ui';
import { useAuth } from '../auth/AuthContext';
import { EstadoSalidaBadge, MuestreoCard } from './componentes';
import { RegistrarMuestreoModal } from './RegistrarMuestreoModal';
import { useEliminarSalida, useSalida } from './queries';
import { estadoDeSalida } from '../../shared/lib/domain';

export default function SalidaDetailPage() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const toast = useToast();
  const { usuario, esAdmin } = useAuth();
  const { data: salida, isLoading, error, refetch } = useSalida(id);
  const eliminar = useEliminarSalida();
  usePageTitle(salida?.descripcion ?? 'Salida de campo');

  const [registrando, setRegistrando] = useState<{ cuerpoId?: string } | null>(null);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);

  const porCuerpo = useMemo(() => {
    const mapa = new Map<string, NonNullable<typeof salida>['muestreos']>();
    for (const m of salida?.muestreos ?? []) mapa.set(m.cuerpoAgua.id, [...(mapa.get(m.cuerpoAgua.id) ?? []), m]);
    return mapa;
  }, [salida]);

  if (isLoading) return <LoadingBlock />;
  if (error) {
    if (error instanceof ApiError && error.status === 403) {
      return <EmptyState icon={ClipboardList} titulo="No estás asignado a esta salida" descripcion="Solo los técnicos asignados pueden ver esta salida de campo." accion={<Link to="/panel/salidas" className="btn btn-primary btn-md">Ver mis salidas</Link>} />;
    }
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return <EmptyState icon={ClipboardList} titulo="Salida no encontrada" descripcion="Puede que haya sido eliminada." accion={<Link to="/panel/salidas" className="btn btn-primary btn-md">Volver a las salidas</Link>} />;
    }
    return <ErrorState mensaje={textoDeError(error)} onReintentar={() => refetch()} />;
  }
  if (!salida) return null;

  const estaAsignado = !!usuario && salida.tecnicos.some((t) => t.id === usuario.id);
  const puedeRegistrar = estaAsignado && !esAdmin;
  const finalizada = estadoDeSalida(salida.fechaInicio, salida.fechaFin) === 'FINALIZADA';

  return (
    <>
      <PageHeader
        titulo={salida.descripcion}
        migas={[{ etiqueta: esAdmin ? 'Salidas de campo' : 'Mis salidas', a: '/panel/salidas' }, { etiqueta: 'Detalle' }]}
        acciones={
          <>
            {puedeRegistrar && <Button icon={<Plus size={17} />} onClick={() => setRegistrando({})}>Registrar análisis</Button>}
            {esAdmin && (
              <>
                {salida.editable ? (
                  <Link to={`/panel/salidas/${salida.id}/editar`} className="btn btn-secondary btn-md"><Pencil size={16} aria-hidden /> Editar</Link>
                ) : null}
                {salida.editable && <Button variant="secondary" icon={<Trash2 size={16} />} onClick={() => setConfirmarEliminar(true)}>Eliminar</Button>}
              </>
            )}
          </>
        }
      />

      {esAdmin && !salida.editable && (
        <Alert tono="info" className="mb">Esta salida ya tiene análisis registrados, por eso no se puede editar ni eliminar. Revisa y publica los análisis desde la sección <Link to="/panel/revision">Revisión</Link>.</Alert>
      )}
      {puedeRegistrar && finalizada && (
        <Alert tono="warning" className="mb" titulo="Esta salida ya finalizó">Aún puedes registrar análisis pendientes, pero verifica que correspondan a esta salida.</Alert>
      )}

      <div className="detail-columns">
        <div className="stack-lg">
          {salida.cuerposAgua.map((cuerpo) => {
            const lista = porCuerpo.get(cuerpo.id) ?? [];
            return (
              <Card key={cuerpo.id}>
                <Card.Header
                  titulo={cuerpo.nombre}
                  descripcion={`${cuerpo.comunidad.nombre} · ${cuerpo.municipio.nombre} · ${cuerpo.departamento.nombre}`}
                  icon={MapPin}
                  accion={
                    puedeRegistrar && (
                      <Button size="sm" variant="subtle" icon={<Plus size={15} />} onClick={() => setRegistrando({ cuerpoId: cuerpo.id })}>
                        Registrar
                      </Button>
                    )
                  }
                />
                <Card.Body className="stack">
                  {lista.length === 0 ? (
                    <p className="muted small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><FlaskConical size={16} aria-hidden /> Aún no se registraron análisis para este cuerpo de agua.</p>
                  ) : (
                    lista.map((m) => <MuestreoCard key={m.id} muestreo={m} mostrarCuerpo={false} />)
                  )}
                </Card.Body>
              </Card>
            );
          })}
        </div>

        <aside className="stack">
          <Card>
            <Card.Header titulo="Resumen" />
            <Card.Body className="stack">
              <div className="row-between"><span className="muted small">Estado</span><EstadoSalidaBadge salida={salida} /></div>
              <div className="row-between"><span className="muted small"><CalendarDays size={14} aria-hidden style={{ verticalAlign: '-2px' }} /> Fechas</span><strong className="small">{formatearRango(salida.fechaInicio, salida.fechaFin)}</strong></div>
              <div className="row-between"><span className="muted small">Análisis registrados</span><Badge tono="primary">{salida.totalMuestreos}</Badge></div>
            </Card.Body>
          </Card>
          <Card>
            <Card.Header titulo="Técnicos asignados" icon={Users} />
            <Card.Body className="stack">
              {salida.tecnicos.map((t) => (
                <div key={t.id} className="row" style={{ flexWrap: 'nowrap' }}>
                  <Avatar nombre={t.nombre} size={34} />
                  <div className="grow">
                    <div className="cell-primary">{t.nombre}</div>
                    {!t.activo && <span className="cell-secondary">Usuario dado de baja</span>}
                  </div>
                </div>
              ))}
            </Card.Body>
          </Card>
        </aside>
      </div>

      {registrando && (
        <RegistrarMuestreoModal abierto onCerrar={() => setRegistrando(null)} salidaId={salida.id} cuerpos={salida.cuerposAgua} cuerpoInicial={registrando.cuerpoId} />
      )}

      <ConfirmDialog
        abierto={confirmarEliminar}
        titulo="Eliminar salida de campo"
        peligroso
        confirmar="Eliminar"
        cargando={eliminar.isPending}
        mensaje="Se eliminará esta salida. Solo es posible porque aún no tiene análisis registrados."
        onCancelar={() => setConfirmarEliminar(false)}
        onConfirmar={() =>
          eliminar.mutate(salida.id, {
            onSuccess: () => {
              toast.exito('Salida de campo eliminada.');
              navegar('/panel/salidas', { replace: true });
            },
            onError: (e) => {
              setConfirmarEliminar(false);
              toast.error(textoDeError(e));
            },
          })
        }
      />
    </>
  );
}
