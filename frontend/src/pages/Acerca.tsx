import { Link } from "react-router-dom";
import Footer from "../components/layout/Footer";
import { useTitulo } from "../hooks/useTitulo";

// correo de contacto opcional (frontend/.env: VITE_CORREO_CONTACTO=...)
const CORREO_CONTACTO = import.meta.env.VITE_CORREO_CONTACTO as string | undefined;

export default function Acerca() {
  useTitulo("Acerca");
  return (
    <div className="pagina-cuenta pagina-texto">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <main id="contenido">
        <h1>Acerca de CultGo!</h1>
        <p>
          CultGo! reúne en un solo lugar los conciertos y tocadas de música alternativa del centro de
          Oaxaca de Juárez: rock, jazz, electrónica, son, hip hop y más. La idea es simple: que no te
          enteres de un buen evento cuando ya pasó.
        </p>

        <h2>Qué puedes hacer</h2>
        <ul>
          <li>Ver los eventos de la semana y los próximos, sin necesidad de crear una cuenta.</li>
          <li>Buscar por artista, lugar o género y ver en el mapa qué te queda cerca.</li>
          <li>Preguntarle al asistente cosas como “¿qué hay de jazz este fin de semana?”.</li>
          <li>
            Con una cuenta gratuita: guardar favoritos, recibir recordatorios por correo, seguir a tus
            artistas y lugares, dejar reseñas con foto y proponer eventos.
          </li>
        </ul>

        <h2 id="contacto">Contacto</h2>
        {CORREO_CONTACTO ? (
          <p>
            ¿Dudas, correcciones o quieres colaborar? Escríbenos a{" "}
            <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>.
          </p>
        ) : (
          <p>
            ¿Organizas un evento o encontraste un dato equivocado? Usa{" "}
            <Link to="/proponer">Proponer un evento</Link> y el equipo lo revisará.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
