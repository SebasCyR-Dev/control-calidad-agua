import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import type { EstadoPublico } from '../api/types';
import { ESTADOS } from '../lib/domain';
import { EstadoBadge } from './Estado';

const CENTRO_BOLIVIA: [number, number] = [-16.9, -64.6];
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUCION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Marcador en forma de gota con el color del estado del agua. */
function iconoGota(estado: EstadoPublico) {
  return L.divIcon({
    className: 'drop-marker-wrap',
    html: `<span class="drop-marker" style="--estado-color:${ESTADOS[estado].color}"><span></span></span>`,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
    popupAnchor: [0, -36],
  });
}

/**
 * Leaflet calcula su geometría al crearse: si el contenedor aún no tiene su tamaño final (layout en
 * columnas, pestañas, fuentes que cargan…), los clics y las teselas quedan desfasados.
 * Se recalcula al montar y cada vez que el contenedor cambia de tamaño.
 */
function RecalcularTamano() {
  const mapa = useMap();
  useEffect(() => {
    const contenedor = mapa.getContainer();
    const observador = new ResizeObserver(() => mapa.invalidateSize());
    observador.observe(contenedor);
    const id = window.setTimeout(() => mapa.invalidateSize(), 200);
    return () => {
      observador.disconnect();
      window.clearTimeout(id);
    };
  }, [mapa]);
  return null;
}

/**
 * Un mapa que atrapa la rueda del mouse impide desplazar la página. Aquí la rueda solo hace zoom
 * cuando el usuario ya interactuó con el mapa (clic) y deja de hacerlo al sacar el puntero.
 */
function RuedaSoloTrasClic() {
  const mapa = useMap();
  useMapEvents({
    click: () => mapa.scrollWheelZoom.enable(),
    mouseout: () => mapa.scrollWheelZoom.disable(),
  });
  return null;
}

function AjustarVista({ puntos }: { puntos: [number, number][] }) {
  const mapa = useMap();
  useEffect(() => {
    if (puntos.length === 1) mapa.setView(puntos[0], 12);
    else if (puntos.length > 1) mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 12 });
  }, [mapa, puntos]);
  return null;
}

export interface PuntoMapa {
  id: string;
  nombre: string;
  latitud: number;
  longitud: number;
  estado: EstadoPublico;
  detalle?: string;
  href?: string;
}

/** Mapa con un marcador por cuerpo de agua, coloreado según su estado. */
export function MapaCuerposAgua({ puntos, altura = 480 }: { puntos: PuntoMapa[]; altura?: number | string; zoomScroll?: boolean }) {
  const coords = puntos.map((p) => [p.latitud, p.longitud] as [number, number]);
  return (
    <div className="map-frame" style={{ height: altura }}>
      <MapContainer center={CENTRO_BOLIVIA} zoom={5} scrollWheelZoom={false} className="map" aria-label="Mapa de cuerpos de agua">
        <TileLayer url={TILES} attribution={ATRIBUCION} />
        <RecalcularTamano />
        <RuedaSoloTrasClic />
        <AjustarVista puntos={coords} />
        {puntos.map((p) => (
          <Marker key={p.id} position={[p.latitud, p.longitud]} icon={iconoGota(p.estado)} title={p.nombre}>
            <Popup>
              <div className="map-popup">
                <strong>{p.nombre}</strong>
                {p.detalle && <span className="muted small">{p.detalle}</span>}
                <EstadoBadge estado={p.estado} />
                {p.href && <Link to={p.href}>Ver detalle →</Link>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function ClicEnMapa({ onElegir }: { onElegir: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onElegir(e.latlng.lat, e.latlng.lng) });
  return null;
}

function SeguirPunto({ punto }: { punto: [number, number] | null }) {
  const mapa = useMap();
  useEffect(() => {
    if (punto) mapa.setView(punto, Math.max(mapa.getZoom(), 11));
  }, [mapa, punto]);
  return null;
}

/** Elige una ubicación haciendo clic en el mapa o arrastrando el marcador. */
export function SelectorUbicacion({ latitud, longitud, onCambiar, altura = 320 }: { latitud: number | null; longitud: number | null; onCambiar: (lat: number, lng: number) => void; altura?: number }) {
  const punto: [number, number] | null = latitud !== null && longitud !== null ? [latitud, longitud] : null;
  const redondear = (n: number) => Number(n.toFixed(6));
  return (
    <div className="map-frame" style={{ height: altura }}>
      <MapContainer center={punto ?? CENTRO_BOLIVIA} zoom={punto ? 11 : 5} scrollWheelZoom={false} className="map" aria-label="Selector de ubicación">
        <TileLayer url={TILES} attribution={ATRIBUCION} />
        <RecalcularTamano />
        <RuedaSoloTrasClic />
        <ClicEnMapa onElegir={(lat, lng) => onCambiar(redondear(lat), redondear(lng))} />
        <SeguirPunto punto={punto} />
        {punto && (
          <Marker
            position={punto}
            icon={iconoGota('SIN_DATOS')}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = (e.target as L.Marker).getLatLng();
                onCambiar(redondear(lat), redondear(lng));
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
