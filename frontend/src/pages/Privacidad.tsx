import { Link } from "react-router-dom";
import Footer from "../components/layout/Footer";
import { useTitulo } from "../hooks/useTitulo";

export default function Privacidad() {
  useTitulo("Privacidad");
  return (
    <div className="pagina-cuenta pagina-texto">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <main id="contenido">
        <h1>Privacidad</h1>
        <p>
          Puedes usar CultGo! sin cuenta: ver eventos, buscar, usar el mapa y el asistente. En ese caso
          no guardamos datos tuyos. Si compartes tu ubicación, se usa solo en tu navegador para calcular
          distancias y no se envía a nuestro servidor.
        </p>

        <h2>Si creas una cuenta</h2>
        <p>Guardamos únicamente lo necesario para las funciones de cuenta:</p>
        <ul>
          <li>Tu correo y tu nombre (los da Google o el registro con correo, a través de Firebase).</li>
          <li>Los eventos que marcas como favoritos y los recordatorios que activas.</li>
          <li>Los artistas y lugares que sigues.</li>
          <li>Tus reseñas, calificaciones y las fotos que subas con ellas (estas son públicas).</li>
          <li>Los eventos que propones y si fueron aprobados.</li>
          <li>Tu historial de conversación con el asistente, para que lo veas en cualquier dispositivo.</li>
        </ul>

        <h2>Correos</h2>
        <p>
          Solo te escribimos para los recordatorios que tú activas y para avisarte de eventos nuevos de
          los artistas o lugares que sigues. Puedes quitarlos desde <Link to="/mi-cuenta">Mi cuenta</Link>.
        </p>

        <h2>Lo que no hacemos</h2>
        <p>No vendemos ni compartimos tus datos con terceros, y no usamos publicidad.</p>

        <h2>Borrar tus datos</h2>
        <p>
          Puedes borrar tus reseñas, favoritos, recordatorios y el historial del asistente en cualquier
          momento. Si quieres que eliminemos tu cuenta por completo, contáctanos desde la página{" "}
          <Link to="/acerca#contacto">Acerca</Link>.
        </p>
      </main>
      <Footer />
    </div>
  );
}
