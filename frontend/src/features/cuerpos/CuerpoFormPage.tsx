import { useEffect, useState, type FormEvent } from 'react';
import { Images, MapPin, Power, PowerOff, Save, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { textoDeError } from '../../shared/api/client';
import type { Medio, TipoCuerpoAgua } from '../../shared/api/types';
import { MiniaturasMedios } from '../../shared/components/Galeria';
import { SelectorUbicacion } from '../../shared/components/Maps';
import { usePageTitle, useValidacionEnVivo } from '../../shared/hooks/hooks';
import { LISTA_TIPOS, TIPOS_CUERPO } from '../../shared/lib/domain';
import { Alert, Badge, Button, Card, ConfirmDialog, Dropzone, ErrorState, Field, Input, LoadingBlock, PageHeader, Select, Textarea, useToast, validarArchivo } from '../../shared/ui';
import { useComunidades, useDepartamentos, useMunicipios } from '../localidades/queries';
import { useCrearCuerpo, useCuerpo, useEditarCuerpo, useQuitarMedioCuerpo, useSubirMedioCuerpo } from './queries';

const aNumero = (texto: string): number | null => {
  const limpio = texto.trim().replace(',', '.');
  if (!limpio) return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
};

function GaleriaAdmin({ cuerpoId, medios, nombre }: { cuerpoId: string; medios: Medio[]; nombre: string }) {
  const toast = useToast();
  const subir = useSubirMedioCuerpo(cuerpoId);
  const quitar = useQuitarMedioCuerpo(cuerpoId);

  const alSubir = async (archivos: File[]) => {
    let subidos = 0;
    for (const a of archivos) {
      const problema = validarArchivo(a);
      if (problema) {
        toast.error(problema);
        continue;
      }
      try {
        await subir.mutateAsync(a);
        subidos++;
      } catch (e) {
        toast.error(`No se pudo subir "${a.name}": ${textoDeError(e)}`);
      }
    }
    if (subidos > 0) toast.exito(subidos === 1 ? 'Archivo agregado a la galería.' : `${subidos} archivos agregados a la galería.`);
  };

  return (
    <Card>
      <Card.Header titulo="Galería de imágenes y videos" descripcion="Se muestra en la página pública. La primera imagen es la portada." icon={Images} accion={<Badge tono="neutral">{medios.length}</Badge>} />
      <Card.Body className="stack">
        <MiniaturasMedios
          medios={medios}
          alt={nombre}
          renderAccion={(m) => (
            <button type="button" className="thumb-remove" onClick={() => quitar.mutate(m.id, { onSuccess: () => toast.info('Archivo eliminado.'), onError: (e) => toast.error(textoDeError(e)) })} aria-label="Quitar de la galería" title="Quitar de la galería">
              <X size={12} aria-hidden />
            </button>
          )}
        />
        {medios.length === 0 && <p className="muted small">Todavía no hay archivos. Sube al menos una imagen de portada.</p>}
        <Dropzone onArchivos={alSubir} ocupado={subir.isPending} />
      </Card.Body>
    </Card>
  );
}

export default function CuerpoFormPage() {
  const { id } = useParams();
  const editando = !!id;
  usePageTitle(editando ? 'Editar cuerpo de agua' : 'Nuevo cuerpo de agua');
  const navegar = useNavigate();
  const toast = useToast();

  const cuerpo = useCuerpo(id);
  const crear = useCrearCuerpo();
  const editar = useEditarCuerpo();

  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoCuerpoAgua | ''>('');
  const [departamentoId, setDepartamentoId] = useState('');
  const [municipioId, setMunicipioId] = useState('');
  const [comunidadId, setComunidadId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [articulo, setArticulo] = useState('');
  const [latitud, setLatitud] = useState('');
  const [longitud, setLongitud] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [confirmarBaja, setConfirmarBaja] = useState(false);

  const departamentos = useDepartamentos();
  const municipios = useMunicipios(departamentoId, !!departamentoId);
  const comunidades = useComunidades({ municipioId }, !!municipioId);

  useEffect(() => {
    const c = cuerpo.data;
    if (!c) return;
    setNombre(c.nombre);
    setTipo(c.tipo);
    setDepartamentoId(c.departamento.id);
    setMunicipioId(c.municipio.id);
    setComunidadId(c.comunidad.id);
    setDescripcion(c.descripcion ?? '');
    setArticulo(c.articulo ?? '');
    setLatitud(String(c.latitud));
    setLongitud(String(c.longitud));
  }, [cuerpo.data]);

  const lat = aNumero(latitud);
  const lng = aNumero(longitud);

  const validar = () => {
    const e: Record<string, string> = {};
    if (!nombre.trim()) e.nombre = 'Escribe el nombre.';
    if (!tipo) e.tipo = 'Elige el tipo de cuerpo de agua.';
    if (!comunidadId) e.comunidad = 'Elige la comunidad (departamento → municipio → comunidad).';
    if (lat === null || lat < -90 || lat > 90) e.latitud = 'Latitud entre -90 y 90.';
    if (lng === null || lng < -180 || lng > 180) e.longitud = 'Longitud entre -180 y 180.';
    if (descripcion.length > 2000) e.descripcion = 'Máximo 2000 caracteres.';
    if (articulo.length > 20000) e.articulo = 'Máximo 20 000 caracteres.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const validarAlEnviar = useValidacionEnVivo(validar, [nombre, tipo, comunidadId, latitud, longitud, descripcion, articulo]);

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    setErrorServidor(null);
    if (!validarAlEnviar()) return;
    const datos = { comunidadId, nombre: nombre.trim(), tipo: tipo as TipoCuerpoAgua, descripcion: descripcion.trim(), articulo: articulo.trim(), latitud: lat!, longitud: lng! };
    const alError = (e: unknown) => setErrorServidor(textoDeError(e));
    if (editando) {
      editar.mutate({ id: id!, ...datos }, { onSuccess: () => toast.exito('Cambios guardados.'), onError: alError });
    } else {
      crear.mutate(datos, {
        onSuccess: (nuevo) => {
          toast.exito('Cuerpo de agua creado. Ahora puedes subir sus fotos.');
          navegar(`/panel/cuerpos-agua/${nuevo.id}`, { replace: true });
        },
        onError: alError,
      });
    }
  };

  const alternarBaja = () => {
    if (!cuerpo.data) return;
    const reactivar = !cuerpo.data.activo;
    editar.mutate(
      { id: id!, activo: reactivar },
      {
        onSuccess: () => {
          toast.exito(reactivar ? 'Cuerpo de agua reactivado.' : 'Cuerpo de agua dado de baja.');
          setConfirmarBaja(false);
        },
        onError: (e) => {
          toast.error(textoDeError(e));
          setConfirmarBaja(false);
        },
      },
    );
  };

  if (editando && cuerpo.isLoading) return <LoadingBlock />;
  if (editando && cuerpo.error) return <ErrorState mensaje={textoDeError(cuerpo.error)} onReintentar={() => cuerpo.refetch()} />;

  const guardando = crear.isPending || editar.isPending;
  const activo = cuerpo.data?.activo ?? true;

  return (
    <>
      <PageHeader
        titulo={editando ? cuerpo.data?.nombre ?? 'Editar cuerpo de agua' : 'Nuevo cuerpo de agua'}
        descripcion={editando ? undefined : 'Completa los datos. Después de crearlo podrás subir su galería de imágenes y videos.'}
        migas={[{ etiqueta: 'Cuerpos de agua', a: '/panel/cuerpos-agua' }, { etiqueta: editando ? 'Editar' : 'Nuevo' }]}
        acciones={
          editando && (
            <Button variant="secondary" icon={activo ? <PowerOff size={16} /> : <Power size={16} />} onClick={() => (activo ? setConfirmarBaja(true) : alternarBaja())} loading={editar.isPending && !activo}>
              {activo ? 'Dar de baja' : 'Reactivar'}
            </Button>
          )
        }
      />

      {editando && !activo && <Alert tono="warning" titulo="Este cuerpo de agua está dado de baja" className="mb">No se muestra en el sitio público ni puede incluirse en nuevas salidas. Su historial se conserva.</Alert>}

      <form onSubmit={alEnviar} noValidate>
        <div className="detail-columns">
          <div className="stack-lg">
            {errorServidor && <Alert tono="danger">{errorServidor}</Alert>}

            <Card>
              <Card.Header titulo="Información general" />
              <Card.Body>
                <div className="form-grid">
                  <Field label="Nombre" required error={errores.nombre}>
                    <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Río Piraí" maxLength={120} />
                  </Field>
                  <Field label="Tipo" required error={errores.tipo}>
                    <Select value={tipo} onChange={(e) => setTipo(e.target.value as TipoCuerpoAgua)} placeholder="Selecciona…">
                      {LISTA_TIPOS.map((t) => <option key={t} value={t}>{TIPOS_CUERPO[t].etiqueta}</option>)}
                    </Select>
                  </Field>
                  <Field label="Departamento" required>
                    <Select value={departamentoId} onChange={(e) => { setDepartamentoId(e.target.value); setMunicipioId(''); setComunidadId(''); }} placeholder="Selecciona…">
                      {departamentos.data?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                    </Select>
                  </Field>
                  <Field label="Municipio" required>
                    <Select value={municipioId} onChange={(e) => { setMunicipioId(e.target.value); setComunidadId(''); }} disabled={!departamentoId} placeholder={departamentoId ? 'Selecciona…' : 'Elige un departamento'}>
                      {municipios.data?.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                    </Select>
                  </Field>
                  <Field label="Comunidad" required error={errores.comunidad} className="span-2" hint={municipioId && comunidades.data?.length === 0 ? <>Este municipio no tiene comunidades. <Link to="/panel/localidades">Créala en Localidades</Link>.</> : undefined}>
                    <Select value={comunidadId} onChange={(e) => setComunidadId(e.target.value)} disabled={!municipioId} placeholder={municipioId ? 'Selecciona…' : 'Elige un municipio'}>
                      {comunidades.data?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </Select>
                  </Field>
                  <Field label="Descripción breve" error={errores.descripcion} className="span-2" hint="Una o dos frases que se muestran en la página pública.">
                    <Textarea rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={2000} />
                  </Field>
                </div>
              </Card.Body>
            </Card>

            <Card>
              <Card.Header titulo="Artículo informativo" descripcion="Texto educativo sobre este cuerpo de agua, visible para el público. Separa los párrafos con una línea en blanco." />
              <Card.Body>
                <Field label="Artículo" error={errores.articulo}>
                  <Textarea rows={8} value={articulo} onChange={(e) => setArticulo(e.target.value)} maxLength={20000} placeholder="Cuenta por qué es importante, qué amenazas enfrenta y cómo cuidarlo…" />
                </Field>
                <p className="char-count">{articulo.length.toLocaleString('es-BO')} / 20 000</p>
              </Card.Body>
            </Card>

            {editando && cuerpo.data && <GaleriaAdmin cuerpoId={cuerpo.data.id} medios={cuerpo.data.medios} nombre={cuerpo.data.nombre} />}
          </div>

          <aside className="stack">
            <Card>
              <Card.Header titulo="Ubicación geográfica" descripcion="Haz clic en el mapa o arrastra el marcador." icon={MapPin} />
              <Card.Body className="stack">
                <SelectorUbicacion latitud={lat} longitud={lng} onCambiar={(a, o) => { setLatitud(String(a)); setLongitud(String(o)); }} />
                <div className="form-grid">
                  <Field label="Latitud" required error={errores.latitud}>
                    <Input inputMode="decimal" value={latitud} onChange={(e) => setLatitud(e.target.value)} placeholder="-17.7833" />
                  </Field>
                  <Field label="Longitud" required error={errores.longitud}>
                    <Input inputMode="decimal" value={longitud} onChange={(e) => setLongitud(e.target.value)} placeholder="-63.1821" />
                  </Field>
                </div>
              </Card.Body>
            </Card>
            <div className="form-actions">
              <Link to="/panel/cuerpos-agua" className="btn btn-secondary btn-md">Volver</Link>
              <Button type="submit" loading={guardando} icon={<Save size={16} />}>{editando ? 'Guardar cambios' : 'Crear cuerpo de agua'}</Button>
            </div>
          </aside>
        </div>
      </form>

      <ConfirmDialog
        abierto={confirmarBaja}
        titulo="Dar de baja el cuerpo de agua"
        peligroso
        confirmar="Dar de baja"
        cargando={editar.isPending}
        mensaje="Dejará de mostrarse en el sitio público y no podrá incluirse en nuevas salidas. Su historial de análisis se conserva y podrás reactivarlo."
        onCancelar={() => setConfirmarBaja(false)}
        onConfirmar={alternarBaja}
      />
    </>
  );
}
