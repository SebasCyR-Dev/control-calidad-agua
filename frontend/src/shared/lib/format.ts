const LOCALE = 'es-BO';

/** 'YYYY-MM-DD' o ISO completo → Date. Las fechas sin hora se interpretan en hora local (evita el desfase de un día). */
export function aFecha(valor: string): Date {
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (soloFecha) return new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]));
  return new Date(valor);
}

const fechaCorta = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' });
const fechaHora = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const formatearFecha = (valor?: string | null) =>
  valor ? fechaCorta.format(aFecha(valor)).replace('.', '') : '—';

export const formatearFechaHora = (valor?: string | null) =>
  valor ? fechaHora.format(aFecha(valor)).replace('.', '') : '—';

export function formatearRango(inicio: string, fin: string): string {
  return inicio === fin ? formatearFecha(inicio) : `${formatearFecha(inicio)} – ${formatearFecha(fin)}`;
}

export function formatearNumero(valor: number | null | undefined, decimales = 2): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—';
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: decimales, minimumFractionDigits: 0 }).format(valor);
}

/** "hace 3 días", "hoy", "ayer" */
export function haceCuanto(valor?: string | null, ahora = new Date()): string {
  if (!valor) return 'sin registros';
  const dias = Math.floor((ahora.getTime() - aFecha(valor).getTime()) / 86_400_000);
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'ayer';
  if (dias < 30) return `hace ${dias} días`;
  const meses = Math.floor(dias / 30);
  return meses === 1 ? 'hace 1 mes' : meses < 12 ? `hace ${meses} meses` : 'hace más de un año';
}

export const hoyIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

/** Texto sin tildes y en minúsculas, para búsquedas tolerantes ("rio" encuentra "Río"). */
export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function plural(n: number, singular: string, pluralTexto: string): string {
  return `${formatearNumero(n, 0)} ${n === 1 ? singular : pluralTexto}`;
}
