import { useEffect, useRef, useState } from "react";
import type { Evento } from "../../types";
import { descargarIcs, enlaceGoogleCalendar } from "../../utils/calendario";
import { esExpirado, fechaLarga } from "../../utils/formato";

type Menu = "calendario" | "compartir" | null;

// "Agregar al calendario" y "Compartir": no necesitan cuenta
export default function MasAcciones({ evento }: { evento: Evento }) {
  const [menu, setMenu] = useState<Menu>(null);
  const [copiado, setCopiado] = useState(false);
  const cajaRef = useRef<HTMLDivElement>(null);
  const url = `${window.location.origin}/evento/${evento.id}`;
  const texto = `${evento.nombre} · ${evento.artista} · ${fechaLarga(evento.fecha)}${evento.hora ? `, ${evento.hora}` : ""} en ${evento.lugar}`;

  useEffect(() => {
    if (!menu) return;
    const fuera = (e: MouseEvent) => {
      if (!cajaRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [menu]);

  useEffect(() => {
    if (!copiado) return;
    const t = setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(t);
  }, [copiado]);

  // en el celular se abre el menu de compartir del sistema (WhatsApp, Instagram...)
  const compartir = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: evento.nombre, text: texto, url });
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return; // la persona lo cerro
      }
    }
    setMenu(menu === "compartir" ? null : "compartir");
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch {
      window.prompt("Copia el enlace:", url);
    }
    setMenu(null);
  };

  // no tiene caso agendar un evento cancelado o que ya paso
  const sePuedeAgendar = evento.estado !== "cancelado" && evento.estado !== "finalizado" && !esExpirado(evento.fecha);

  return (
    <div className="mas-acciones" ref={cajaRef}>
      {sePuedeAgendar && (
      <div className="mas-acciones-caja">
        <button
          type="button"
          className="accion-evento"
          aria-haspopup="menu"
          aria-expanded={menu === "calendario"}
          onClick={() => setMenu(menu === "calendario" ? null : "calendario")}
        >
          <span aria-hidden="true">📅</span> Agregar al calendario
        </button>
        {menu === "calendario" && (
          <div className="menu-flotante" role="menu">
            <a href={enlaceGoogleCalendar(evento)} target="_blank" rel="noopener noreferrer" role="menuitem" onClick={() => setMenu(null)}>
              Google Calendar
            </a>
            <button type="button" role="menuitem" onClick={() => { descargarIcs(evento); setMenu(null); }}>
              Apple, Outlook u otro (.ics)
            </button>
          </div>
        )}
      </div>
      )}

      <div className="mas-acciones-caja">
        <button
          type="button"
          className="accion-evento"
          aria-haspopup="menu"
          aria-expanded={menu === "compartir"}
          onClick={compartir}
        >
          <span aria-hidden="true">↗</span> {copiado ? "¡Enlace copiado!" : "Compartir"}
        </button>
        {menu === "compartir" && (
          <div className="menu-flotante" role="menu">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${texto}\n${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenu(null)}
            >
              WhatsApp
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenu(null)}
            >
              Facebook
            </a>
            <button type="button" role="menuitem" onClick={copiar}>
              Copiar enlace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
