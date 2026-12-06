import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "firebase/auth";
import { cerrarSesion } from "../../services/firebase";
import { esAdmin } from "../../config/admins";
import { useCuenta } from "../../context/useCuenta";
import Avatar from "../comun/Avatar";

// boton con la inicial de la persona; al tocarlo se abre un menu con su cuenta.
// Asi la barra no se llena de botones, sobre todo en el celular.
export default function MenuUsuario({ user }: { user: User }) {
  const [abierto, setAbierto] = useState(false);
  const cajaRef = useRef<HTMLDivElement>(null);
  const nombre = user.displayName || user.email || "Mi cuenta";
  const { foto } = useCuenta();

  // se cierra al tocar fuera o con Escape
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!cajaRef.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  const cerrar = () => setAbierto(false);

  return (
    <div className="menu-usuario" ref={cajaRef}>
      <button
        type="button"
        className="menu-usuario-boton"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
      >
        <Avatar nombre={nombre} foto={foto ?? user.photoURL} className="menu-usuario-avatar" />
        <span className="menu-usuario-nombre">{nombre}</span>
        <span className="menu-usuario-flecha" aria-hidden="true">▾</span>
      </button>

      {abierto && (
        <div className="menu-usuario-lista" role="menu">
          <p className="menu-usuario-correo">{user.email}</p>
          <Link to="/mi-cuenta" role="menuitem" onClick={cerrar}>Mi cuenta</Link>
          <Link to="/proponer" role="menuitem" onClick={cerrar}>Proponer un evento</Link>
          {esAdmin(user.email) && (
            <Link to="/admin" role="menuitem" onClick={cerrar} className="menu-usuario-admin">Panel de admin</Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              cerrar();
              cerrarSesion();
            }}
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
