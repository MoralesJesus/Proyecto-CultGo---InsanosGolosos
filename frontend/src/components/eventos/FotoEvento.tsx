import { useState } from 'react';
import type { Evento } from '../../types';
import { urlImagen } from '../../utils/imagenes';
import { colorDe, dibujoDe } from '../../utils/generos';

interface Props {
  evento: Pick<Evento, 'nombre' | 'genero' | 'imagen'>;
  className?: string;
}

// foto de portada de un evento. Acepta las tres fuentes que hay en el proyecto:
// fotos de ejemplo del frontend ("/eventos/rock.jpg"), fotos subidas desde el panel
// ("/uploads/...", las sirve el backend) y enlaces externos (https://...).
// Debajo siempre hay un fondo del color del genero con su dibujo, asi que si el evento
// no tiene foto, o el enlace esta roto, se ve ese fondo y nunca el icono de imagen rota.
const FotoEvento = ({ evento, className = '' }: Props) => {
  const src = urlImagen(evento.imagen?.trim());
  // se guarda QUE enlace fallo: si el admin cambia la foto, se vuelve a intentar sola
  const [fallo, setFallo] = useState<string>();
  const conFoto = !!src && fallo !== src;

  return (
    <div
      className={`foto-evento${conFoto ? ' con-foto' : ''} ${className}`.trim()}
      style={{ background: `radial-gradient(circle at 30% 20%, ${colorDe(evento.genero)}, #0b0c18 80%)` }}
    >
      <span className="foto-evento-dibujo" aria-hidden="true">
        {dibujoDe(evento.genero)}
      </span>
      {conFoto && (
        <img
          src={src}
          alt={`Foto de ${evento.nombre}`}
          loading="lazy"
          decoding="async"
          onError={() => setFallo(src)}
        />
      )}
    </div>
  );
};

export default FotoEvento;
