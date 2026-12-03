import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Lock, Save } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { textoDeError } from '../../shared/api/client';
import { usePageTitle } from '../../shared/hooks/hooks';
import { useValidacionEnVivo } from '../../shared/hooks/hooks';
import { hoyIso } from '../../shared/lib/format';
import { Alert, Button, Card, ErrorState, Field, Input, LoadingBlock, MultiSelect, PageHeader, Textarea, useToast, type OpcionMulti } from '../../shared/ui';
import { useCuerpos } from '../cuerpos/queries';
import { useUsuarios } from '../usuarios/queries';
import { useCrearSalida, useEditarSalida, useSalida } from './queries';

export default function SalidaFormPage() {
  const { id } = useParams();
  const editando = !!id;
  usePageTitle(editando ? 'Editar salida de campo' : 'Nueva salida de campo');
  const navegar = useNavigate();
  const toast = useToast();

  const salida = useSalida(id);
  const tecnicos = useUsuarios({ rol: 'TECNICO' });
  const cuerpos = useCuerpos();
  const crear = useCrearSalida();
  const editar = useEditarSalida();

  const [descripcion, setDescripcion] = useState('');
  const [fechaInicio, setFechaInicio] = useState(hoyIso());
  const [fechaFin, setFechaFin] = useState(hoyIso());
  const [tecnicoIds, setTecnicoIds] = useState<string[]>([]);
  const [cuerpoIds, setCuerpoIds] = useState<string[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  // Al editar, precarga el formulario cuando llegan los datos
  useEffect(() => {
    if (!salida.data) return;
    setDescripcion(salida.data.descripcion);
    setFechaInicio(salida.data.fechaInicio);
    setFechaFin(salida.data.fechaFin);
    setTecnicoIds(salida.data.tecnicos.map((t) => t.id));
    setCuerpoIds(salida.data.cuerposAgua.map((c) => c.id));
  }, [salida.data]);

  const opcionesTecnicos = useMemo<OpcionMulti[]>(
    () => (tecnicos.data ?? []).map((t) => ({ valor: t.id, etiqueta: t.nombre, detalle: t.email })),
    [tecnicos.data],
  );
  const opcionesCuerpos = useMemo<OpcionMulti[]>(
    () =>
      [...(cuerpos.data ?? [])]
        .sort((a, b) => a.departamento.nombre.localeCompare(b.departamento.nombre) || a.nombre.localeCompare(b.nombre))
        .map((c) => ({ valor: c.id, etiqueta: c.nombre, detalle: `${c.comunidad.nombre}, ${c.municipio.nombre}`, grupo: c.departamento.nombre })),
    [cuerpos.data],
  );

  const bloqueada = editando && salida.data && !salida.data.editable;

  const validar = () => {
    const e: Record<string, string> = {};
    if (!descripcion.trim()) e.descripcion = 'Escribe una descripción de la salida.';
    if (!fechaInicio) e.fechaInicio = 'Indica la fecha de inicio.';
    if (!fechaFin) e.fechaFin = 'Indica la fecha final.';
    if (fechaInicio && fechaFin && fechaFin < fechaInicio) e.fechaFin = 'La fecha final no puede ser anterior a la de inicio.';
    if (tecnicoIds.length === 0) e.tecnicos = 'Asigna al menos un técnico.';
    if (cuerpoIds.length === 0) e.cuerpos = 'Elige al menos un cuerpo de agua a evaluar.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const validarAlEnviar = useValidacionEnVivo(validar, [descripcion, fechaInicio, fechaFin, tecnicoIds, cuerpoIds]);

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    setErrorServidor(null);
    if (!validarAlEnviar()) return;
    const datos = { descripcion: descripcion.trim(), fechaInicio, fechaFin, tecnicoIds, cuerpoAguaIds: cuerpoIds };
    const alExito = (nueva: { id: string }) => {
      toast.exito(editando ? 'Salida de campo actualizada.' : 'Salida de campo creada.');
      navegar(`/panel/salidas/${nueva.id}`);
    };
    const alError = (e: unknown) => setErrorServidor(textoDeError(e));
    if (editando) editar.mutate({ id: id!, ...datos }, { onSuccess: alExito, onError: alError });
    else crear.mutate(datos, { onSuccess: alExito, onError: alError });
  };

  if (editando && salida.isLoading) return <LoadingBlock />;
  if (editando && salida.error) return <ErrorState mensaje={textoDeError(salida.error)} onReintentar={() => salida.refetch()} />;

  const guardando = crear.isPending || editar.isPending;

  return (
    <>
      <PageHeader
        titulo={editando ? 'Editar salida de campo' : 'Nueva salida de campo'}
        descripcion="Define cuándo se realizará, quiénes participan y qué cuerpos de agua se evaluarán."
        migas={[{ etiqueta: 'Salidas de campo', a: '/panel/salidas' }, { etiqueta: editando ? 'Editar' : 'Nueva' }]}
      />

      {bloqueada && (
        <Alert tono="warning" titulo="Esta salida ya no se puede modificar" className="mb">
          Ya tiene análisis registrados. Para conservar la trazabilidad solo se pueden editar o eliminar las salidas sin análisis. <Link to={`/panel/salidas/${id}`}>Volver al detalle</Link>
        </Alert>
      )}

      <form onSubmit={alEnviar} noValidate>
        <fieldset disabled={!!bloqueada || guardando} className="plain-fieldset">
          <div className="stack-lg">
            {errorServidor && <Alert tono="danger">{errorServidor}</Alert>}
            <Card>
              <Card.Header titulo="Datos de la salida" />
              <Card.Body>
                <div className="form-grid">
                  <Field label="Descripción" required error={errores.descripcion} className="span-2">
                    <Textarea rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej. Monitoreo trimestral de la cuenca del río Piraí" maxLength={1000} />
                  </Field>
                  <Field label="Fecha de inicio" required error={errores.fechaInicio}>
                    <Input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
                  </Field>
                  <Field label="Fecha final" required error={errores.fechaFin}>
                    <Input type="date" value={fechaFin} min={fechaInicio} onChange={(e) => setFechaFin(e.target.value)} />
                  </Field>
                </div>
              </Card.Body>
            </Card>

            <div className="two-col">
              <Card>
                <Card.Header titulo="Técnicos responsables" descripcion="Solo ellos podrán registrar análisis en esta salida." />
                <Card.Body>
                  {tecnicos.isLoading ? <LoadingBlock /> : (
                    <>
                      <MultiSelect opciones={opcionesTecnicos} seleccionados={tecnicoIds} onCambiar={setTecnicoIds} etiquetaAria="Técnicos" placeholderBusqueda="Buscar técnico…" invalido={!!errores.tecnicos} vacio="No hay técnicos activos. Crea uno en Usuarios." />
                      {errores.tecnicos && <p className="field-error" role="alert" style={{ marginTop: 6 }}>{errores.tecnicos}</p>}
                    </>
                  )}
                </Card.Body>
              </Card>
              <Card>
                <Card.Header titulo="Cuerpos de agua a evaluar" descripcion="Agrupados por departamento." />
                <Card.Body>
                  {cuerpos.isLoading ? <LoadingBlock /> : (
                    <>
                      <MultiSelect opciones={opcionesCuerpos} seleccionados={cuerpoIds} onCambiar={setCuerpoIds} etiquetaAria="Cuerpos de agua" placeholderBusqueda="Buscar cuerpo de agua…" invalido={!!errores.cuerpos} vacio="No hay cuerpos de agua activos. Registra uno primero." />
                      {errores.cuerpos && <p className="field-error" role="alert" style={{ marginTop: 6 }}>{errores.cuerpos}</p>}
                    </>
                  )}
                </Card.Body>
              </Card>
            </div>

            <div className="form-actions">
              <Link to={editando ? `/panel/salidas/${id}` : '/panel/salidas'} className="btn btn-secondary btn-md">Cancelar</Link>
              <Button type="submit" loading={guardando} icon={bloqueada ? <Lock size={16} /> : <Save size={16} />}>
                {editando ? 'Guardar cambios' : 'Crear salida'}
              </Button>
            </div>
          </div>
        </fieldset>
      </form>
    </>
  );
}
