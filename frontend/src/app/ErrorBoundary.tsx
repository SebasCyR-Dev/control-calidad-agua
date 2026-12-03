import { Component, type ErrorInfo, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button, EmptyState } from '../shared/ui';

interface Props {
  children: ReactNode;
}

/** Atrapa errores de renderizado para mostrar una pantalla amable en vez de dejar la página en blanco. */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error de la aplicación:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
        <EmptyState
          icon={TriangleAlert}
          titulo="Algo salió mal"
          descripcion="Ocurrió un error inesperado al mostrar esta pantalla. Puedes volver a intentarlo."
          accion={<Button onClick={() => window.location.reload()}>Recargar la página</Button>}
        />
      </div>
    );
  }
}
