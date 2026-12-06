import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { EventoEnAgenda } from '../../utils/agenda';
import { calcularDistancia } from '../../utils/distancia';
import { enlaceRuta } from '../../utils/mapas';
import { fechaLarga } from '../../utils/formato';

interface Props {
  // solo eventos que aun no pasan (esta semana y proximos)
  eventos: EventoEnAgenda[];
  ubicacion: { lat: number; lon: number } | null;
  cargandoUbicacion: boolean;
  onPedirUbicacion: () => void;
}

const RADIO_CERCA_KM = 3;
// si el usuario esta muy lejos (otra ciudad), no se incluye su punto: el mapa quedaria diminuto
const MAXIMO_PARA_DIBUJAR_KM = 25;
// centro de Oaxaca de Juarez, por si algo falla al calcular los limites
const CENTRO_OAXACA: [number, number] = [17.0654, -96.7236];

// mapa de OpenStreetMap (gratis, sin clave); en el CSS se oscurece para que combine con la pagina
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUCION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const tipoPin = (item: EventoEnAgenda) =>
  item.dias === 0 ? 'hoy' : item.grupo === 'semana' ? 'semana' : 'proximo';

const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

// mapa real (Leaflet + OpenStreetMap) con un pin por evento
const MapaCercanos = ({ eventos, ubicacion, cargandoUbicacion, onPedirUbicacion }: Props) => {
  const navigate = useNavigate();
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const capa = useRef<Leaflet.LayerGroup | null>(null);
  const libreria = useRef<typeof Leaflet | null>(null);
  const [listo, setListo] = useState(false);
  const [falloCarga, setFalloCarga] = useState(false);

  const conCoordenadas = eventos.filter(
    ({ evento }) => Number.isFinite(evento.latitud) && Number.isFinite(evento.longitud)
  );
  const hayEventos = conCoordenadas.length > 0;

  const distanciaDe = (item: EventoEnAgenda) =>
    ubicacion ? calcularDistancia(ubicacion.lat, ubicacion.lon, item.evento.latitud, item.evento.longitud) : Infinity;

  const masCercano =
    ubicacion && hayEventos
      ? conCoordenadas.reduce((mejor, item) => (distanciaDe(item) < distanciaDe(mejor) ? item : mejor))
      : null;
  const dibujarUsuario = !!masCercano && distanciaDe(masCercano) <= MAXIMO_PARA_DIBUJAR_KM;

  // crea el mapa una sola vez; leaflet se descarga solo cuando hace falta
  useEffect(() => {
    if (!hayEventos || mapa.current) return;
    let cancelado = false;
    import('leaflet')
      .then((modulo) => {
        if (cancelado || !contenedor.current) return;
        const L = (modulo as unknown as { default?: typeof Leaflet }).default ?? (modulo as typeof Leaflet);
        libreria.current = L;
        const nuevo = L.map(contenedor.current, {
          center: CENTRO_OAXACA,
          zoom: 14,
          scrollWheelZoom: false, // no atrapa el scroll de la pagina
        });
        L.tileLayer(TILES, { attribution: ATRIBUCION, maxZoom: 19 }).addTo(nuevo);
        mapa.current = nuevo;
        capa.current = L.layerGroup().addTo(nuevo);
        setListo(true);
      })
      .catch(() => {
        if (!cancelado) setFalloCarga(true);
      });
    return () => {
      cancelado = true;
    };
  }, [hayEventos]);

  // al desmontar se libera el mapa
  useEffect(
    () => () => {
      mapa.current?.remove();
      mapa.current = null;
    },
    []
  );

  // pines y punto del usuario
  const claveEventos = conCoordenadas.map((i) => `${i.evento.id}:${i.evento.latitud},${i.evento.longitud}:${tipoPin(i)}`).join('|');
  const claveUsuario = dibujarUsuario && ubicacion ? `${ubicacion.lat},${ubicacion.lon}` : '';

  useEffect(() => {
    const L = libreria.current;
    const grupo = capa.current;
    const m = mapa.current;
    if (!listo || !L || !grupo || !m) return;

    grupo.clearLayers();
    const puntos: [number, number][] = [];

    conCoordenadas.forEach((item) => {
      const { evento } = item;
      const punto: [number, number] = [evento.latitud, evento.longitud];
      puntos.push(punto);

      const icono = L.divIcon({
        className: `mapa-marcador mapa-marcador-${tipoPin(item)}`,
        html: '<span class="mapa-gota"></span>',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -28],
      });

      const globo = document.createElement('div');
      globo.className = 'mapa-globo';
      globo.innerHTML = `
        <b>${escapar(evento.nombre)}</b>
        <span>${escapar(evento.lugar)}</span>
        <span>${escapar(fechaLarga(evento.fecha))}${evento.hora ? ` · ${escapar(evento.hora)}` : ''}</span>
        <a href="/evento/${encodeURIComponent(String(evento.id))}">Ver evento</a>`;
      globo.querySelector('a')?.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(`/evento/${evento.id}`);
      });

      L.marker(punto, { icon: icono, title: `${evento.nombre} en ${evento.lugar}`, alt: evento.nombre, riseOnHover: true })
        .bindPopup(globo, { closeButton: true, maxWidth: 240 })
        .addTo(grupo);
    });

    if (claveUsuario && ubicacion) {
      const yo: [number, number] = [ubicacion.lat, ubicacion.lon];
      puntos.push(yo);
      L.marker(yo, {
        icon: L.divIcon({
          className: 'mapa-yo',
          html: '<span class="mapa-yo-onda"></span>',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
        title: 'Tú estás aquí',
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(grupo);
    }

    if (puntos.length === 1) m.setView(puntos[0], 15);
    else if (puntos.length > 1) m.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las claves resumen eventos y ubicacion
  }, [listo, claveEventos, claveUsuario, navigate]);

  if (!hayEventos) return null;

  const cerca = ubicacion ? conCoordenadas.filter((i) => distanciaDe(i) <= RADIO_CERCA_KM).length : 0;

  const titulo = !ubicacion
    ? `${conCoordenadas.length} ${conCoordenadas.length === 1 ? 'evento' : 'eventos'} en el mapa`
    : cerca > 0
      ? `${cerca} ${cerca === 1 ? 'evento' : 'eventos'} cerca de ti`
      : 'No hay eventos a menos de 3 km';

  return (
    <section id="mapa" className="mapa-cercanos" aria-label="Mapa de eventos">
      <div className="mapa-lienzo">
        <div ref={contenedor} className="mapa-real">
          {falloCarga && <p className="mapa-error">No pudimos cargar el mapa. Revisa tu conexión.</p>}
        </div>

        <div className="mapa-pie">
          <div>
            <b>{titulo}</b>
            <small className="mapa-leyenda">
              <span style={{ background: 'var(--grana)' }} /> Hoy
              <span style={{ background: 'var(--cempasuchil)' }} /> Esta semana
              <span style={{ background: 'var(--cantera)' }} /> Más adelante
            </small>
          </div>
          {masCercano ? (
            <a href={enlaceRuta(masCercano.evento)} target="_blank" rel="noopener noreferrer" className="mapa-boton">
              Cómo llegar al más cercano
            </a>
          ) : (
            <button type="button" onClick={onPedirUbicacion} disabled={cargandoUbicacion} className="mapa-boton">
              {cargandoUbicacion ? 'Buscando...' : 'Usar mi ubicación'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default MapaCercanos;
