import { useMemo, useState, type FormEvent } from 'react';
import { Building2, Landmark, MapPinned, Pencil, Plus, Trash2, Trees } from 'lucide-react';
import { textoDeError } from '../../shared/api/client';
import type { Comunidad, Departamento, Municipio } from '../../shared/api/types';
import { usePageTitle, useValidacionEnVivo } from '../../shared/hooks/hooks';
import { Alert, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, FilterSelect, IconButton, Input, LoadingBlock, Modal, PageHeader, Select, Tabs, useToast } from '../../shared/ui';
import { useComunidades, useCrudLocalidad, useDepartamentos, useMunicipios } from './queries';

type Nivel = 'departamentos' | 'municipios' | 'comunidades';

const TEXTOS: Record<Nivel, { singular: string; plural: string; articulo: string }> = {
  departamentos: { singular: 'departamento', plural: 'Departamentos', articulo: 'el' },
  municipios: { singular: 'municipio', plural: 'Municipios', articulo: 'el' },
  comunidades: { singular: 'comunidad', plural: 'Comunidades', articulo: 'la' },
};

interface Elemento {
  id: string;
  nombre: string;
  departamentoId?: string;
  municipioId?: string;
}

interface FormularioProps {
  nivel: Nivel;
  elemento: Elemento | null; // null = crear
  departamentos: Departamento[];
  municipios: Municipio[];
  departamentoInicial?: string;
  municipioInicial?: string;
  onCerrar: () => void;
}

function FormularioLocalidad({ nivel, elemento, departamentos, municipios, departamentoInicial, municipioInicial, onCerrar }: FormularioProps) {
  const toast = useToast();
  const { crear, editar } = useCrudLocalidad(nivel);
  const editando = !!elemento;
  const { singular } = TEXTOS[nivel];

  const municipioDeElemento = municipios.find((m) => m.id === elemento?.municipioId);
  const [nombre, setNombre] = useState(elemento?.nombre ?? '');
  const [departamentoId, setDepartamentoId] = useState(elemento?.departamentoId ?? municipioDeElemento?.departamentoId ?? departamentoInicial ?? '');
  const [municipioId, setMunicipioId] = useState(elemento?.municipioId ?? municipioInicial ?? '');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const guardando = crear.isPending || editar.isPending;

  const municipiosDelDepto = municipios.filter((m) => m.departamentoId === departamentoId);

  const validar = () => {
    const e: Record<string, string> = {};
    if (!nombre.trim()) e.nombre = `Escribe el nombre d${TEXTOS[nivel].articulo} ${singular}.`;
    if (nombre.trim().length > 120) e.nombre = 'Máximo 120 caracteres.';
    if (nivel === 'municipios' && !departamentoId) e.departamento = 'Elige el departamento.';
    if (nivel === 'comunidades' && !municipioId) e.municipio = 'Elige el municipio.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };
  const validarAlEnviar = useValidacionEnVivo(validar, [nombre, departamentoId, municipioId]);

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    setErrorServidor(null);
    if (!validarAlEnviar()) return;

    const datos: Record<string, string> = { nombre: nombre.trim() };
    if (nivel === 'municipios') datos.departamentoId = departamentoId;
    if (nivel === 'comunidades') datos.municipioId = municipioId;

    const opciones = {
      onSuccess: () => {
        toast.exito(`${singular[0].toUpperCase()}${singular.slice(1)} ${editando ? 'actualizad' : 'cread'}${nivel === 'comunidades' ? 'a' : 'o'}.`);
        onCerrar();
      },
      onError: (err: unknown) => setErrorServidor(textoDeError(err)),
    };
    if (elemento) editar.mutate({ id: elemento.id, ...datos }, opciones);
    else crear.mutate(datos, opciones);
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`${editando ? 'Editar' : 'Nuev' + (nivel === 'comunidades' ? 'a' : 'o')} ${singular}`}
      bloqueado={guardando}
      tamano="sm"
      pie={
        <>
          <Button variant="secondary" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button type="submit" form="form-localidad" loading={guardando}>{editando ? 'Guardar' : 'Crear'}</Button>
        </>
      }
    >
      <form id="form-localidad" className="stack" onSubmit={alEnviar} noValidate>
        {errorServidor && <Alert tono="danger">{errorServidor}</Alert>}
        {(nivel === 'municipios' || nivel === 'comunidades') && (
          <Field label="Departamento" required error={errores.departamento}>
            <Select value={departamentoId} onChange={(e) => { setDepartamentoId(e.target.value); setMunicipioId(''); }} placeholder="Selecciona…">
              {departamentos.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
            </Select>
          </Field>
        )}
        {nivel === 'comunidades' && (
          <Field label="Municipio" required error={errores.municipio}>
            <Select value={municipioId} onChange={(e) => setMunicipioId(e.target.value)} disabled={!departamentoId} placeholder={departamentoId ? 'Selecciona…' : 'Elige un departamento'}>
              {municipiosDelDepto.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Nombre" required error={errores.nombre}>
          <Input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={130} autoFocus placeholder={nivel === 'departamentos' ? 'Ej. Santa Cruz' : nivel === 'municipios' ? 'Ej. Cotoca' : 'Ej. Villa Nueva'} />
        </Field>
      </form>
    </Modal>
  );
}

export default function LocalidadesPage() {
  usePageTitle('Localidades');
  const toast = useToast();
  const [nivel, setNivel] = useState<Nivel>('departamentos');
  const [filtroDepto, setFiltroDepto] = useState('');
  const [filtroMuni, setFiltroMuni] = useState('');
  const [formulario, setFormulario] = useState<{ elemento: Elemento | null } | null>(null);
  const [aEliminar, setAEliminar] = useState<Elemento | null>(null);

  const departamentos = useDepartamentos();
  const todosMunicipios = useMunicipios(undefined);
  const comunidades = useComunidades({ municipioId: filtroMuni || undefined, departamentoId: filtroDepto || undefined });
  const eliminarDepto = useCrudLocalidad('departamentos').eliminar;
  const eliminarMuni = useCrudLocalidad('municipios').eliminar;
  const eliminarCom = useCrudLocalidad('comunidades').eliminar;
  const eliminar = { departamentos: eliminarDepto, municipios: eliminarMuni, comunidades: eliminarCom }[nivel];

  const nombreDepto = useMemo(() => new Map((departamentos.data ?? []).map((d) => [d.id, d.nombre])), [departamentos.data]);
  const municipiosPorId = useMemo(() => new Map((todosMunicipios.data ?? []).map((m) => [m.id, m])), [todosMunicipios.data]);

  const municipiosFiltrados = (todosMunicipios.data ?? []).filter((m) => !filtroDepto || m.departamentoId === filtroDepto);
  const municipiosParaFiltro = (todosMunicipios.data ?? []).filter((m) => !filtroDepto || m.departamentoId === filtroDepto);

  const cargando = departamentos.isLoading || todosMunicipios.isLoading || (nivel === 'comunidades' && comunidades.isLoading);
  const error = departamentos.error ?? todosMunicipios.error ?? (nivel === 'comunidades' ? comunidades.error : null);

  const filas: { elemento: Elemento; columnas: string[] }[] =
    nivel === 'departamentos'
      ? (departamentos.data ?? []).map((d) => ({ elemento: d, columnas: [] }))
      : nivel === 'municipios'
        ? municipiosFiltrados.map((m: Municipio) => ({ elemento: m, columnas: [nombreDepto.get(m.departamentoId) ?? '—'] }))
        : (comunidades.data ?? []).map((c: Comunidad) => {
            const m = municipiosPorId.get(c.municipioId);
            return { elemento: { ...c, departamentoId: m?.departamentoId }, columnas: [m?.nombre ?? '—', m ? nombreDepto.get(m.departamentoId) ?? '—' : '—'] };
          });

  const encabezados: Record<Nivel, string[]> = {
    departamentos: ['Departamento'],
    municipios: ['Municipio', 'Departamento'],
    comunidades: ['Comunidad', 'Municipio', 'Departamento'],
  };
  const textos = TEXTOS[nivel];

  const confirmarEliminar = () =>
    aEliminar &&
    eliminar.mutate(aEliminar.id, {
      onSuccess: () => {
        toast.exito(`${textos.singular[0].toUpperCase()}${textos.singular.slice(1)} eliminad${nivel === 'comunidades' ? 'a' : 'o'}.`);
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
        titulo="Localidades"
        descripcion="Departamentos, municipios y comunidades: los lugares donde se realizan los muestreos."
        acciones={<Button icon={<Plus size={17} />} onClick={() => setFormulario({ elemento: null })}>Nuev{nivel === 'comunidades' ? 'a' : 'o'} {textos.singular}</Button>}
      />

      <Card className="card-flush">
        <div style={{ padding: '0 var(--s-5)' }}>
          <Tabs
            etiquetaAria="Nivel geográfico"
            valor={nivel}
            onCambiar={(n) => { setNivel(n); setFiltroMuni(''); }}
            items={[
              { valor: 'departamentos', etiqueta: 'Departamentos', icono: <Landmark size={16} />, contador: departamentos.data?.length },
              { valor: 'municipios', etiqueta: 'Municipios', icono: <Building2 size={16} />, contador: todosMunicipios.data?.length },
              { valor: 'comunidades', etiqueta: 'Comunidades', icono: <Trees size={16} /> },
            ]}
          />
        </div>

        {nivel !== 'departamentos' && (
          <div className="toolbar">
            <FilterSelect aria-label="Filtrar por departamento" value={filtroDepto} onChange={(e) => { setFiltroDepto(e.target.value); setFiltroMuni(''); }} placeholder="Todos los departamentos">
              {departamentos.data?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
            </FilterSelect>
            {nivel === 'comunidades' && (
              <FilterSelect aria-label="Filtrar por municipio" value={filtroMuni} onChange={(e) => setFiltroMuni(e.target.value)} placeholder="Todos los municipios">
                {municipiosParaFiltro.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
              </FilterSelect>
            )}
          </div>
        )}

        {cargando ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState mensaje={textoDeError(error)} onReintentar={() => { departamentos.refetch(); todosMunicipios.refetch(); comunidades.refetch(); }} />
        ) : filas.length === 0 ? (
          <EmptyState
            icon={MapPinned}
            titulo={`No hay ${textos.plural.toLowerCase()}`}
            descripcion={nivel === 'departamentos' ? 'Crea el primer departamento.' : `Registra ${nivel === 'comunidades' ? 'la primera comunidad' : 'el primer municipio'} para poder asignarle cuerpos de agua.`}
            accion={<Button icon={<Plus size={16} />} onClick={() => setFormulario({ elemento: null })}>Nuev{nivel === 'comunidades' ? 'a' : 'o'} {textos.singular}</Button>}
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {encabezados[nivel].map((h) => <th key={h}>{h}</th>)}
                  <th className="col-actions"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {filas.map(({ elemento, columnas }) => (
                  <tr key={elemento.id}>
                    <td className="cell-primary">{elemento.nombre}</td>
                    {columnas.map((c, i) => <td key={i} className="muted">{c}</td>)}
                    <td className="col-actions">
                      <IconButton label={`Editar ${elemento.nombre}`} size="sm" onClick={() => setFormulario({ elemento })}><Pencil size={16} /></IconButton>
                      <IconButton label={`Eliminar ${elemento.nombre}`} size="sm" onClick={() => setAEliminar(elemento)}><Trash2 size={16} /></IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {formulario && (
        <FormularioLocalidad
          key={`${nivel}-${formulario.elemento?.id ?? 'nuevo'}`}
          nivel={nivel}
          elemento={formulario.elemento}
          departamentos={departamentos.data ?? []}
          municipios={todosMunicipios.data ?? []}
          departamentoInicial={filtroDepto}
          municipioInicial={filtroMuni}
          onCerrar={() => setFormulario(null)}
        />
      )}

      <ConfirmDialog
        abierto={!!aEliminar}
        titulo={`Eliminar ${textos.singular}`}
        peligroso
        confirmar="Eliminar"
        cargando={eliminar.isPending}
        mensaje={<>Se eliminará <strong>{aEliminar?.nombre}</strong>. Si tiene {nivel === 'departamentos' ? 'municipios' : nivel === 'municipios' ? 'comunidades' : 'cuerpos de agua'} asociados, el sistema no lo permitirá.</>}
        onCancelar={() => setAEliminar(null)}
        onConfirmar={confirmarEliminar}
      />
    </>
  );
}
