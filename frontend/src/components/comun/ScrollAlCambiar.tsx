import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// al cambiar de pagina se empieza desde arriba (o desde la seccion del #enlace)
export default function ScrollAlCambiar() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      // la seccion puede tardar un momento en aparecer (datos cargando)
      const id = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(), 50);
      return () => clearTimeout(id);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
