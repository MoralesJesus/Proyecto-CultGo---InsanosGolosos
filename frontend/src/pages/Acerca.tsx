import { Link } from "react-router-dom";
import Footer from "../components/layout/Footer";
import EncabezadoPagina from "../components/comun/EncabezadoPagina";
import Icono from "../components/comun/Icono";
import type { NombreIcono } from "../components/comun/Icono";
import { useTitulo } from "../hooks/useTitulo";

// correo de contacto opcional (frontend/.env: VITE_CORREO_CONTACTO=...)
const CORREO_CONTACTO = import.meta.env.VITE_CORREO_CONTACTO as string | undefined;

const SIN_CUENTA: { icono: NombreIcono; titulo: string; texto: string }[] = [
  { icono: "calendario", titulo: "Todos los eventos", texto: "Lo de hoy, esta semana y lo que viene, sin necesidad de crear una cuenta." },
  { icono: "mapa", titulo: "Busca y ubica", texto: "Filtra por artista, lugar o género y mira en el mapa qué te queda cerca." },
  { icono: "chat", titulo: "Pregúntale al asistente", texto: "Escribe como hablas: “¿qué hay de jazz este fin de semana?”." },
];

const CON_CUENTA: { icono: NombreIcono; texto: string }[] = [
  { icono: "corazon", texto: "Guardar favoritos" },
  { icono: "campana", texto: "Recordatorios por correo" },
  { icono: "seguir", texto: "Seguir artistas y lugares" },
  { icono: "estrella", texto: "Reseñas con foto" },
  { icono: "mas", texto: "Proponer eventos" },
];

export default function Acerca() {
  useTitulo("Acerca");
  return (
    <div className="pagina-cuenta pagina-texto">
      <Link to="/" className="enlace-volver">← Volver al inicio</Link>
      <main id="contenido">
        <EncabezadoPagina etiqueta="Quiénes somos" titulo="Acerca de CultGo!">
          <p className="encabezado-pagina-texto">
            Reunimos en un solo lugar los conciertos y tocadas de música alternativa del centro de Oaxaca de
            Juárez: rock, jazz, electrónica, son, hip hop y más. La idea es simple: que no te enteres de un buen
            evento cuando ya pasó.
          </p>
        </EncabezadoPagina>

        <section className="texto-seccion">
          <h2>Qué puedes hacer</h2>
          <div className="tarjetas-info">
            {SIN_CUENTA.map((t) => (
              <article key={t.titulo} className="tarjeta-info">
                <span className="tarjeta-info-icono"><Icono nombre={t.icono} /></span>
                <h3>{t.titulo}</h3>
                <p>{t.texto}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="texto-seccion con-cuenta">
          <div>
            <h2>Con una cuenta gratis</h2>
            <p>Entra con Google o con tu correo y desbloquea:</p>
          </div>
          <ul className="lista-iconos">
            {CON_CUENTA.map((t) => (
              <li key={t.texto}>
                <Icono nombre={t.icono} tamano={18} />
                {t.texto}
              </li>
            ))}
          </ul>
        </section>

        <section id="contacto" className="texto-seccion llamado">
          <span className="tarjeta-info-icono"><Icono nombre={CORREO_CONTACTO ? "correo" : "musica"} /></span>
          <div className="llamado-texto">
            <h2>Contacto</h2>
            {CORREO_CONTACTO ? (
              <p>¿Dudas, correcciones o quieres colaborar? Escríbenos y te respondemos.</p>
            ) : (
              <p>¿Organizas un evento o encontraste un dato equivocado? Mándanos la información y el equipo la revisa.</p>
            )}
          </div>
          {CORREO_CONTACTO ? (
            <a href={`mailto:${CORREO_CONTACTO}`} className="boton-cuenta">{CORREO_CONTACTO}</a>
          ) : (
            <Link to="/proponer" className="boton-cuenta">Proponer un evento</Link>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
