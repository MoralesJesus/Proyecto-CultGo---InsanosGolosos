import type { MouseEvent } from "react";

// enlace oculto que aparece al presionar Tab: lleva directo al contenido principal
export default function SaltarAlContenido() {
  const saltar = (e: MouseEvent<HTMLAnchorElement>) => {
    // en el inicio el contenido empieza en el buscador (#eventos)
    const destino = ["#contenido", "#eventos", "main", "h1"]
      .map((selector) => document.querySelector<HTMLElement>(selector))
      .find(Boolean);
    if (!destino) return;
    e.preventDefault();
    if (!destino.hasAttribute("tabindex")) destino.setAttribute("tabindex", "-1");
    destino.focus();
    destino.scrollIntoView({ block: "start" });
  };
  return (
    <a href="#contenido" className="saltar-contenido" onClick={saltar}>
      Saltar al contenido
    </a>
  );
}
