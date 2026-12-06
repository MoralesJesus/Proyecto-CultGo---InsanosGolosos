import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import CampoImagen from "../components/admin/CampoImagen";
import { proponerEvento, subirImagenUsuario } from "../services/cuentaService";
import { a12Horas, isoADma } from "../utils/formato";
import { useTitulo } from "../hooks/useTitulo";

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
      <div className="pagina-cuenta">
        <Link to="/" className="enlace-volver">← Volver al inicio</Link>
        <div className="propuesta-enviada">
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
      </div>
    );
  }

  return (
    <div className="pagina-cuenta">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <h1>Proponer un evento</h1>
      <p>
        ¿Tocas, organizas o sabes de un evento de música en Oaxaca? Compártelo y, después de
        revisarlo, lo publicamos para que más gente lo encuentre.
      </p>

      <form className="formulario-cuenta" onSubmit={enviar}>
        <label className="ancho">
          Nombre del evento
          <input name="nombre" value={datos.nombre} onChange={cambiar} required maxLength={255} />
        </label>
        <label>
          Artista o grupo
          <input name="artista" value={datos.artista} onChange={cambiar} required maxLength={255} />
        </label>
        <label>
          <span>Género <span className="opcional">(rock, jazz, son istmeño...)</span></span>
          <input name="genero" value={datos.genero} onChange={cambiar} maxLength={100} />
        </label>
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
          <input name="lugar" value={datos.lugar} onChange={cambiar} required maxLength={255} />
        </label>
        <label>
          <span>Dirección <span className="opcional">(opcional)</span></span>
          <input name="direccion" value={datos.direccion} onChange={cambiar} maxLength={255} />
        </label>
        <label className="ancho">
          <span>Descripción <span className="opcional">(opcional)</span></span>
          <textarea name="descripcion" value={datos.descripcion} onChange={cambiar} rows={4} maxLength={2000} />
        </label>
        <label>
          <span>Enlace de Spotify <span className="opcional">(opcional)</span></span>
          <input name="enlaceSpotify" value={datos.enlaceSpotify} onChange={cambiar} placeholder="https://open.spotify.com/..." />
        </label>
        <label>
          <span>Enlace de YouTube <span className="opcional">(opcional)</span></span>
          <input name="enlaceYoutube" value={datos.enlaceYoutube} onChange={cambiar} placeholder="https://www.youtube.com/..." />
        </label>

        <div className="ancho">
          <CampoImagen
            valor={datos.imagen}
            onCambio={(url) => setDatos((d) => ({ ...d, imagen: url }))}
            subir={subirImagenUsuario}
            titulo="Cartel o foto (opcional)"
            ayuda="Esta foto se usará si publicamos el evento."
            permitirEnlace={false}
          />
        </div>

        {error && <p className="mensaje-error ancho">{error}</p>}

        <div className="formulario-cuenta-pie ancho">
          <p>Un admin revisará los datos antes de publicarlos.</p>
          <button type="submit" className="boton-cuenta" disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar propuesta"}
          </button>
        </div>
      </form>
    </div>
  );
}
