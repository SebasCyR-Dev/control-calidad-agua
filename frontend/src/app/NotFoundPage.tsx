import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../shared/hooks/hooks';
import { EmptyState } from '../shared/ui';

export default function NotFoundPage() {
  usePageTitle('Página no encontrada');
  return (
    <div className="container section" style={{ minHeight: '55vh', display: 'grid', placeItems: 'center' }}>
      <EmptyState
        icon={Compass}
        titulo="Página no encontrada"
        descripcion="La dirección que abriste no existe o fue movida."
        accion={<Link to="/" className="btn btn-primary btn-md">Ir al inicio</Link>}
      />
    </div>
  );
}
