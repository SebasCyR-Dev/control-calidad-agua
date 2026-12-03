import { useState } from 'react';
import { CheckCheck, ClipboardCheck, PartyPopper } from 'lucide-react';
import { Link } from 'react-router-dom';
import { textoDeError } from '../../shared/api/client';
import { usePageTitle } from '../../shared/hooks/hooks';
import { formatearRango } from '../../shared/lib/format';
import { Alert, Button, ConfirmDialog, EmptyState, ErrorState, LoadingBlock, PageHeader, useToast } from '../../shared/ui';
import { MuestreoCard } from './componentes';
import { useMuestreosPendientes, usePublicarMuestreo } from './queries';

export default function RevisionPage() {
  usePageTitle('Revisión de análisis');
  const toast = useToast();
  const { data, isLoading, error, refetch } = useMuestreosPendientes();
  const publicar = usePublicarMuestreo();
  const [confirmarTodos, setConfirmarTodos] = useState(false);
  const [publicando, setPublicando] = useState(false);

  const lista = data ?? [];

  const publicarTodos = async () => {
    setPublicando(true);
    let ok = 0;
    let fallos = 0;
    for (const m of lista) {
      try {
        await publicar.mutateAsync(m.id);
        ok++;
      } catch {
        fallos++;
      }
    }
    setPublicando(false);
    setConfirmarTodos(false);
    if (ok > 0) toast.exito(`${ok} ${ok === 1 ? 'análisis publicado' : 'análisis publicados'}.`);
    if (fallos > 0) toast.error(`${fallos} no se pudieron publicar. Inténtalo de nuevo.`);
  };

  return (
    <>
      <PageHeader
        titulo="Revisión de análisis"
        descripcion="Revisa los resultados y evidencias que registraron los técnicos. Al publicar, el análisis pasa a ser visible en la página pública."
        acciones={lista.length > 1 && <Button variant="secondary" icon={<CheckCheck size={17} />} onClick={() => setConfirmarTodos(true)}>Publicar todos ({lista.length})</Button>}
      />

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorState mensaje={textoDeError(error)} onReintentar={() => refetch()} />
      ) : lista.length === 0 ? (
        <EmptyState icon={PartyPopper} titulo="No hay análisis pendientes" descripcion="Todo lo que registraron los técnicos ya fue revisado y publicado." accion={<Link to="/panel/salidas" className="btn btn-secondary btn-md"><ClipboardCheck size={16} /> Ver salidas de campo</Link>} />
      ) : (
        <div className="stack-lg">
          <Alert tono="info">Verifica que los valores sean razonables y que las evidencias correspondan al cuerpo de agua. Un análisis publicado ya no se puede modificar ni eliminar.</Alert>
          <div className="review-grid">
            {lista.map((m) => (
              <MuestreoCard
                key={m.id}
                muestreo={m}
                contexto={
                  <>
                    <Link to={`/panel/salidas/${m.salida.id}`}>{m.salida.descripcion}</Link> · {formatearRango(m.salida.fechaInicio, m.salida.fechaFin)}
                  </>
                }
              />
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        abierto={confirmarTodos}
        titulo="Publicar todos los análisis"
        confirmar={`Publicar ${lista.length}`}
        cargando={publicando}
        mensaje={`Se publicarán ${lista.length} análisis y serán visibles de inmediato en la página pública. ¿Ya los revisaste?`}
        onCancelar={() => setConfirmarTodos(false)}
        onConfirmar={publicarTodos}
      />
    </>
  );
}
