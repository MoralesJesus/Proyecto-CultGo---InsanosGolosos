import type { Evento } from "../../types";
import { useCuenta } from "../../context/useCuenta";
import { esExpirado } from "../../utils/formato";

// botones del detalle del evento: guardar, recordatorio y seguir artista/lugar.
// Sin cuenta, cualquiera de ellos abre el aviso "Inicia sesion o registrate".
export default function AccionesEvento({ evento }: { evento: Evento }) {
  const { esFavorito, tieneRecordatorio, sigue, alternarFavorito, alternarRecordatorio, alternarSeguido } = useCuenta();
  const favorito = esFavorito(evento.id);
  const recordatorio = tieneRecordatorio(evento.id);
  const sigueArtista = sigue("artista", evento.artista);
  const sigueLugar = !!evento.lugar && sigue("lugar", evento.lugar);
  // solo se puede pedir recordatorio de eventos que no han pasado ni se cancelaron
  const proximo = !esExpirado(evento.fecha) && evento.estado !== "cancelado" && evento.estado !== "finalizado";

  return (
    <div className="acciones-evento">
      <button
        type="button"
        className={`accion-evento${favorito ? " activa" : ""}`}
        onClick={() => alternarFavorito(evento)}
        aria-pressed={favorito}
      >
        <span aria-hidden="true">{favorito ? "♥" : "♡"}</span>
        {favorito ? "Guardado" : "Guardar"}
      </button>

      {proximo && (
        <button
          type="button"
          className={`accion-evento${recordatorio ? " activa" : ""}`}
          onClick={() => alternarRecordatorio(evento)}
          aria-pressed={recordatorio}
        >
          <span aria-hidden="true">🔔</span>
          {recordatorio ? "Te lo recordaremos" : "Recordarme"}
        </button>
      )}

      <button
        type="button"
        className={`accion-evento${sigueArtista ? " activa" : ""}`}
        onClick={() => alternarSeguido("artista", evento.artista)}
        aria-pressed={sigueArtista}
      >
        <span aria-hidden="true">{sigueArtista ? "✓" : "+"}</span>
        {sigueArtista ? `Sigues a ${evento.artista}` : `Seguir a ${evento.artista}`}
      </button>

      {evento.lugar && (
        <button
          type="button"
          className={`accion-evento${sigueLugar ? " activa" : ""}`}
          onClick={() => alternarSeguido("lugar", evento.lugar)}
          aria-pressed={sigueLugar}
        >
          <span aria-hidden="true">{sigueLugar ? "✓" : "+"}</span>
          {sigueLugar ? `Sigues ${evento.lugar}` : `Seguir ${evento.lugar}`}
        </button>
      )}
    </div>
  );
}
