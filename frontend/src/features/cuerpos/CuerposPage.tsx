import { useMemo, useState } from 'react';
import { Droplets, Eye, EyeOff, ImageOff, MapPin, Pencil, Plus, Power, PowerOff, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { textoDeError } from '../../shared/api/client';
import type { CuerpoAguaResumen, TipoCuerpoAgua } from '../../shared/api/types';
import { TipoBadge } from '../../shared/components/Estado';
import { useDebouncedValue, usePageTitle } from '../../shared/hooks/hooks';
import { LISTA_TIPOS, TIPOS_CUERPO } from '../../shared/lib/domain';
import { formatearNumero, normalizar } from '../../shared/lib/format';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, FilterSelect, IconButton, Input, LoadingBlock, PageHeader, useToast } from '../../shared/ui';
import { useDepartamentos } from '../localidades/queries';
import { useCuerpos, useEditarCuerpo } from './queries';

export default function CuerposPage() {
  usePageTitle('Cuerpos de agua');
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [departamentoId, setDepartamentoId] = useState('');
  const [tipo, setTipo] = useState<TipoCuerpoAgua | ''>('');
  const [inactivos, setInactivos] = useState(false);
  const busqueda = useDebouncedValue(texto, 200);

  const departamentos = useDepartamentos();
  const { data, isLoading, error, refetch } = useCuerpos({ departamentoId: departamentoId || undefined, tipo: tipo || undefined, inactivos });
  const editar = useEditarCuerpo();
  const [cambiando, setCambiando] = useState<CuerpoAguaResumen | null>(null);

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda);
    return (data ?? []).filter((c) => !q || normalizar(`${c.nombre} ${c.comunidad.nombre} ${c.municipio.nombre}`).includes(q));
  }, [data, busqueda]);

  const confirmarCambio = () => {
    if (!cambiando) return;
    const reactivar = !cambiando.activo;
    editar.mutate(
      { id: cambiando.id, activo: reactivar },
      {
        onSuccess: () => {
          toast.exito(reactivar ? `“${cambiando.nombre}” fue reactivado.` : `“${cambiando.nombre}” fue dado de baja y ya no aparece en el sitio público.`);
          setCambiando(null);
        },
        onError: (e) => {
          toast.error(textoDeError(e));
          setCambiando(null);
        },
      },
    );
  };

  return (
    <>
      <PageHeader
        titulo="Cuerpos de agua"
        descripcion="Ríos, arroyos, lagos y humedales asignados a comunidades, con su ubicación, galería y artículo informativo."
        acciones={<Link to="/panel/cuerpos-agua/nuevo" className="btn btn-primary btn-md"><Plus size={17} aria-hidden /> Nuevo cuerpo de agua</Link>}
      />

      <Card className="card-flush">
        <div className="toolbar" role="search">
          <Input className="search" type="search" iconoIzquierdo={<Search size={17} />} placeholder="Buscar por nombre o comunidad…" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar cuerpo de agua" />
          <FilterSelect aria-label="Departamento" value={departamentoId} onChange={(e) => setDepartamentoId(e.target.value)} placeholder="Todos los departamentos">
            {departamentos.data?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </FilterSelect>
          <FilterSelect aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoCuerpoAgua | '')} placeholder="Todos los tipos">
            {LISTA_TIPOS.map((t) => <option key={t} value={t}>{TIPOS_CUERPO[t].etiqueta}</option>)}
          </FilterSelect>
          <label className="check-inline">
            <input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} />
            Mostrar dados de baja
          </label>
        </div>

        {isLoading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState mensaje={textoDeError(error)} onReintentar={() => refetch()} />
        ) : filtrados.length === 0 ? (
          <EmptyState
            icon={Droplets}
            titulo={(data ?? []).length === 0 ? 'Aún no hay cuerpos de agua' : 'Sin resultados'}
            descripcion={(data ?? []).length === 0 ? 'Registra el primero: elige su comunidad, ubícalo en el mapa y súbele fotos.' : 'Ningún cuerpo de agua coincide con los filtros.'}
            accion={(data ?? []).length === 0 ? <Link to="/panel/cuerpos-agua/nuevo" className="btn btn-primary btn-md"><Plus size={17} /> Registrar cuerpo de agua</Link> : undefined}
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Cuerpo de agua</th>
                  <th>Ubicación</th>
                  <th>Coordenadas</th>
                  <th>Estado</th>
                  <th className="col-actions"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id} className={c.activo ? undefined : 'table-row-muted'}>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <span className="row-thumb">
                          {c.imagenPrincipal ? <img src={c.imagenPrincipal} alt="" loading="lazy" /> : <ImageOff size={18} aria-hidden />}
                        </span>
                        <div>
                          <div className="cell-primary"><Link to={`/panel/cuerpos-agua/${c.id}`}>{c.nombre}</Link></div>
                          <TipoBadge tipo={c.tipo} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{c.comunidad.nombre}</div>
                      <div className="cell-secondary">{c.municipio.nombre} · {c.departamento.nombre}</div>
                    </td>
                    <td className="mono small nowrap"><MapPin size={13} aria-hidden style={{ verticalAlign: '-2px' }} /> {formatearNumero(c.latitud, 4)}, {formatearNumero(c.longitud, 4)}</td>
                    <td>{c.activo ? <Badge tono="success" icon={Eye}>Activo</Badge> : <Badge tono="neutral" icon={EyeOff}>De baja</Badge>}</td>
                    <td className="col-actions">
                      <Link to={`/panel/cuerpos-agua/${c.id}`} className="btn btn-ghost btn-sm btn-icon" aria-label={`Editar ${c.nombre}`} title="Editar"><Pencil size={16} aria-hidden /></Link>
                      <IconButton label={c.activo ? 'Dar de baja' : 'Reactivar'} size="sm" onClick={() => setCambiando(c)}>
                        {c.activo ? <PowerOff size={16} /> : <Power size={16} />}
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        abierto={!!cambiando}
        titulo={cambiando?.activo ? 'Dar de baja el cuerpo de agua' : 'Reactivar el cuerpo de agua'}
        peligroso={!!cambiando?.activo}
        confirmar={cambiando?.activo ? 'Dar de baja' : 'Reactivar'}
        cargando={editar.isPending}
        mensaje={
          cambiando?.activo ? (
            <><strong>{cambiando.nombre}</strong> dejará de mostrarse en el sitio público y no podrá incluirse en nuevas salidas. Su historial de análisis se conserva y puedes reactivarlo cuando quieras.</>
          ) : (
            <><strong>{cambiando?.nombre}</strong> volverá a mostrarse en el sitio público y podrá incluirse en nuevas salidas.</>
          )
        }
        onCancelar={() => setCambiando(null)}
        onConfirmar={confirmarCambio}
      />
    </>
  );
}
