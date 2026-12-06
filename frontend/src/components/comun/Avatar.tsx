import { useState } from "react";
import { urlImagen } from "../../utils/imagenes";

interface Props {
  nombre: string;
  // foto subida a CultGo! ("/uploads/...") o enlace externo (foto de Google)
  foto?: string | null;
  className?: string;
}

// foto de perfil redonda; sin foto (o si no carga) se ve la inicial del nombre
export default function Avatar({ nombre, foto, className = "" }: Props) {
  const src = urlImagen(foto ?? undefined);
  // se guarda QUE foto fallo: si cambia, se vuelve a intentar
  const [fallo, setFallo] = useState<string>();
  const conFoto = !!src && fallo !== src;
  return (
    <span className={`avatar ${className}`.trim()} aria-hidden="true">
      {conFoto ? (
        <img src={src} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setFallo(src)} />
      ) : (
        (nombre.trim().charAt(0) || "?").toUpperCase()
      )}
    </span>
  );
}
