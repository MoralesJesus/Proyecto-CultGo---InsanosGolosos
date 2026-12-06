import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { Evento, MiResena, Propuesta } from "../types";
import { useAuth } from "../context/useAuth";
import { useCuenta } from "../context/useCuenta";
import { useEventos } from "../context/useEventos";
import { misPropuestas, misResenas } from "../services/cuentaService";
import { cerrarSesion } from "../services/firebase";
import { esExpirado, fechaLarga, partesFecha } from "../utils/formato";
import { clasificar } from "../utils/agenda";
import { normalizar } from "../utils/texto";
import { fondoImagen } from "../utils/imagenes";
import BotonFavorito from "../components/cuenta/BotonFavorito";
import FotoEvento from "../components/eventos/FotoEvento";
import Avatar from "../components/comun/Avatar";
import Footer from "../components/layout/Footer";
import { EsqueletoLista } from "../components/comun/Esqueletos";
import { useTitulo } from "../hooks/useTitulo";

const TEXTO_ESTADO = { pendiente: "En revisión", aprobada: "Publicada", rechazada: "No publicada" };

// iconos de linea para el menu lateral (24x24, trazo de 2px)
const ICONOS = {
  resumen: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  favoritos: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  recordatorios: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2ZM10 21h4",
  sigues: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M16 11l2 2 4-4",
  resenas: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z",
  propuestas: "M12 5v14M5 12h14",
  ajustes: "M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4",
};

const SECCIONES = [
  { id: "resumen", titulo: "Resumen" },
  { id: "favoritos", titulo: "Favoritos" },
  { id: "recordatorios", titulo: "Recordatorios" },
  { id: "sigues", titulo: "Sigues" },
  { id: "resenas", titulo: "Reseñas" },
  { id: "propuestas", titulo: "Propuestas" },
  { id: "ajustes", titulo: "Ajustes" },
] as const;
type Seccion = (typeof SECCIONES)[number]["id"];

const Icono = ({ seccion }: { seccion: Seccion }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONOS[seccion]} />
  </svg>
);

const cuandoEs = (dias: number) => (dias === 0 ? "¡Hoy!" : dias === 1 ? "Mañana" : `En ${dias} días`);

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const miembroDesdeTexto = (iso: string | null) => {
  const fecha = iso ? new Date(iso) : null;
  return fecha && !Number.isNaN(fecha.getTime()) ? `Miembro desde ${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}` : "";
};

const estrellas = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

// perfil de la persona: portada con su foto y un menu lateral con todo lo que guardo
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
  const seccion: Seccion = SECCIONES.some((s) => s.id === pedida) ? (pedida as Seccion) : "resumen";
  const irA = (id: Seccion) => setParams(id === "resumen" ? {} : { seccion: id }, { replace: true });

  // resumen: el proximo evento guardado (favorito o con recordatorio) y lo nuevo de quienes sigues
  const proximos = [...eventosFavoritos, ...eventosRecordatorio]
    .filter((e, i, lista) => lista.findIndex((x) => x.id === e.id) === i)
    .map((e) => clasificar(e))
    .filter((item) => item.grupo !== "terminado")
    .sort((a, b) => a.dias - b.dias);
  const proximo = proximos[0];
  const claves = new Set(seguidos.map((s) => `${s.tipo}:${normalizar(s.nombre)}`));
  const deSeguidos = eventos
    .map((e) => clasificar(e))
    .filter(
      (item) =>
        item.grupo !== "terminado" &&
        (claves.has(`artista:${normalizar(item.evento.artista)}`) || claves.has(`lugar:${normalizar(item.evento.lugar)}`))
    )
    .sort((a, b) => a.dias - b.dias)
    .slice(0, 4);

  const conteo: Record<Seccion, number | null> = {
    resumen: null,
    ajustes: null,
    favoritos: eventosFavoritos.length,
    recordatorios: eventosRecordatorio.length,
    sigues: seguidos.length,
    resenas: resenas?.length ?? null,
    propuestas: propuestas?.length ?? null,
  };

  // en el celular el menu es una barra que se desliza: se recorre para que se vea la seccion elegida
  // (otra vez cuando llegan los numeros, porque cambian el ancho de los botones)
  const anchoPestanas = SECCIONES.map((s) => conteo[s.id]).join(",");
  useEffect(() => {
    const pestana = document.getElementById(`menu-${seccion}`);
    const barra = pestana?.closest<HTMLElement>(".perfil-menu-lista");
    if (!pestana || !barra || barra.scrollWidth <= barra.clientWidth) return;
    const distancia = pestana.getBoundingClientRect().left - barra.getBoundingClientRect().left - 16;
    barra.scrollLeft += distancia;
  }, [seccion, anchoPestanas]);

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

  const tarjetaEvento = (evento: Evento, detalle?: string) => (
    <article key={evento.id} className="perfil-cartel">
      <Link to={`/evento/${evento.id}`} className="perfil-cartel-enlace">
        <FotoEvento evento={evento} className="perfil-cartel-foto" />
        <span className="perfil-cartel-info">
          {detalle && <span className="perfil-cartel-etiqueta">{detalle}</span>}
          <b>{evento.nombre}</b>
          <small>{fechaLarga(evento.fecha)} · {evento.lugar}</small>
        </span>
      </Link>
      <BotonFavorito evento={evento} className="perfil-cartel-favorito" />
    </article>
  );

  const contenido = () => {
    switch (seccion) {
      case "resumen":
        return (
          <>
            <div className="perfil-numeros">
              {(["favoritos", "recordatorios", "sigues", "resenas"] as const).map((id) => (
                <button key={id} type="button" className="perfil-numero" onClick={() => irA(id)}>
                  <b>{conteo[id] ?? "–"}</b>
                  <span>{SECCIONES.find((s) => s.id === id)?.titulo}</span>
                </button>
              ))}
            </div>

            <h2 className="perfil-subtitulo">Tu próximo evento</h2>
            {proximo ? (
              <Link to={`/evento/${proximo.evento.id}`} className="perfil-proximo">
                <FotoEvento evento={proximo.evento} className="perfil-proximo-foto" />
                <span className="perfil-proximo-info">
                  <span className="perfil-cartel-etiqueta destacada">{cuandoEs(proximo.dias)}</span>
                  <b>{proximo.evento.nombre}</b>
                  <small>
                    {fechaLarga(proximo.evento.fecha)}
                    {proximo.evento.hora && ` · ${proximo.evento.hora}`} · {proximo.evento.lugar}
                  </small>
                  {recordatorios.includes(proximo.evento.id) && (
                    <small className="perfil-proximo-aviso">Te mandaremos un recordatorio por correo</small>
                  )}
                </span>
                <span className="perfil-proximo-ver" aria-hidden="true">Ver →</span>
              </Link>
            ) : (
              vacio(<>Guarda un evento con ♡ y aquí verás cuánto falta. <Link to="/">Ver eventos</Link></>)
            )}

            <h2 className="perfil-subtitulo">Nuevos de quienes sigues</h2>
            {deSeguidos.length > 0 ? (
              <div className="perfil-carteles">
                {deSeguidos.map((item) => tarjetaEvento(item.evento, cuandoEs(item.dias)))}
              </div>
            ) : (
              vacio(
                seguidos.length === 0
                  ? "Sigue a un artista o lugar desde la página de un evento y aquí verás sus próximos eventos."
                  : "Por ahora no hay eventos próximos de quienes sigues. Te avisaremos por correo."
              )
            )}
          </>
        );

      case "ajustes":
        return (
          <div className="perfil-ajustes">
            <section className="perfil-ajuste">
              <Avatar nombre={nombre} foto={fotoVisible} className="perfil-ajuste-avatar" />
              <div className="perfil-ajuste-texto">
                <h2>Foto de perfil</h2>
                <p>
                  {foto
                    ? "Se ve en tu cuenta, en el menú y junto a tus reseñas."
                    : user?.photoURL
                      ? "Ahora usamos tu foto de Google. Puedes subir otra si quieres."
                      : "Es opcional. Sin foto se muestra la inicial de tu nombre."}
                </p>
              </div>
              <div className="perfil-ajuste-botones">
                <button type="button" className="accion-evento" onClick={elegirArchivo} disabled={subiendo}>
                  {foto ? "Cambiar foto" : "Subir foto"}
                </button>
                {foto && (
                  <button type="button" className="accion-evento peligro" onClick={quitarFoto} disabled={subiendo}>
                    Quitar foto
                  </button>
                )}
              </div>
            </section>

            <section className="perfil-ajuste">
              <div className="perfil-ajuste-texto">
                <h2>Correos</h2>
                <p>
                  Te escribimos a <b>{user?.email}</b> solo para los recordatorios que activas ({eventosRecordatorio.length}) y
                  cuando quienes sigues ({seguidos.length}) publican eventos nuevos.
                </p>
              </div>
              <div className="perfil-ajuste-botones">
                <button type="button" className="accion-evento" onClick={() => irA("recordatorios")}>Recordatorios</button>
                <button type="button" className="accion-evento" onClick={() => irA("sigues")}>Seguidos</button>
              </div>
            </section>

            <section className="perfil-ajuste">
              <div className="perfil-ajuste-texto">
                <h2>Tus datos</h2>
                <p>
                  Qué guardamos y cómo pedir que borremos tu cuenta: <Link to="/privacidad">Privacidad</Link>.
                </p>
              </div>
              <div className="perfil-ajuste-botones">
                <button type="button" className="accion-evento" onClick={cerrarSesion}>Cerrar sesión</button>
              </div>
            </section>
          </div>
        );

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

        <div className="perfil-cuerpo">
          <nav className="perfil-menu" aria-label="Secciones de tu cuenta">
            <ul className="perfil-menu-lista">
              {SECCIONES.map((s) => (
                <li key={s.id}>
                  <button
                    id={`menu-${s.id}`}
                    type="button"
                    className={seccion === s.id ? "activo" : ""}
                    aria-current={seccion === s.id ? "page" : undefined}
                    onClick={() => irA(s.id)}
                  >
                    <Icono seccion={s.id} />
                    <span>{s.titulo}</span>
                    {conteo[s.id] !== null && conteo[s.id]! > 0 && <small>{conteo[s.id]}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <section className="perfil-panel" aria-labelledby="perfil-panel-titulo">
            <h2 id="perfil-panel-titulo" className="perfil-panel-titulo">
              {SECCIONES.find((s) => s.id === seccion)?.titulo}
            </h2>
            {contenido()}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
