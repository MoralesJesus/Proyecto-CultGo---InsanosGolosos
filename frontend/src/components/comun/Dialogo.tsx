import { useEffect } from "react";

interface Props {
  titulo: string;
  texto: string;
  textoConfirmar: string;
  // "peligro" pinta el boton de rojo (borrar, quitar...)
  peligro?: boolean;
  ocupado?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

// ventana de confirmacion con el estilo de la pagina (en lugar de window.confirm)
export default function Dialogo({ titulo, texto, textoConfirmar, peligro, ocupado, onConfirmar, onCancelar }: Props) {
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => e.key === "Escape" && onCancelar();
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [onCancelar]);

  return (
    <div className="aviso-cuenta-fondo" onClick={onCancelar}>
      <div
        className="aviso-cuenta"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialogo-titulo"
        aria-describedby="dialogo-texto"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="dialogo-titulo">{titulo}</h3>
        <p id="dialogo-texto">{texto}</p>
        <div className="aviso-cuenta-botones">
          <button type="button" className="aviso-cuenta-secundario" onClick={onCancelar} autoFocus>
            Cancelar
          </button>
          <button
            type="button"
            className={peligro ? "aviso-cuenta-peligro" : "aviso-cuenta-principal"}
            onClick={onConfirmar}
            disabled={ocupado}
          >
            {ocupado ? "Un momento..." : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
