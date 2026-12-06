import { Link } from 'react-router-dom';

const anio = new Date().getFullYear();

// pie de pagina con enlaces utiles; se usa en las paginas publicas
const Footer = () => {
  return (
    <footer className="pie-pagina">
      <div className="pie-marca">
        <Link to="/" className="pie-logo">
          CultGo<span>!</span>
        </Link>
        <p>Música en vivo en el centro de Oaxaca de Juárez.</p>
      </div>
      <nav className="pie-enlaces" aria-label="Enlaces del pie de página">
        <Link to="/acerca">Acerca de CultGo!</Link>
        <Link to="/proponer">Proponer un evento</Link>
        <Link to="/acerca#contacto">Contacto</Link>
        <Link to="/privacidad">Privacidad</Link>
      </nav>
      <p className="pie-legal">© {anio} CultGo! · Hecho en Oaxaca</p>
    </footer>
  );
};

export default Footer;
