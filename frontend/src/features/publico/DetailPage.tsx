import { useMemo, useState } from 'react';
import { Activity, ArrowLeft, BookOpen, CalendarClock, ChartLine, Gauge, Info, MapPin, ShieldAlert, SearchX, TestTube } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/client';
import type { RegistroHistorial } from '../../shared/api/types';
import { ClaseBadge, EscalaTurbidez, EstadoBadge, TipoBadge } from '../../shared/components/Estado';
import { GaleriaMedios } from '../../shared/components/Galeria';
import { GraficoTurbidez } from '../../shared/components/Graficos';
import { MapaCuerposAgua } from '../../shared/components/Maps';
import { usePageTitle } from '../../shared/hooks/hooks';
import { claseDeParametro, ESTADOS, esParametro, TIPOS_MUESTREO } from '../../shared/lib/domain';
import { formatearFecha, formatearFechaHora, formatearNumero, haceCuanto } from '../../shared/lib/format';
import { Alert, Card, EmptyState, ErrorState, LoadingBlock, Tabs } from '../../shared/ui';
import { useCuerpoPublico } from './queries';

function TablaTurbidez({ registros }: { registros: RegistroHistorial[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th className="col-num">Turbidez</th>
            <th>Clasificación</th>
          </tr>
        </thead>
        <tbody>
          {registros.map((r) =>
            r.resultado.tipo === 'TURBIDEZ' ? (
              <tr key={r.id}>
                <td>{formatearFechaHora(r.fecha)}</td>
                <td className="col-num cell-primary">{formatearNumero(r.resultado.ntu)} NTU</td>
                <td><EstadoBadge estado={r.resultado.clasificacion} /></td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  );
}

function TablaCaudal({ registros }: { registros: RegistroHistorial[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th className="col-num">Ancho</th>
            <th className="col-num">Prof. media</th>
            <th className="col-num">Velocidad</th>
            <th className="col-num">Área</th>
            <th className="col-num">Caudal</th>
          </tr>
        </thead>
        <tbody>
          {registros.map((r) =>
            r.resultado.tipo === 'CAUDAL' ? (
              <tr key={r.id}>
                <td>{formatearFechaHora(r.fecha)}</td>
                <td className="col-num">{formatearNumero(r.resultado.ancho)} m</td>
                <td className="col-num">{formatearNumero(r.resultado.profundidadMedia)} m</td>
                <td className="col-num">{formatearNumero(r.resultado.velocidad, 3)} m/s</td>
                <td className="col-num">{formatearNumero(r.resultado.area)} m²</td>
                <td className="col-num cell-primary">{formatearNumero(r.resultado.caudal, 3)} m³/s</td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  );
}

/** pH, oxígeno disuelto y temperatura: una sola tabla con su valoración cuando la tienen. */
function TablaParametros({ registros }: { registros: RegistroHistorial[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Parámetro</th>
            <th className="col-num">Valor</th>
            <th>Valoración</th>
          </tr>
        </thead>
        <tbody>
          {registros.map((r) => {
            if (!esParametro(r.tipo) || r.resultado.tipo === 'TURBIDEZ' || r.resultado.tipo === 'CAUDAL') return null;
            const info = TIPOS_MUESTREO[r.tipo];
            const clase = claseDeParametro(r.resultado.tipo, r.resultado.clasificacion);
            return (
              <tr key={r.id}>
                <td>{formatearFechaHora(r.fecha)}</td>
                <td className="cell-primary"><info.icono size={15} aria-hidden style={{ verticalAlign: '-2px', marginRight: 6 }} />{info.etiqueta}</td>
                <td className="col-num cell-primary">{formatearNumero(r.resultado.valor)} {info.unidad}</td>
                <td>{clase ? <ClaseBadge info={clase} /> : <span className="muted small">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

type Pestana = 'TURBIDEZ' | 'CAUDAL' | 'PARAMETROS';
const NOMBRE_PESTANA: Record<Pestana, string> = { TURBIDEZ: 'turbidez', CAUDAL: 'caudal', PARAMETROS: 'pH, oxígeno disuelto ni temperatura' };

export default function DetailPage() {
  const { id = '' } = useParams();
  const { data, isLoading, error, refetch } = useCuerpoPublico(id);
  const [pestana, setPestana] = useState<Pestana>('TURBIDEZ');
  usePageTitle(data?.nombre ?? 'Cuerpo de agua');

  const { turbidez, caudal, parametros } = useMemo(() => {
    const h = data?.historial ?? [];
    return {
      turbidez: h.filter((r) => r.tipo === 'TURBIDEZ'),
      caudal: h.filter((r) => r.tipo === 'CAUDAL'),
      parametros: h.filter((r) => esParametro(r.tipo)),
    };
  }, [data]);

  if (isLoading) return <div className="container"><LoadingBlock texto="Cargando información…" /></div>;

  if (error) {
    const noExiste = error instanceof ApiError && (error.status === 404 || error.status === 400);
    return (
      <div className="container section">
        {noExiste ? (
          <EmptyState icon={SearchX} titulo="No encontramos este cuerpo de agua" descripcion="Puede que ya no esté disponible o que el enlace sea incorrecto." accion={<Link to="/" className="btn btn-primary btn-md"><ArrowLeft size={16} /> Volver al inicio</Link>} />
        ) : (
          <ErrorState mensaje="No pudimos cargar este cuerpo de agua." onReintentar={() => refetch()} />
        )}
      </div>
    );
  }
  if (!data) return null;

  const info = ESTADOS[data.estado];
  const claseEnPestana = pestana === 'TURBIDEZ' ? turbidez : pestana === 'CAUDAL' ? caudal : parametros;
  const clasificacionActual = data.estado !== 'SIN_DATOS' && data.estado !== 'NO_DISPONIBLE' ? data.estado : null;

  return (
    <div className="container detail">
      <nav aria-label="Ruta de navegación" className="breadcrumbs">
        <Link to="/"><ArrowLeft size={14} aria-hidden style={{ verticalAlign: '-2px' }} /> Cuerpos de agua</Link>
      </nav>

      <header className="detail-head">
        <div className="row">
          <TipoBadge tipo={data.tipo} />
        </div>
        <h1>{data.nombre}</h1>
        <p className="muted detail-place">
          <MapPin size={16} aria-hidden /> {data.comunidad.nombre} · {data.municipio.nombre} · {data.departamento.nombre}
        </p>
      </header>

      <div className="detail-grid">
        <div className="stack-lg">
          <GaleriaMedios medios={data.medios} alt={data.nombre} />

          {(data.descripcion || data.articulo) && (
            <Card>
              <Card.Header titulo="Sobre este cuerpo de agua" icon={BookOpen} />
              <Card.Body className="prose">
                {data.descripcion && <p className="lead">{data.descripcion}</p>}
                {data.articulo && data.articulo.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
              </Card.Body>
            </Card>
          )}

          <Card>
            <Card.Header titulo="Historial de registros técnicos" descripcion="Solo se muestran análisis revisados y publicados." icon={Activity} />
            <Card.Body>
              {!data.historialDisponible && (
                <Alert tono="warning" titulo="Historial no disponible">
                  No pudimos consultar el historial en este momento. Inténtalo de nuevo en unos minutos.
                </Alert>
              )}
              {data.historialDisponible && data.historial.length === 0 && (
                <EmptyState icon={CalendarClock} titulo="Aún no hay registros publicados" descripcion="Cuando los técnicos realicen y se publiquen análisis, aparecerán aquí." />
              )}
              {data.historialDisponible && data.historial.length > 0 && (
                <div className="stack">
                  <Tabs
                    etiquetaAria="Tipo de análisis"
                    valor={pestana}
                    onCambiar={setPestana}
                    items={[
                      { valor: 'TURBIDEZ', etiqueta: 'Turbidez', icono: <ChartLine size={16} />, contador: turbidez.length },
                      { valor: 'CAUDAL', etiqueta: 'Caudal', icono: <Gauge size={16} />, contador: caudal.length },
                      { valor: 'PARAMETROS', etiqueta: 'pH, oxígeno y temperatura', icono: <TestTube size={16} />, contador: parametros.length },
                    ]}
                  />
                  {claseEnPestana.length === 0 ? (
                    <p className="muted" style={{ padding: 'var(--s-4) 0' }}>No hay análisis de {NOMBRE_PESTANA[pestana]} publicados.</p>
                  ) : pestana === 'TURBIDEZ' ? (
                    <>
                      <GraficoTurbidez historial={turbidez} />
                      <TablaTurbidez registros={turbidez} />
                    </>
                  ) : pestana === 'CAUDAL' ? (
                    <TablaCaudal registros={caudal} />
                  ) : (
                    <TablaParametros registros={parametros} />
                  )}
                </div>
              )}
            </Card.Body>
          </Card>
        </div>

        <aside className="stack detail-side">
          <Card className="status-card" style={{ ['--estado-color' as string]: info.color }}>
            <Card.Body className="stack">
              <span className="small muted">Estado actual del agua</span>
              <EstadoBadge estado={data.estado} grande />
              <p className="small muted">{info.descripcion}</p>
              {data.ntu !== null && (
                <div className="status-reading">
                  <span className="status-ntu">{formatearNumero(data.ntu)}</span>
                  <span className="muted">NTU</span>
                </div>
              )}
              {data.ultimaMedicion && (
                <p className="small muted">
                  <CalendarClock size={14} aria-hidden style={{ verticalAlign: '-2px' }} /> Último análisis: {formatearFecha(data.ultimaMedicion)} ({haceCuanto(data.ultimaMedicion)})
                </p>
              )}
              {data.estado === 'NO_DISPONIBLE' && (
                <Alert tono="warning">No pudimos consultar el estado ahora mismo.</Alert>
              )}
              <EscalaTurbidez ntu={data.ntu} clasificacion={clasificacionActual} />
            </Card.Body>
          </Card>

          <Card>
            <Card.Header titulo="Ubicación" icon={MapPin} />
            <Card.Body className="stack" style={{ padding: 0 }}>
              <MapaCuerposAgua
                altura={260}
                zoomScroll={false}
                puntos={[{ id: data.id, nombre: data.nombre, latitud: data.ubicacion.latitud, longitud: data.ubicacion.longitud, estado: data.estado }]}
              />
              <p className="small muted" style={{ padding: '0 var(--s-5) var(--s-4)' }}>
                {formatearNumero(data.ubicacion.latitud, 5)}, {formatearNumero(data.ubicacion.longitud, 5)}
              </p>
            </Card.Body>
          </Card>

          <Alert tono="info" titulo="¿Qué significa?">
            <span className="small">La turbidez indica cuántas partículas hay en suspensión. Valores altos pueden señalar contaminación.</span>
          </Alert>
          <Link to="/#turbidez" className="btn btn-secondary btn-md"><Info size={16} aria-hidden /> Conocer la escala completa</Link>
          <p className="small faint" style={{ display: 'flex', gap: 6 }}><ShieldAlert size={14} style={{ flexShrink: 0, marginTop: 3 }} aria-hidden /> Los datos informan sobre el estado del cuerpo de agua; no certifican su aptitud para el consumo.</p>
        </aside>
      </div>
    </div>
  );
}

