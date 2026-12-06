import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { AvisoCuentaContext } from "./avisoCuentaContexto";
import { useAuth } from "./useAuth";
import { enlaceLogin } from "../utils/sesion";

// Muestra el aviso "Inicia sesion o registrate" cuando alguien sin cuenta
// intenta usar una funcion que la necesita (ver useRequiereCuenta).
export function AvisoCuentaProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const ubicacion = useLocation();
  const [motivo, setMotivo] = useState<string | null>(null);

  const pedirCuenta = useCallback(
    (texto: string) => {
      if (user?.emailVerified) return true;
      setMotivo(texto);
      return false;
    },
    [user]
  );

  const cerrar = () => setMotivo(null);

  // se cierra con Escape
  useEffect(() => {
    if (motivo === null) return;
    const alPresionar = (e: KeyboardEvent) => e.key === "Escape" && setMotivo(null);
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [motivo]);

  // al iniciar sesion regresa a la pagina donde estaba
  const volver = ubicacion.pathname + ubicacion.search + ubicacion.hash;
  const sinVerificar = !!user && !user.emailVerified;

  return (
    <AvisoCuentaContext.Provider value={pedirCuenta}>
      {children}

      {motivo !== null && (
        <div className="aviso-cuenta-fondo" onClick={cerrar}>
          <div
            className="aviso-cuenta"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aviso-cuenta-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="aviso-cuenta-cerrar" onClick={cerrar} aria-label="Cerrar">
              ×
            </button>

            {sinVerificar ? (
              <>
                <h3 id="aviso-cuenta-titulo">Verifica tu correo</h3>
                <p>
                  Para {motivo} primero confirma tu correo con el enlace que te enviamos.
                </p>
                <div className="aviso-cuenta-botones">
                  <Link to="/verificar-correo" className="aviso-cuenta-principal" onClick={cerrar}>
                    Verificar correo
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h3 id="aviso-cuenta-titulo">Inicia sesión o regístrate</h3>
                <p>Para {motivo} necesitas una cuenta de CultGo!. Es gratis y tarda un minuto.</p>
                <div className="aviso-cuenta-botones">
                  <Link to={enlaceLogin(volver)} className="aviso-cuenta-secundario" onClick={cerrar}>
                    Iniciar sesión
                  </Link>
                  <Link to={enlaceLogin(volver, true)} className="aviso-cuenta-principal" onClick={cerrar}>
                    Registrarme
                  </Link>
                </div>
              </>
            )}

            <button className="aviso-cuenta-despues" onClick={cerrar}>
              Ahora no, sigo explorando
            </button>
          </div>
        </div>
      )}
    </AvisoCuentaContext.Provider>
  );
}
