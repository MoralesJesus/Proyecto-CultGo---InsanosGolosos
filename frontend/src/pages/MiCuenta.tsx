import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { Evento, MiResena, Propuesta } from "../types";
import { useAuth } from "../context/useAuth";
import { useCuenta } from "../context/useCuenta";
import { useEventos } from "../context/useEventos";
import { misPropuestas, misResenas } from "../services/cuentaService";
import { cerrarSesion } from "../services/firebase";
import { esExpirado, fechaLarga, partesFecha } from "../utils/formato";
import { fondoImagen } from "../utils/imagenes";
import BotonFavorito from "../components/cuenta/BotonFavorito";
import FotoEvento from "../components/eventos/FotoEvento";
import Avatar from "../components/comun/Avatar";
import Footer from "../components/layout/Footer";
import { EsqueletoLista } from "../components/comun/Esqueletos";
import { useTitulo } from "../hooks/useTitulo";

const TEXTO_ESTADO = { pendiente: "En revisión", aprobada: "Publicada", rechazada: "No publicada" };

const SECCIONES = [
  { id: "favoritos", titulo: "Favoritos" },
  { id: "recordatorios", titulo: "Recordatorios" },
  { id: "sigues", titulo: "Sigues" },
  { id: "resenas", titulo: "Reseñas" },
  { id: "propuestas", titulo: "Propuestas" },
] as const;
type Seccion = (typeof SECCIONES)[number]["id"];

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const miembroDesdeTexto = (iso: string | null) => {
  const fecha = iso ? new Date(iso) : null;
  return fecha && !Number.isNaN(fecha.getTime()) ? `Miembro desde ${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}` : "";
};

const estrellas = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

// perfil de la persona: portada con su foto, numeros y pestañas con todo lo que guardo
export default function MiCuenta() {
  const { user } = useAuth();
  const { eventos } = useEventos();
  const { favoritos, recordatorios, seguidos, foto, miembroDesde, cambiarFoto, alternarRecordatorio, alternarSeguido } = useCuenta();
  const [propuestas, setPropuestas] = useState<Propuesta[] | null>(null);
  const [resenas, setResenas] = useState<MiResena[] | null>(null);
  const [params, setParams] = useSearchParams();
  useTitulo("Mi cuenta");

  // foto de perfil
  const archivoRef = useRef<HTMLInputElement>(null);
  const menuFotoRef = useRef<HTMLDivElement>(null);
  const [menuFoto, setMenuFoto] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [errorFoto, setErrorFoto] = useState("");

  useEffect(() => {
    misPropuestas()
      .then(setPropuestas)
      .catch((e) => {
        console.error("No se pudieron cargar tus propuestas:", e);
        setPropuestas([]);
      });
    misResenas()
      .then(setResenas)
      .catch((e) => {
        console.error("No se pudieron cargar tus reseñas:", e);
        setResenas([]);
      });
  }, []);

  // el menu de la foto se cierra al tocar fuera o con Escape
  useEffect(() => {
    if (!menuFoto) return;
    const fuera = (e: MouseEvent) => {
      if (!menuFotoRef.current?.contains(e.target as Node)) setMenuFoto(false);
    };
    const tecla = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setMenuFoto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [menuFoto]);

  const nombre = user?.displayName || user?.email || "Tu cuenta";
  // primero la foto subida a CultGo!; si no hay, la de Google
  const fotoVisible = foto ?? user?.photoURL ?? null;

  const elegirArchivo = () => {
    setMenuFoto(false);
    archivoRef.current?.click();
  };

  const alElegir = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // para poder elegir la misma foto otra vez
    if (!archivo) return;
    setErrorFoto("");
    setSubiendo(true);
    try {
      await cambiarFoto(archivo);
    } catch (error) {
      setErrorFoto(error instanceof Error ? error.message : "No se pudo subir la foto. Intenta de nuevo.");
    } finally {
      setSubiendo(false);
    }
  };

  const quitarFoto = async () => {
    setMenuFoto(false);
    setErrorFoto("");
    setSubiendo(true);
    try {
      await cambiarFoto(null);
    } catch (error) {
      setErrorFoto(error instanceof Error ? error.message : "No se pudo quitar la foto. Intenta de nuevo.");
    } finally {
      setSubiendo(false);
    }
  };

  // los ids guardados -> eventos (un evento borrado simplemente ya no aparece)
  const deIds = (ids: number[]) =>
    ids.map((id) => eventos.find((e) => e.id === id)).filter((e): e is Evento => Boolean(e));
  const eventosFavoritos = deIds(favoritos);
  const eventosRecordatorio = deIds(recordatorios).filter((e) => !esExpirado(e.fecha));

  // portada: la foto del proximo favorito (si tiene); si no, el fondo de colores
  const proximoConFoto = eventosFavoritos.find((e) => e.imagen && !esExpirado(e.fecha)) ?? eventosFavoritos.find((e) => e.imagen);
  const fondoPortada = proximoConFoto ? fondoImagen(proximoConFoto.imagen) : undefined;

  const pedida = params.get("seccion");
  const seccion: Seccion = SECCIONES.some((s) => s.id === pedida) ? (pedida as Seccion) : "favoritos";
  const irA = (id: Seccion) => setParams(id === "favoritos" ? {} : { seccion: id }, { replace: true });

  const conteo: Record<Seccion, number | null> = {
    favoritos: eventosFavoritos.length,
    recordatorios: eventosRecordatorio.length,
    sigues: seguidos.length,
    resenas: resenas?.length ?? null,
    propuestas: propuestas?.length ?? null,
  };

  // en el celular la barra de pestañas se desliza: se recorre para que se vea la elegida
  // (otra vez cuando llegan los numeros, porque cambian el ancho de las pestañas)
  const anchoPestanas = SECCIONES.map((s) => conteo[s.id]).join(",");
  useEffect(() => {
    const pestana = document.getElementById(`pestana-${seccion}`);
    const barra = pestana?.parentElement;
    if (!pestana || !barra) return;
    const distancia = pestana.getBoundingClientRect().left - barra.getBoundingClientRect().left - 16;
    barra.scrollLeft += distancia;
  }, [seccion, anchoPestanas]);

  // flechas izquierda/derecha para moverse entre pestañas (patron de "tabs" accesible)
  const teclaPestanas = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = SECCIONES.findIndex((s) => s.id === seccion);
    const siguiente = SECCIONES[(i + (e.key === "ArrowRight" ? 1 : SECCIONES.length - 1)) % SECCIONES.length];
    irA(siguiente.id);
    document.getElementById(`pestana-${siguiente.id}`)?.focus();
  };

  const vacio = (texto: ReactNode) => <p className="cuenta-vacio">{texto}</p>;

  const itemEvento = (evento: Evento, extra: ReactNode) => {
    const { dia, mes } = partesFecha(evento.fecha);
    return (
      <li key={evento.id} className="cuenta-item">
        <span className="cuenta-item-fecha" aria-hidden="true">
          <b>{dia}</b> {mes}
        </span>
        <div className="cuenta-item-texto">
          <Link to={`/evento/${evento.id}`}>{evento.nombre}</Link>
          <small>
            {fechaLarga(evento.fecha)}
            {evento.hora && `, ${evento.hora}`} · {evento.lugar}
          </small>
        </div>
        {extra}
      </li>
    );
  };

  const contenido = () => {
    switch (seccion) {
      case "favoritos":
        return eventosFavoritos.length === 0 ? (
          vacio(<>Toca el ♡ de cualquier evento para guardarlo aquí. <Link to="/">Ver eventos</Link></>)
        ) : (
          <div className="perfil-carteles">
            {eventosFavoritos.map((evento) => {
              const paso = esExpirado(evento.fecha) || evento.estado === "finalizado";
              return (
                <article key={evento.id} className={`perfil-cartel${paso ? " pasado" : ""}`}>
                  <Link to={`/evento/${evento.id}`} className="perfil-cartel-enlace">
                    <FotoEvento evento={evento} className="perfil-cartel-foto" />
                    <span className="perfil-cartel-info">
                      {evento.estado === "cancelado" ? (
                        <span className="perfil-cartel-etiqueta es-cancelado">Cancelado</span>
                      ) : paso ? (
                        <span className="perfil-cartel-etiqueta">Ya pasó</span>
                      ) : null}
                      <b>{evento.nombre}</b>
                      <small>{fechaLarga(evento.fecha)} · {evento.lugar}</small>
                    </span>
                  </Link>
                  <BotonFavorito evento={evento} className="perfil-cartel-favorito" />
                </article>
              );
            })}
          </div>
        );

      case "recordatorios":
        return eventosRecordatorio.length === 0 ? (
          vacio('En el detalle de un evento, toca "Recordarme" y te mandamos un correo un día antes.')
        ) : (
          <>
            <p className="perfil-nota">Te mandamos un correo un día antes de cada uno.</p>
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
          </>
        );

      case "sigues":
        return seguidos.length === 0 ? (
          vacio("En el detalle de un evento puedes seguir al artista o al lugar, y te avisamos cuando tengan eventos nuevos.")
        ) : (
          <>
            <p className="perfil-nota">Te avisamos por correo cuando tengan eventos nuevos.</p>
            <ul className="perfil-seguidos">
              {seguidos.map((s) => (
                <li key={`${s.tipo}-${s.nombre}`} className="perfil-seguido">
                  <span className={`perfil-seguido-icono ${s.tipo}`} aria-hidden="true">
                    {s.tipo === "artista" ? "♪" : "⌂"}
                  </span>
                  <span className="perfil-seguido-texto">
                    <b>{s.nombre}</b>
                    <small>{s.tipo === "artista" ? "Artista" : "Lugar"}</small>
                  </span>
                  <button type="button" className="accion-evento" onClick={() => alternarSeguido(s.tipo, s.nombre)}>
                    Dejar de seguir
                  </button>
                </li>
              ))}
            </ul>
          </>
        );

      case "resenas":
        return resenas === null ? (
          <EsqueletoLista filas={2} />
        ) : resenas.length === 0 ? (
          vacio("Cuando vayas a un evento, cuéntanos qué tal estuvo desde su página.")
        ) : (
          <ul className="cuenta-lista">
            {resenas.map((r) => (
              <li key={r.id} className="cuenta-item perfil-resena">
                <div className="cuenta-item-texto">
                  <Link to={`/evento/${r.eventoId}`}>{r.evento.nombre}</Link>
                  <span className="perfil-estrellas" aria-label={`${r.calificacion} de 5 estrellas`}>
                    {estrellas(r.calificacion)}
                  </span>
                  {r.texto && <p>{r.texto}</p>}
                  <small>{fechaLarga(r.evento.fecha)} · {r.evento.lugar}</small>
                </div>
                {r.foto && <FotoEvento evento={{ nombre: r.evento.nombre, genero: "", imagen: r.foto }} className="perfil-resena-foto" />}
              </li>
            ))}
          </ul>
        );

      case "propuestas":
        return propuestas === null ? (
          <EsqueletoLista filas={2} />
        ) : propuestas.length === 0 ? (
          vacio(<>¿Sabes de un evento que no está? <Link to="/proponer">Propónlo</Link> y lo revisamos.</>)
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
        );
    }
  };

  return (
    <div className="pagina-cuenta pagina-perfil">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>

      <main id="contenido">
        <header className="perfil-cabeza">
          <div className={`perfil-portada${fondoPortada ? " con-foto" : ""}`} aria-hidden="true">
            {fondoPortada && <div className="perfil-portada-foto" style={{ backgroundImage: fondoPortada }} />}
          </div>

          <div className="perfil-identidad">
            <div className="perfil-avatar-caja" ref={menuFotoRef}>
              <Avatar nombre={nombre} foto={fotoVisible} className="perfil-avatar" />
              {subiendo && <span className="perfil-avatar-cargando" role="status" aria-label="Guardando foto" />}
              <button
                type="button"
                className="perfil-avatar-boton"
                aria-haspopup="menu"
                aria-expanded={menuFoto}
                aria-label={foto ? "Cambiar o quitar tu foto de perfil" : "Subir una foto de perfil"}
                title={foto ? "Cambiar foto" : "Subir foto"}
                disabled={subiendo}
                onClick={() => (foto ? setMenuFoto((a) => !a) : elegirArchivo())}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
                  />
                </svg>
              </button>
              {menuFoto && (
                <div className="menu-flotante perfil-menu-foto" role="menu">
                  <button type="button" role="menuitem" onClick={elegirArchivo}>Subir otra foto</button>
                  <button type="button" role="menuitem" className="peligro" onClick={quitarFoto}>Quitar foto</button>
                </div>
              )}
              <input
                ref={archivoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="solo-lector"
                tabIndex={-1}
                aria-hidden="true"
                onChange={alElegir}
              />
            </div>

            <div className="perfil-datos">
              <h1>{nombre}</h1>
              <p>
                {user?.email}
                {miembroDesde && <> · {miembroDesdeTexto(miembroDesde)}</>}
              </p>
              {!foto && !errorFoto && (
                <p className="perfil-sugerencia">
                  {user?.photoURL ? "Usamos tu foto de Google. " : ""}
                  <button type="button" className="enlace-boton" onClick={elegirArchivo} disabled={subiendo}>
                    {user?.photoURL ? "Sube otra si quieres" : "Sube una foto de perfil"}
                  </button>{" "}
                  (opcional)
                </p>
              )}
              {errorFoto && <p className="mensaje-error" role="alert">{errorFoto}</p>}
            </div>

            <div className="perfil-acciones">
              <Link to="/proponer" className="boton-cuenta">Proponer un evento</Link>
              <button type="button" className="accion-evento" onClick={cerrarSesion}>Cerrar sesión</button>
            </div>
          </div>
        </header>

        <div className="perfil-numeros">
          {SECCIONES.slice(0, 4).map((s) => (
            <button
              key={s.id}
              type="button"
              className={`perfil-numero${seccion === s.id ? " activo" : ""}`}
              onClick={() => irA(s.id)}
            >
              <b>{conteo[s.id] ?? "–"}</b>
              <span>{s.titulo}</span>
            </button>
          ))}
        </div>

        <div className="perfil-pestanas" role="tablist" aria-label="Secciones de tu cuenta" onKeyDown={teclaPestanas}>
          {SECCIONES.map((s) => (
            <button
              key={s.id}
              id={`pestana-${s.id}`}
              type="button"
              role="tab"
              aria-selected={seccion === s.id}
              aria-controls="panel-perfil"
              tabIndex={seccion === s.id ? 0 : -1}
              className={seccion === s.id ? "activa" : ""}
              onClick={() => irA(s.id)}
            >
              {s.titulo}
              {conteo[s.id] !== null && conteo[s.id]! > 0 && <small>{conteo[s.id]}</small>}
            </button>
          ))}
        </div>

        <section id="panel-perfil" className="perfil-panel" role="tabpanel" aria-labelledby={`pestana-${seccion}`}>
          {contenido()}
        </section>
      </main>

      <Footer />
    </div>
  );
}
