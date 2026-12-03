import { useMemo } from 'react';
import { ArrowRight, ClipboardCheck, ClipboardList, FlaskConical, Plus, Sparkles, Users, Waves } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../../shared/hooks/hooks';
import { estadoDeSalida } from '../../shared/lib/domain';
import { formatearNumero } from '../../shared/lib/format';
import { Alert, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, Skeleton, StatCard } from '../../shared/ui';
import { useAuth } from '../auth/AuthContext';
import { useCuerpos } from '../cuerpos/queries';
import { MuestreoCard, SalidaResumenCard } from '../salidas/componentes';
import { useMuestreosPendientes, useSalidas } from '../salidas/queries';
import { useUsuarios } from '../usuarios/queries';

function saludo(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function DashboardPage() {
  usePageTitle('Panel');
  const { usuario, esAdmin } = useAuth();
  const salidas = useSalidas();
  const pendientes = useMuestreosPendientes(esAdmin);
  const cuerpos = useCuerpos();
  const tecnicos = useUsuarios({ rol: 'TECNICO' });

  const { enCurso, proximas, recientes } = useMemo(() => {
    const lista = salidas.data ?? [];
    return {
      enCurso: lista.filter((s) => estadoDeSalida(s.fechaInicio, s.fechaFin) === 'EN_CURSO'),
      proximas: lista.filter((s) => estadoDeSalida(s.fechaInicio, s.fechaFin) === 'PROGRAMADA'),
      recientes: [...lista].sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio)).slice(0, 4),
    };
  }, [salidas.data]);

  const nombre = usuario?.nombre.split(' ')[0] ?? '';
  const cargando = salidas.isLoading;
  const valor = (n: number | undefined, cargandoEste = cargando) => (cargandoEste ? <Skeleton width={36} height={28} /> : formatearNumero(n ?? 0, 0));
  const cantidadPendientes = pendientes.data?.length ?? 0;

  return (
    <>
      <PageHeader
        titulo={`${saludo()}, ${nombre}`}
        descripcion={esAdmin ? 'Resumen de la operación: salidas de campo, análisis por revisar y estado del catálogo.' : 'Estas son tus salidas de campo. Entra a una en curso para registrar tus análisis.'}
        acciones={
          esAdmin && (
            <Link to="/panel/salidas/nueva" className="btn btn-primary btn-md"><Plus size={17} aria-hidden /> Nueva salida</Link>
          )
        }
      />

      <div className="stack-lg">
        <div className="stats-grid">
          <StatCard icon={ClipboardList} tono="success" valor={valor(enCurso.length)} etiqueta={esAdmin ? 'Salidas en curso' : 'Mis salidas en curso'} detalle={`${proximas.length} programada${proximas.length === 1 ? '' : 's'}`} to="/panel/salidas" />
          <StatCard icon={FlaskConical} tono="primary" valor={valor(salidas.data?.reduce((s, x) => s + x.totalMuestreos, 0))} etiqueta={esAdmin ? 'Análisis registrados' : 'Análisis en mis salidas'} detalle={`en ${formatearNumero(salidas.data?.length ?? 0, 0)} salidas`} />
          {esAdmin ? (
            <>
              <StatCard icon={ClipboardCheck} tono={cantidadPendientes > 0 ? 'warning' : 'neutral'} valor={valor(cantidadPendientes, pendientes.isLoading)} etiqueta="Por revisar y publicar" detalle={cantidadPendientes > 0 ? 'Requieren tu revisión' : 'Todo al día'} to="/panel/revision" />
              <StatCard icon={Waves} tono="info" valor={valor(cuerpos.data?.length, cuerpos.isLoading)} etiqueta="Cuerpos de agua activos" to="/panel/cuerpos-agua" />
              <StatCard icon={Users} tono="neutral" valor={valor(tecnicos.data?.length, tecnicos.isLoading)} etiqueta="Técnicos activos" to="/panel/usuarios" />
            </>
          ) : null}
        </div>

        {salidas.error && <ErrorState mensaje="No se pudieron cargar las salidas." onReintentar={() => salidas.refetch()} />}

        {esAdmin && cantidadPendientes > 0 && (
          <Card>
            <Card.Header
              titulo="Análisis esperando revisión"
              descripcion="Los técnicos ya los registraron; al publicarlos serán visibles en la página pública."
              icon={ClipboardCheck}
              accion={<Link to="/panel/revision" className="btn btn-subtle btn-sm">Revisar todos <ArrowRight size={14} aria-hidden /></Link>}
            />
            <Card.Body className="stack">
              {pendientes.data!.slice(0, 2).map((m) => (
                <MuestreoCard key={m.id} muestreo={m} contexto={<>Salida: {m.salida.descripcion}</>} />
              ))}
              {cantidadPendientes > 2 && <p className="muted small">y {cantidadPendientes - 2} más…</p>}
            </Card.Body>
          </Card>
        )}

        <section>
          <div className="row-between" style={{ marginBottom: 'var(--s-3)' }}>
            <h2>{esAdmin ? 'Salidas recientes' : 'Mis salidas'}</h2>
            <Link to="/panel/salidas" className="btn btn-ghost btn-sm">Ver todas <ArrowRight size={14} aria-hidden /></Link>
          </div>
          {cargando ? (
            <LoadingBlock />
          ) : recientes.length === 0 ? (
            <Card>
              <EmptyState
                icon={Sparkles}
                titulo={esAdmin ? 'Todavía no hay salidas de campo' : 'Aún no tienes salidas asignadas'}
                descripcion={esAdmin ? 'Programa la primera salida para que los técnicos empiecen a registrar análisis.' : 'Cuando un administrador te asigne a una salida, aparecerá aquí.'}
                accion={esAdmin ? <Link to="/panel/salidas/nueva" className="btn btn-primary btn-md"><Plus size={17} /> Programar salida</Link> : undefined}
              />
            </Card>
          ) : (
            <div className="outing-grid">
              {(esAdmin ? recientes : [...enCurso, ...proximas, ...recientes.filter((r) => !enCurso.includes(r) && !proximas.includes(r))].slice(0, 6)).map((s) => (
                <SalidaResumenCard key={s.id} salida={s} accion={!esAdmin && estadoDeSalida(s.fechaInicio, s.fechaFin) === 'EN_CURSO' ? 'Registrar análisis' : undefined} />
              ))}
            </div>
          )}
        </section>

        {esAdmin && (
          <Alert tono="info" titulo="Flujo de trabajo">
            <span className="small">1) Registra comunidades y cuerpos de agua · 2) Programa una salida con sus técnicos · 3) Los técnicos registran turbidez y caudal · 4) Tú revisas y publicas · 5) El público ve el estado actualizado.</span>
          </Alert>
        )}
      </div>
    </>
  );
}
