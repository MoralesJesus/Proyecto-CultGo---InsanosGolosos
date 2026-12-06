import { useParams, Link } from 'react-router-dom';
import Footer from '../components/layout/Footer';
import { useEventos } from '../context/useEventos';
import { fechaLarga, partesFecha } from '../utils/formato';
import { clasificar } from '../utils/agenda';
import MasAcciones from '../components/eventos/MasAcciones';
import { enlaceRuta } from '../utils/mapas';
import { enlaceSeguro, urlImagen } from '../utils/imagenes';
import AccionesEvento from '../components/cuenta/AccionesEvento';
import Resenas from '../components/cuenta/Resenas';
import { EsqueletoDetalle } from '../components/comun/Esqueletos';
import { useTitulo } from '../hooks/useTitulo';

const DetalleEvento = () => {
  // toma el id que viene en la url, ej: /evento/2 -> id = "2"
  const { id } = useParams();
  const { eventos, cargando } = useEventos();

  // busca el evento cuyo id coincida (convertimos a numero porque useParams da texto)
  const evento = eventos.find((e) => e.id === Number(id));
  useTitulo(cargando ? undefined : evento ? evento.nombre : 'Evento no encontrado');

  if (cargando) return <EsqueletoDetalle />;

  // si no se encuentra el evento (id invalido), mostramos un mensaje
  if (!evento) {
    return (
      <div className="pagina-detalle">
        <div className="detalle-evento detalle-vacio">
          <p>Este evento no existe o ya fue eliminado.</p>
          <Link to="/" className="enlace-volver">← Volver al inicio</Link>
        </div>
      </div>
    );
  }

  const { dia, mes, semana } = partesFecha(evento.fecha);
  // aviso arriba si el evento se cancelo, cambio de fecha o ya paso
  const { grupo, etiqueta } = clasificar(evento);
  const aviso =
    evento.estado === 'cancelado'
      ? { clase: 'cancelado', texto: 'Este evento se canceló.' }
      : evento.estado === 'reprogramado'
        ? { clase: 'reprogramado', texto: `Este evento cambió de fecha. Ahora es el ${fechaLarga(evento.fecha, { conAnio: true }).toLowerCase()}.` }
        : grupo === 'terminado'
          ? { clase: 'finalizado', texto: 'Este evento ya pasó. ¿Fuiste? Deja tu reseña abajo.' }
          : null;

  return (
    <div className="pagina-detalle">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>

      <article className="detalle-evento">
        {/* foto arriba, con el titulo encima */}
        <header className={evento.imagen ? 'detalle-portada con-foto' : 'detalle-portada'}>
          {evento.imagen && (
            <img
              src={urlImagen(evento.imagen)}
              alt={`Foto de ${evento.nombre}`}
              className="imagen-detalle"
              decoding="async"
              fetchPriority="high"
            />
          )}
          <div className="detalle-titulo">
            <span className="etiqueta-genero">{evento.genero}</span>
            <h1>{evento.nombre}</h1>
            <p className="detalle-artista">{evento.artista}</p>
          </div>
        </header>

        {aviso && (
          <p className={`detalle-aviso detalle-aviso-${aviso.clase}`} role="status">
            {aviso.texto}
          </p>
        )}

        <div className="detalle-cuerpo">
          <div className="talon talon-detalle" aria-hidden="true">
            <span className="talon-semana">{semana}</span>
            <span className="talon-dia">{dia}</span>
            <span className="talon-mes">{mes}</span>
          </div>

          <div className="detalle-info">
            <dl className="detalle-datos">
              <div>
                <dt>Fecha</dt>
                <dd>
                  {fechaLarga(evento.fecha, { conAnio: true })}
                  {etiqueta && grupo === 'semana' && <span className="detalle-cuando">{etiqueta}</span>}
                </dd>
              </div>
              <div>
                <dt>Hora</dt>
                <dd>{evento.hora}</dd>
              </div>
              <div>
                <dt>Lugar</dt>
                <dd>{evento.lugar}</dd>
              </div>
              <div>
                <dt>Dirección</dt>
                <dd>{evento.direccion}</dd>
              </div>
            </dl>

            <AccionesEvento evento={evento} />
            <MasAcciones evento={evento} />

            <p className="detalle-descripcion">{evento.descripcion}</p>

            {/* botones de musica: solo aparecen si el evento tiene el link */}
            <div className="botones-musica">
              {evento.lugar && (
                // abre el camino desde donde esta el usuario, igual que la flechita del chat
                <a
                  href={enlaceRuta(evento)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="boton-musica boton-mapa"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  Cómo llegar
                </a>
              )}
              {enlaceSeguro(evento.enlaceSpotify) && (
                <a
                  href={enlaceSeguro(evento.enlaceSpotify)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="boton-musica boton-spotify"
                >
                  Escuchar en Spotify
                </a>
              )}
              {enlaceSeguro(evento.enlaceYoutube) && (
                <a
                  href={enlaceSeguro(evento.enlaceYoutube)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="boton-musica boton-youtube"
                >
                  Ver en YouTube
                </a>
              )}
            </div>
          </div>
        </div>
      </article>

      <Resenas evento={evento} />
      <Footer />
    </div>
  );
};

export default DetalleEvento;
