import { Link } from "react-router-dom";
import Footer from "../components/layout/Footer";
import EncabezadoPagina from "../components/comun/EncabezadoPagina";
import Icono from "../components/comun/Icono";
import type { NombreIcono } from "../components/comun/Icono";
import { useTitulo } from "../hooks/useTitulo";

const PROMESAS: { icono: NombreIcono; titulo: string; texto: string }[] = [
  { icono: "oculto", titulo: "Sin cuenta, sin datos", texto: "Ver eventos, buscar y usar el mapa no guarda nada tuyo." },
  { icono: "mapa", titulo: "Tu ubicación es tuya", texto: "Si la compartes, solo se usa para calcular distancias en ese momento. No la guardamos." },
  { icono: "escudo", titulo: "No vendemos tus datos", texto: "No los vendemos ni los usamos para publicidad." },
];

const DATOS: { icono: NombreIcono; titulo: string; texto: string }[] = [
  { icono: "usuario", titulo: "Correo y nombre", texto: "Los da Google o tu registro con correo, a través de Firebase." },
  { icono: "camara", titulo: "Foto de perfil", texto: "Solo si decides subir una. Se ve junto a tus reseñas." },
  { icono: "corazon", titulo: "Favoritos y recordatorios", texto: "Los eventos que guardas y los avisos que activas." },
  { icono: "seguir", titulo: "Lo que sigues", texto: "Los artistas y lugares de los que quieres saber más." },
  { icono: "estrella", titulo: "Reseñas", texto: "Calificaciones, comentarios y fotos. Estas son públicas." },
  { icono: "mas", titulo: "Propuestas", texto: "Los eventos que mandas y si se publicaron." },
  { icono: "chat", titulo: "Historial del asistente", texto: "Para que veas tus conversaciones en cualquier dispositivo." },
];

export default function Privacidad() {
  useTitulo("Privacidad");
  return (
    <div className="pagina-cuenta pagina-texto">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <main id="contenido">
        <EncabezadoPagina etiqueta="Tus datos" titulo="Privacidad">
          <p className="encabezado-pagina-texto">
            Guardamos lo mínimo para que funcione tu cuenta y nada más. Aquí te contamos qué, para qué y cómo
            borrarlo.
          </p>
        </EncabezadoPagina>

        <div className="tarjetas-info">
          {PROMESAS.map((t) => (
            <article key={t.titulo} className="tarjeta-info">
              <span className="tarjeta-info-icono"><Icono nombre={t.icono} /></span>
              <h3>{t.titulo}</h3>
              <p>{t.texto}</p>
            </article>
          ))}
        </div>

        <section className="texto-seccion">
          <h2>Si creas una cuenta</h2>
          <p className="texto-seccion-intro">Guardamos únicamente lo necesario para las funciones de cuenta:</p>
          <ul className="lista-datos">
            {DATOS.map((d) => (
              <li key={d.titulo}>
                <span className="lista-datos-icono"><Icono nombre={d.icono} tamano={18} /></span>
                <span>
                  <b>{d.titulo}</b>
                  <small>{d.texto}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="texto-seccion tarjeta-texto">
          <h2><Icono nombre="chat" /> El asistente con inteligencia artificial</h2>
          <p>
            Para entender lo que escribes, el asistente manda tu mensaje a un servicio de inteligencia artificial
            externo. Solo se envía el texto del mensaje: no tu nombre, tu correo ni tu ubicación. Aun así, no escribas
            datos personales en el chat.
          </p>
          <p>
            Los eventos que te muestra salen siempre de nuestra base de datos, no de la inteligencia artificial. Tu
            conversación se guarda en tu cuenta para que la veas en cualquier dispositivo, y puedes borrarla cuando
            quieras.
          </p>
        </section>

        <div className="texto-dos-columnas">
          <section className="texto-seccion tarjeta-texto">
            <h2><Icono nombre="correo" /> Correos</h2>
            <p>
              Solo te escribimos para los recordatorios que tú activas y para avisarte de eventos nuevos de los
              artistas o lugares que sigues. Puedes quitarlos cuando quieras desde <Link to="/mi-cuenta">Mi cuenta</Link>.
            </p>
          </section>
          <section className="texto-seccion tarjeta-texto">
            <h2><Icono nombre="basura" /> Borrar tus datos</h2>
            <p>
              Puedes borrar tus reseñas, favoritos, recordatorios, foto e historial del asistente en cualquier
              momento. Para eliminar tu cuenta por completo, escríbenos desde <Link to="/acerca#contacto">Acerca</Link>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
