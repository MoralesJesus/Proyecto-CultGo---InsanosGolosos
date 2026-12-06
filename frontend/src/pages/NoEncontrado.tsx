import { Link } from "react-router-dom";
import { useTitulo } from "../hooks/useTitulo";
import Footer from "../components/layout/Footer";

// cualquier direccion que no existe
export default function NoEncontrado() {
  useTitulo("Página no encontrada");
  return (
    <>
    <main className="no-encontrado" id="contenido">
      <p className="no-encontrado-codigo" aria-hidden="true">404</p>
      <h1>Esta página se fue de gira</h1>
      <p>No encontramos lo que buscabas. Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <div className="chips">
        <Link to="/" className="boton-cuenta">Ver los eventos</Link>
        <Link to="/proponer" className="accion-evento">Proponer un evento</Link>
      </div>
    </main>
    <Footer />
    </>
  );
}
