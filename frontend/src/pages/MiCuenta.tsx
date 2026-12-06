import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Evento, Propuesta } from "../types";
import { useAuth } from "../context/useAuth";
import { useCuenta } from "../context/useCuenta";
import { useEventos } from "../context/useEventos";
import { misPropuestas } from "../services/cuentaService";
import { cerrarSesion } from "../services/firebase";
import { esExpirado, fechaLarga } from "../utils/formato";
import BotonFavorito from "../components/cuenta/BotonFavorito";
import { EsqueletoLista } from "../components/comun/Esqueletos";
import { useTitulo } from "../hooks/useTitulo";

const TEXTO_ESTADO = { pendiente: "En revisión", aprobada: "Publicada", rechazada: "No publicada" };

// todo lo que la persona guardo: favoritos, recordatorios, seguidos y sus propuestas
export default function MiCuenta() {
  const { user } = useAuth();
  const { eventos } = useEventos();
  const { favoritos, recordatorios, seguidos, alternarRecordatorio, alternarSeguido } = useCuenta();
  const [propuestas, setPropuestas] = useState<Propuesta[] | null>(null);
  useTitulo("Mi cuenta");

  useEffect(() => {
    misPropuestas()
      .then(setPropuestas)
      .catch((e) => {
        console.error("No se pudieron cargar tus propuestas:", e);
        setPropuestas([]);
      });
  }, []);

  // los ids guardados -> eventos (un evento borrado simplemente ya no aparece)
  const deIds = (ids: number[]) =>
    ids.map((id) => eventos.find((e) => e.id === id)).filter((e): e is Evento => Boolean(e));
  const eventosFavoritos = deIds(favoritos);
  const eventosRecordatorio = deIds(recordatorios).filter((e) => !esExpirado(e.fecha));

  const itemEvento = (evento: Evento, extra: ReactNode) => (
    <li key={evento.id} className="cuenta-item">
      <div className="cuenta-item-texto">
        <Link to={`/evento/${evento.id}`}>{evento.nombre}</Link>
        <small>
          {evento.artista} · {fechaLarga(evento.fecha)}
          {evento.hora && `, ${evento.hora}`} · {evento.lugar}
          {esExpirado(evento.fecha) && " · Ya pasó"}
        </small>
      </div>
      {extra}
    </li>
  );

  return (
    <div className="pagina-cuenta">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <h1>Mi cuenta</h1>
      <p>
        Hola, {user?.displayName || user?.email}.{" "}
        <button type="button" className="resena-borrar" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </p>

      <section className="cuenta-seccion">
        <h2>
          Favoritos <small>{eventosFavoritos.length}</small>
        </h2>
        {eventosFavoritos.length === 0 ? (
          <p className="cuenta-vacio">Toca el ♡ de cualquier evento para guardarlo aquí.</p>
        ) : (
          <ul className="cuenta-lista">
            {eventosFavoritos.map((e) => itemEvento(e, <BotonFavorito evento={e} />))}
          </ul>
        )}
      </section>

      <section className="cuenta-seccion">
        <h2>
          Recordatorios <small>te mandamos un correo un día antes</small>
        </h2>
        {eventosRecordatorio.length === 0 ? (
          <p className="cuenta-vacio">En el detalle de un evento, toca "Recordarme" para recibir un correo antes.</p>
        ) : (
          <ul className="cuenta-lista">
            {eventosRecordatorio.map((e) =>
              itemEvento(
                e,
                <button type="button" className="accion-evento" onClick={() => alternarRecordatorio(e)}>
                  Quitar
                </button>
              )
            )}
          </ul>
        )}
      </section>

      <section className="cuenta-seccion">
        <h2>
          Sigues <small>te avisamos cuando tengan eventos nuevos</small>
        </h2>
        {seguidos.length === 0 ? (
          <p className="cuenta-vacio">En el detalle de un evento puedes seguir al artista o al lugar.</p>
        ) : (
          <div className="chips">
            {seguidos.map((s) => (
              <span key={`${s.tipo}-${s.nombre}`} className="chip">
                {s.nombre} <small>{s.tipo}</small>
                <button
                  type="button"
                  onClick={() => alternarSeguido(s.tipo, s.nombre)}
                  aria-label={`Dejar de seguir a ${s.nombre}`}
                  title="Dejar de seguir"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="cuenta-seccion">
        <h2>
          Mis propuestas <small><Link to="/proponer">+ Proponer un evento</Link></small>
        </h2>
        {propuestas === null ? (
          <EsqueletoLista filas={2} />
        ) : propuestas.length === 0 ? (
          <p className="cuenta-vacio">¿Sabes de un evento que no está? Propónlo y lo revisamos.</p>
        ) : (
          <ul className="cuenta-lista">
            {propuestas.map((p) => (
              <li key={p.id} className="cuenta-item">
                <div className="cuenta-item-texto">
                  {p.estado === "aprobada" && p.eventoId ? (
                    <Link to={`/evento/${p.eventoId}`}>{p.nombre}</Link>
                  ) : (
                    <strong>{p.nombre}</strong>
                  )}
                  <small>
                    {p.artista} · {fechaLarga(p.fecha)} · {p.lugar}
                    {p.estado === "rechazada" && p.motivo && ` · Motivo: ${p.motivo}`}
                  </small>
                </div>
                <span className={`estado-propuesta ${p.estado}`}>{TEXTO_ESTADO[p.estado]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
