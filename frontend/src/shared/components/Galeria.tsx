import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Play, X } from 'lucide-react';
import type { Medio } from '../api/types';

function Contenido({ medio, alt, grande }: { medio: Medio; alt: string; grande?: boolean }) {
  return medio.tipo === 'VIDEO' ? (
    <video src={medio.url} controls={grande} muted={!grande} preload="metadata" className="media-fill" />
  ) : (
    <img src={medio.url} alt={alt} loading="lazy" className="media-fill" />
  );
}

/** Visor a pantalla completa con navegación por teclado (← → Esc). */
export function Lightbox({ medios, indice, alt, onCerrar, onCambiar }: { medios: Medio[]; indice: number; alt: string; onCerrar: () => void; onCambiar: (i: number) => void }) {
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
      if (e.key === 'ArrowRight') onCambiar((indice + 1) % medios.length);
      if (e.key === 'ArrowLeft') onCambiar((indice - 1 + medios.length) % medios.length);
    };
    document.addEventListener('keydown', alTeclear);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflow;
    };
  }, [indice, medios.length, onCerrar, onCambiar]);

  const medio = medios[indice];
  if (!medio) return null;

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Visor: ${alt}`} onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <button type="button" className="lightbox-close" onClick={onCerrar} aria-label="Cerrar visor">
        <X size={24} aria-hidden />
      </button>
      {medios.length > 1 && (
        <button type="button" className="lightbox-nav lightbox-prev" onClick={() => onCambiar((indice - 1 + medios.length) % medios.length)} aria-label="Anterior">
          <ChevronLeft size={28} aria-hidden />
        </button>
      )}
      <figure className="lightbox-figure">
        {medio.tipo === 'VIDEO' ? <video src={medio.url} controls autoPlay className="lightbox-media" /> : <img src={medio.url} alt={alt} className="lightbox-media" />}
        <figcaption>
          {alt} · {indice + 1} de {medios.length}
        </figcaption>
      </figure>
      {medios.length > 1 && (
        <button type="button" className="lightbox-nav lightbox-next" onClick={() => onCambiar((indice + 1) % medios.length)} aria-label="Siguiente">
          <ChevronRight size={28} aria-hidden />
        </button>
      )}
    </div>,
    document.body,
  );
}

/** Galería principal (imagen grande + miniaturas) de un cuerpo de agua. */
export function GaleriaMedios({ medios, alt }: { medios: Medio[]; alt: string }) {
  const [activo, setActivo] = useState(0);
  const [visor, setVisor] = useState<number | null>(null);

  if (medios.length === 0) {
    return (
      <div className="gallery-empty">
        <ImageIcon size={40} aria-hidden />
        <span>Aún no hay fotos ni videos de este cuerpo de agua.</span>
      </div>
    );
  }
  const actual = medios[Math.min(activo, medios.length - 1)];

  return (
    <div className="gallery">
      <button type="button" className="gallery-main" onClick={() => setVisor(activo)} aria-label="Ampliar">
        <Contenido medio={actual} alt={alt} />
        {actual.tipo === 'VIDEO' && (
          <span className="gallery-play" aria-hidden>
            <Play size={30} fill="currentColor" />
          </span>
        )}
      </button>
      {medios.length > 1 && (
        <div className="gallery-thumbs" role="list">
          {medios.map((m, i) => (
            <button key={m.id} type="button" role="listitem" className={clsx('gallery-thumb', i === activo && 'gallery-thumb-active')} onClick={() => setActivo(i)} aria-label={`Ver ${m.tipo === 'VIDEO' ? 'video' : 'imagen'} ${i + 1}`}>
              <Contenido medio={m} alt={`${alt} ${i + 1}`} />
              {m.tipo === 'VIDEO' && <Play size={16} className="gallery-thumb-play" fill="currentColor" aria-hidden />}
            </button>
          ))}
        </div>
      )}
      {visor !== null && <Lightbox medios={medios} indice={visor} alt={alt} onCerrar={() => setVisor(null)} onCambiar={setVisor} />}
    </div>
  );
}

/** Miniaturas pequeñas (evidencias de un muestreo) que abren el visor. */
export function MiniaturasMedios({ medios, alt, renderAccion }: { medios: Medio[]; alt: string; renderAccion?: (medio: Medio) => React.ReactNode }) {
  const [visor, setVisor] = useState<number | null>(null);
  if (medios.length === 0) return null;
  return (
    <>
      <div className="thumbs">
        {medios.map((m, i) => (
          <div key={m.id} className="thumb">
            <button type="button" className="thumb-btn" onClick={() => setVisor(i)} aria-label={`Ampliar ${m.tipo === 'VIDEO' ? 'video' : 'imagen'} ${i + 1}`}>
              <Contenido medio={m} alt={`${alt} ${i + 1}`} />
              {m.tipo === 'VIDEO' && <Play size={18} className="gallery-thumb-play" fill="currentColor" aria-hidden />}
            </button>
            {renderAccion?.(m)}
          </div>
        ))}
      </div>
      {visor !== null && <Lightbox medios={medios} indice={visor} alt={alt} onCerrar={() => setVisor(null)} onCambiar={setVisor} />}
    </>
  );
}
