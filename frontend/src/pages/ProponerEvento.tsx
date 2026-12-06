import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import CampoImagen from "../components/admin/CampoImagen";
import { proponerEvento, subirImagenUsuario } from "../services/cuentaService";
import { a12Horas, isoADma } from "../utils/formato";
import { useTitulo } from "../hooks/useTitulo";
import EncabezadoPagina from "../components/comun/EncabezadoPagina";
import Icono from "../components/comun/Icono";
import Footer from "../components/layout/Footer";

const PASOS = [
  { titulo: "Llenas el formulario", texto: "Con lo que sepas del evento." },
  { titulo: "Lo revisamos", texto: "Un admin confirma los datos." },
  { titulo: "Se publica", texto: "Y te avisamos por correo." },
];

const CONSEJOS = [
  "Escribe el nombre tal como aparece en el cartel.",
  "Si sabes la dirección exacta, ponla: así sale bien en el mapa.",
  "Un cartel o una foto ayuda a que más gente lo vea.",
  "Agrega Spotify o YouTube para que se escuche al artista.",
];

const VACIO = {
  nombre: "",
  artista: "",
  genero: "",
  fecha: "",
  hora: "",
  lugar: "",
  direccion: "",
  descripcion: "",
  enlaceSpotify: "",
  enlaceYoutube: "",
  imagen: "",
};

const hoyIso = () => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
};

// formulario para que cualquiera con cuenta proponga un evento; un admin lo revisa antes de publicarlo
export default function ProponerEvento() {
  const [datos, setDatos] = useState(VACIO);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [enviada, setEnviada] = useState(false);
  useTitulo("Proponer un evento");

  const cambiar = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    for (const enlace of [datos.enlaceSpotify, datos.enlaceYoutube]) {
      if (enlace.trim() && !/^https:\/\//i.test(enlace.trim())) {
        setError("Los enlaces deben empezar con https://");
        return;
      }
    }
    setEnviando(true);
    try {
      await proponerEvento({
        nombre: datos.nombre.trim(),
        artista: datos.artista.trim(),
        genero: datos.genero.trim(),
        fecha: isoADma(datos.fecha),
        hora: datos.hora ? a12Horas(datos.hora) : "",
        lugar: datos.lugar.trim(),
        direccion: datos.direccion.trim(),
        descripcion: datos.descripcion.trim(),
        enlaceSpotify: datos.enlaceSpotify.trim() || undefined,
        enlaceYoutube: datos.enlaceYoutube.trim() || undefined,
        imagen: datos.imagen || undefined,
      });
      setEnviada(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar tu propuesta.");
    } finally {
      setEnviando(false);
    }
  };

  if (enviada) {
    return (
      <div className="pagina-cuenta pagina-texto">
        <Link to="/" className="enlace-volver">← Volver al inicio</Link>
        <div className="propuesta-enviada" role="status">
          <span className="propuesta-enviada-icono"><Icono nombre="palomita" tamano={34} /></span>
          <h2>¡Gracias por tu propuesta!</h2>
          <p>
            La revisaremos pronto. Te mandaremos un correo cuando la publiquemos,
            y puedes ver cómo va en Mi cuenta.
          </p>
          <div className="chips">
            <Link to="/mi-cuenta" className="boton-cuenta">Ir a Mi cuenta</Link>
            <button
              type="button"
              className="accion-evento"
              onClick={() => {
                setDatos(VACIO);
                setEnviada(false);
              }}
            >
              Proponer otro
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="pagina-cuenta pagina-texto pagina-proponer">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <main id="contenido">
        <EncabezadoPagina etiqueta="Comparte la música" titulo="Proponer un evento">
          <p className="encabezado-pagina-texto">
            ¿Tocas, organizas o sabes de un evento de música en Oaxaca? Compártelo y, después de revisarlo, lo
            publicamos para que más gente lo encuentre.
          </p>
          <ol className="pasos">
            {PASOS.map((paso, i) => (
              <li key={paso.titulo}>
                <span className="pasos-numero">{i + 1}</span>
                <span>
                  <b>{paso.titulo}</b>
                  <small>{paso.texto}</small>
                </span>
              </li>
            ))}
          </ol>
        </EncabezadoPagina>

        <div className="proponer-cuerpo">
          <form className="formulario-proponer" onSubmit={enviar}>
            <fieldset className="formulario-cuenta">
              <legend><span className="pasos-numero">1</span> El evento</legend>
              <label className="ancho">
                Nombre del evento
                <input name="nombre" value={datos.nombre} onChange={cambiar} required maxLength={255} placeholder="Ej. Noche de jazz en el Llano" />
              </label>
              <label>
                Artista o grupo
                <input name="artista" value={datos.artista} onChange={cambiar} required maxLength={255} />
              </label>
              <label>
                <span>Género <span className="opcional">(opcional)</span></span>
                <input name="genero" value={datos.genero} onChange={cambiar} maxLength={100} placeholder="Rock, jazz, son istmeño..." />
              </label>
            </fieldset>

            <fieldset className="formulario-cuenta">
              <legend><span className="pasos-numero">2</span> Cuándo y dónde</legend>
              <label>
                Fecha
                <input type="date" name="fecha" value={datos.fecha} onChange={cambiar} min={hoyIso()} required />
              </label>
              <label>
                <span>Hora <span className="opcional">(opcional)</span></span>
                <input type="time" name="hora" value={datos.hora} onChange={cambiar} />
              </label>
              <label>
                Lugar
                <input name="lugar" value={datos.lugar} onChange={cambiar} required maxLength={255} placeholder="Ej. Jardín El Llano" />
              </label>
              <label>
                <span>Dirección <span className="opcional">(opcional)</span></span>
                <input name="direccion" value={datos.direccion} onChange={cambiar} maxLength={255} placeholder="Calle, número y colonia" />
              </label>
            </fieldset>

            <fieldset className="formulario-cuenta">
              <legend><span className="pasos-numero">3</span> Más detalles <span className="opcional">(todo opcional)</span></legend>
              <label className="ancho">
                Descripción
                <textarea name="descripcion" value={datos.descripcion} onChange={cambiar} rows={4} maxLength={2000} placeholder="¿De qué se trata? ¿Hay cover? ¿Algo que deba saber la gente?" />
              </label>
              <div className="ancho">
                <CampoImagen
                  valor={datos.imagen}
                  onCambio={(url) => setDatos((d) => ({ ...d, imagen: url }))}
                  subir={subirImagenUsuario}
                  titulo="Cartel o foto"
                  ayuda="Esta foto se usará si publicamos el evento."
                  permitirEnlace={false}
                />
              </div>
              <label>
                Enlace de Spotify
                <input name="enlaceSpotify" value={datos.enlaceSpotify} onChange={cambiar} placeholder="https://open.spotify.com/..." />
              </label>
              <label>
                Enlace de YouTube
                <input name="enlaceYoutube" value={datos.enlaceYoutube} onChange={cambiar} placeholder="https://www.youtube.com/..." />
              </label>
            </fieldset>

            {error && <p className="mensaje-error" role="alert">{error}</p>}

            <div className="formulario-proponer-pie">
              <p>Un admin revisará los datos antes de publicarlos.</p>
              <button type="submit" className="boton-cuenta" disabled={enviando}>
                <Icono nombre="enviar" tamano={18} />
                {enviando ? "Enviando..." : "Enviar propuesta"}
              </button>
            </div>
          </form>

          <aside className="proponer-consejos" aria-label="Consejos">
            <h2><Icono nombre="foco" /> Consejos</h2>
            <ul>
              {CONSEJOS.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p>
              Puedes ver cómo van tus propuestas en <Link to="/mi-cuenta?seccion=propuestas">Mi cuenta</Link>.
            </p>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
