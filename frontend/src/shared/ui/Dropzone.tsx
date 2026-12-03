import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { Spinner } from './Feedback';

export const FORMATOS_MEDIO = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
export const MAX_MEDIO_BYTES = 50 * 1024 * 1024;

/** Valida igual que el servidor (formato y 50 MB) para avisar antes de subir. Devuelve un mensaje o null. */
export function validarArchivo(archivo: File): string | null {
  if (!FORMATOS_MEDIO.includes(archivo.type)) return `"${archivo.name}": formato no permitido (usa JPG, PNG, WEBP, GIF, MP4 o WEBM).`;
  if (archivo.size > MAX_MEDIO_BYTES) return `"${archivo.name}": supera el máximo de 50 MB.`;
  if (archivo.size === 0) return `"${archivo.name}": el archivo está vacío.`;
  return null;
}

interface DropzoneProps {
  onArchivos: (archivos: File[]) => void;
  ocupado?: boolean;
  multiple?: boolean;
  texto?: string;
}

export function Dropzone({ onArchivos, ocupado, multiple = true, texto = 'Arrastra imágenes o videos aquí, o haz clic para elegir' }: DropzoneProps) {
  const entrada = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const recibir = (lista: FileList | null) => {
    const archivos = [...(lista ?? [])];
    if (archivos.length > 0) onArchivos(archivos);
    if (entrada.current) entrada.current.value = ''; // permite elegir el mismo archivo otra vez
  };

  return (
    <button
      type="button"
      className="dropzone"
      data-arrastrando={arrastrando}
      aria-disabled={ocupado}
      disabled={ocupado}
      onClick={() => entrada.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setArrastrando(true);
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={(e) => {
        e.preventDefault();
        setArrastrando(false);
        if (!ocupado) recibir(e.dataTransfer.files);
      }}
    >
      {ocupado ? <Spinner size={26} label="Subiendo archivos" /> : <UploadCloud size={28} aria-hidden />}
      <strong>{ocupado ? 'Subiendo…' : texto}</strong>
      <span className="small">JPG, PNG, WEBP, GIF, MP4 o WEBM · máximo 50 MB</span>
      <input ref={entrada} type="file" hidden multiple={multiple} accept={FORMATOS_MEDIO.join(',')} onChange={(e) => recibir(e.target.files)} />
    </button>
  );
}
