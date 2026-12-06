import { Link } from 'react-router-dom';
import type { Evento } from '../../types';
import FotoEvento from '../eventos/FotoEvento';
import BotonFavorito from '../cuenta/BotonFavorito';
import { claseEstado } from '../../utils/agenda';

interface Props {
  evento: Evento;
  etiqueta?: string;
  // distancia en km si el usuario compartio su ubicacion
  distanciaKm?: number;
  // para que las tarjetas entren una tras otra
  orden?: number;
}

const formatoKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);

// tarjeta vertical tipo cartel de concierto (seccion "Esta semana")
const TarjetaCartel = ({ evento, etiqueta, distanciaKm, orden = 0 }: Props) => {
  return (
    <Link
      to={`/evento/${evento.id}`}
      className={`cartel${claseEstado(evento)}`}
      style={{ animationDelay: `${orden * 0.08}s` }}
    >
      {/* foto de portada; sin foto (o si el enlace falla) queda el color del genero */}
      <FotoEvento evento={evento} className="cartel-fondo" />
      <span className="cartel-genero-gigante" aria-hidden="true">
        {evento.genero}
      </span>
      <div className="cartel-sombra" />
      {etiqueta && <span className={`cartel-etiqueta${claseEstado(evento)}`}>{etiqueta}</span>}
      <BotonFavorito evento={evento} className="cartel-favorito" />
      <div className="cartel-info">
        <small>
          {evento.genero} · {evento.hora}
        </small>
        <h3>{evento.nombre}</h3>
        <span className="cartel-lugar">
          {evento.lugar}
          {distanciaKm !== undefined && ` · a ${formatoKm(distanciaKm)}`}
        </span>
      </div>
    </Link>
  );
};

export default TarjetaCartel;
