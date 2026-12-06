import type { ReactNode } from "react";

interface Props {
  etiqueta: string;
  titulo: string;
  children?: ReactNode;
}

// encabezado de las paginas de texto (Acerca, Privacidad, Proponer): tarjeta con papel picado
export default function EncabezadoPagina({ etiqueta, titulo, children }: Props) {
  return (
    <header className="encabezado-pagina">
      <span className="encabezado-pagina-etiqueta">{etiqueta}</span>
      <h1>{titulo}</h1>
      {children}
    </header>
  );
}
