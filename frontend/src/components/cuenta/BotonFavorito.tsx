import type { MouseEvent } from "react";
import type { Evento } from "../../types";
import { useCuenta } from "../../context/useCuenta";

interface Props {
  evento: Evento;
  className?: string;
}

// corazon para guardar el evento; sin cuenta abre el aviso de iniciar sesion.
// Va encima de tarjetas que son enlaces, por eso no deja que el clic abra el evento.
export default function BotonFavorito({ evento, className = "" }: Props) {
  const { esFavorito, alternarFavorito } = useCuenta();
  const activo = esFavorito(evento.id);

  const alPresionar = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    alternarFavorito(evento);
  };

  return (
    <button
      type="button"
      className={`boton-favorito${activo ? " activo" : ""} ${className}`}
      onClick={alPresionar}
      aria-pressed={activo}
      aria-label={activo ? `Quitar ${evento.nombre} de favoritos` : `Guardar ${evento.nombre} en favoritos`}
      title={activo ? "Quitar de favoritos" : "Guardar en favoritos"}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
      </svg>
    </button>
  );
}
