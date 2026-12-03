import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ArrowDown, Droplets, Leaf, Map as MapIcon, MapPin, Search, SearchX, ShieldCheck, TriangleAlert, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CuerpoAguaPublico, EstadoPublico, TipoCuerpoAgua } from '../../shared/api/types';
import { EscalaTurbidez, EstadoBadge, TipoBadge } from '../../shared/components/Estado';
import { MapaCuerposAgua } from '../../shared/components/Maps';
import { useDebouncedValue, usePageTitle } from '../../shared/hooks/hooks';
import { ESTADOS, LISTA_TIPOS, TIPOS_CUERPO, tipoDe } from '../../shared/lib/domain';
import { formatearNumero, haceCuanto, normalizar } from '../../shared/lib/format';
import { Button, EmptyState, ErrorState, FilterSelect, Input, Skeleton, Tabs } from '../../shared/ui';
import { useCuerposPublicos } from './queries';

type Orden = 'nombre' | 'reciente' | 'calidad';
const GRAVEDAD: Record<EstadoPublico, number> = { MUY_TURBIA: 0, TURBIA: 1, LIGERAMENTE_TURBIA: 2, CLARA: 3, MUY_CLARA: 4, SIN_DATOS: 5, NO_DISPONIBLE: 6 };

function Portada({ cuerpos }: { cuerpos: CuerpoAguaPublico[] }) {
  const aptos = cuerpos.filter((c) => ESTADOS[c.estado].apta === true).length;
  const alertas = cuerpos.filter((c) => ESTADOS[c.estado].apta === false).length;
  return (
    <section className="hero">
      <div className="hero-bg" aria-hidden>
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="hero-wave">
          <path d="M0,120 C240,200 480,40 720,110 C960,180 1200,60 1440,120 L1440,220 L0,220 Z" fill="var(--bg)" />
        </svg>
      </div>
      <div className="container hero-inner">
        <span className="hero-eyebrow">
          <Leaf size={14} aria-hidden /> Información pública, abierta y verificada
        </span>
        <h1 className="hero-title">Cuidemos nuestros cuerpos de agua</h1>
        <p className="hero-sub">
          Conoce en qué estado se encuentran los ríos, arroyos, lagos y humedales de tu comunidad. Cada dato proviene de mediciones en campo realizadas por técnicos y revisadas antes de publicarse.
        </p>
        <div className="row hero-cta">
          <a href="#cuerpos" className="btn btn-lg hero-btn-primary">
            Explorar cuerpos de agua <ArrowDown size={18} aria-hidden />
          </a>
          <a href="#turbidez" className="btn btn-lg hero-btn-ghost">
            ¿Cómo se mide la calidad?
          </a>
        </div>
        <dl className="hero-stats">
          <div>
            <dt>Cuerpos de agua monitoreados</dt>
            <dd>{formatearNumero(cuerpos.length, 0)}</dd>
          </div>
          <div>
            <dt>Con agua clara o muy clara</dt>
            <dd>{formatearNumero(aptos, 0)}</dd>
          </div>
          <div>
            <dt>Con alerta de turbidez</dt>
            <dd>{formatearNumero(alertas, 0)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function TarjetaCuerpo({ c }: { c: CuerpoAguaPublico }) {
  const { icono: IconoTipo } = tipoDe(c.tipo);
  return (
    <Link to={`/cuerpos-agua/${c.id}`} className="body-card">
      <div className="body-card-media">
        {c.imagenPrincipal ? (
          <img src={c.imagenPrincipal} alt={`Fotografía de ${c.nombre}`} loading="lazy" />
        ) : (
          <div className="body-card-placeholder" aria-hidden>
            <IconoTipo size={44} />
          </div>
        )}
        <EstadoBadge estado={c.estado} className="body-card-estado" />
      </div>
      <div className="body-card-body">
        <div className="row" style={{ gap: 8 }}>
          <TipoBadge tipo={c.tipo} />
        </div>
        <h3>{c.nombre}</h3>
        <p className="body-card-lugar muted">
          <MapPin size={14} aria-hidden /> {c.comunidad.nombre}, {c.municipio.nombre} · {c.departamento.nombre}
        </p>
        <p className="body-card-medicion small">
          {c.ultimaMedicion ? (
            <>
              <strong>{formatearNumero(c.ntu)} NTU</strong> <span className="muted">· {haceCuanto(c.ultimaMedicion)}</span>
            </>
          ) : (
            <span className="muted">Sin análisis publicados todavía</span>
          )}
        </p>
      </div>
    </Link>
  );
}

function CargandoTarjetas() {
  return (
    <div className="body-grid" aria-busy>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="body-card body-card-skeleton">
          <Skeleton height={170} radius={0} />
          <div className="body-card-body">
            <Skeleton width={70} height={22} radius={999} />
            <Skeleton width="70%" height={22} />
            <Skeleton width="90%" height={14} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  usePageTitle('Calidad del agua en tu comunidad');
  const { data, isLoading, error, refetch } = useCuerposPublicos();

  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<TipoCuerpoAgua | ''>('');
  const [departamento, setDepartamento] = useState('');
  const [estado, setEstado] = useState<EstadoPublico | ''>('');
  const [orden, setOrden] = useState<Orden>('nombre');
  const [vista, setVista] = useState<'tarjetas' | 'mapa'>('tarjetas');
  const busqueda = useDebouncedValue(texto, 200);

  const departamentos = useMemo(() => [...new Set((data ?? []).map((c) => c.departamento.nombre))].sort((a, b) => a.localeCompare(b)), [data]);

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda);
    const lista = (data ?? []).filter(
      (c) =>
        (!tipo || c.tipo === tipo) &&
        (!departamento || c.departamento.nombre === departamento) &&
        (!estado || c.estado === estado) &&
        (!q || normalizar(`${c.nombre} ${c.comunidad.nombre} ${c.municipio.nombre} ${c.departamento.nombre}`).includes(q)),
    );
    return [...lista].sort((a, b) => {
      if (orden === 'reciente') return (b.ultimaMedicion ?? '').localeCompare(a.ultimaMedicion ?? '');
      if (orden === 'calidad') return GRAVEDAD[a.estado] - GRAVEDAD[b.estado] || a.nombre.localeCompare(b.nombre);
      return a.nombre.localeCompare(b.nombre);
    });
  }, [data, busqueda, tipo, departamento, estado, orden]);

  const hayFiltros = !!(texto || tipo || departamento || estado);
  const limpiar = () => {
    setTexto('');
    setTipo('');
    setDepartamento('');
    setEstado('');
  };

  return (
    <>
      <Portada cuerpos={data ?? []} />

      <section id="cuerpos" className="container section">
        <div className="section-head">
          <div>
            <h2>Cuerpos de agua</h2>
            <p className="muted">Filtra por tipo, departamento o estado. El estado se determina por el último análisis de turbidez publicado.</p>
          </div>
          <Tabs
            etiquetaAria="Tipo de vista"
            variante="segmentado"
            valor={vista}
            onCambiar={setVista}
            items={[
              { valor: 'tarjetas', etiqueta: 'Tarjetas', icono: <LayoutGrid size={16} /> },
              { valor: 'mapa', etiqueta: 'Mapa', icono: <MapIcon size={16} /> },
            ]}
          />
        </div>

        <div className="filters">
          <Input className="search" iconoIzquierdo={<Search size={17} />} placeholder="Buscar por nombre o lugar…" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar cuerpo de agua" type="search" />
          <FilterSelect aria-label="Departamento" value={departamento} onChange={(e) => setDepartamento(e.target.value)} placeholder="Todos los departamentos">
            {departamentos.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </FilterSelect>
          <FilterSelect aria-label="Estado del agua" value={estado} onChange={(e) => setEstado(e.target.value as EstadoPublico | '')} placeholder="Todos los estados">
            {(Object.keys(ESTADOS) as EstadoPublico[]).filter((e) => e !== 'NO_DISPONIBLE').map((e) => (
              <option key={e} value={e}>{ESTADOS[e].etiqueta}</option>
            ))}
          </FilterSelect>
          <FilterSelect aria-label="Ordenar por" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
            <option value="nombre">Ordenar: nombre</option>
            <option value="calidad">Ordenar: peor calidad primero</option>
            <option value="reciente">Ordenar: análisis más reciente</option>
          </FilterSelect>
        </div>
        <div className="chips" role="group" aria-label="Filtrar por tipo">
          <button type="button" className="chip" aria-pressed={tipo === ''} onClick={() => setTipo('')}>Todos</button>
          {LISTA_TIPOS.map((t) => {
            const Icono = TIPOS_CUERPO[t].icono;
            return (
              <button key={t} type="button" className="chip" aria-pressed={tipo === t} onClick={() => setTipo(tipo === t ? '' : t)}>
                <Icono size={15} aria-hidden /> {TIPOS_CUERPO[t].plural}
              </button>
            );
          })}
        </div>

        <p className="results-count muted small" aria-live="polite">
          {isLoading ? 'Cargando…' : `${filtrados.length} ${filtrados.length === 1 ? 'resultado' : 'resultados'}`}
          {hayFiltros && !isLoading && (
            <button type="button" className="link-btn" onClick={limpiar}>Limpiar filtros</button>
          )}
        </p>

        {error ? (
          <ErrorState mensaje="No pudimos cargar los cuerpos de agua. Revisa tu conexión e inténtalo de nuevo." onReintentar={() => refetch()} />
        ) : isLoading ? (
          <CargandoTarjetas />
        ) : (data ?? []).length === 0 ? (
          <EmptyState icon={Droplets} titulo="Aún no hay cuerpos de agua registrados" descripcion="Cuando el equipo técnico registre y publique información, aparecerá aquí." />
        ) : filtrados.length === 0 ? (
          <EmptyState icon={SearchX} titulo="Sin resultados" descripcion="Ningún cuerpo de agua coincide con los filtros elegidos." accion={<Button variant="secondary" onClick={limpiar}>Limpiar filtros</Button>} />
        ) : vista === 'mapa' ? (
          <MapaCuerposAgua
            altura={540}
            puntos={filtrados.map((c) => ({
              id: c.id,
              nombre: c.nombre,
              latitud: c.ubicacion.latitud,
              longitud: c.ubicacion.longitud,
              estado: c.estado,
              detalle: `${c.municipio.nombre}, ${c.departamento.nombre}`,
              href: `/cuerpos-agua/${c.id}`,
            }))}
          />
        ) : (
          <div className="body-grid">
            {filtrados.map((c) => (
              <TarjetaCuerpo key={c.id} c={c} />
            ))}
          </div>
        )}
      </section>

      <section id="turbidez" className="info-band">
        <div className="container info-band-inner">
          <div className="info-band-text">
            <span className="hero-eyebrow eyebrow-dark">
              <ShieldCheck size={14} aria-hidden /> Entendiendo los datos
            </span>
            <h2>¿Qué es la turbidez y por qué importa?</h2>
            <p>
              La turbidez mide qué tan "nublada" está el agua por las partículas que lleva en suspensión (sedimentos, residuos orgánicos, sustancias químicas). Se expresa en <strong>NTU</strong>. Una turbidez alta puede indicar contaminación y, además, protege a bacterias y virus de la desinfección.
            </p>
            <p className="info-band-nota">
              <TriangleAlert size={16} aria-hidden /> Este sitio informa sobre el estado de los cuerpos de agua; no reemplaza el análisis bacteriológico ni químico antes de consumir agua.
            </p>
          </div>
          <div className="info-band-card">
            <EscalaTurbidez detallada />
          </div>
        </div>
      </section>
    </>
  );
}
