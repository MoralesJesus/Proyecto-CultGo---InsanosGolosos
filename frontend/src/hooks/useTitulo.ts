import { useEffect } from "react";

// cambia el titulo de la pestaña: useTitulo("Mi cuenta") -> "Mi cuenta · CultGo!"
export const useTitulo = (titulo?: string) => {
  useEffect(() => {
    document.title = titulo ? `${titulo} · CultGo!` : "CultGo! · Música en vivo en Oaxaca";
  }, [titulo]);
};
