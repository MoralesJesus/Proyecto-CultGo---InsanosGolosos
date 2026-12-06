import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import CargandoPagina from "../comun/CargandoPagina";
import { enlaceLogin } from "../../utils/sesion";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { pathname, search } = useLocation();
  const aqui = pathname + search;

  if (loading) return <CargandoPagina />;
  // al terminar de iniciar sesion regresa a esta misma pagina
  if (!user) return <Navigate to={enlaceLogin(aqui)} replace />;

  // si el usuario entro con correo/contraseña y no ha verificado su correo,
  // lo mandamos a la pantalla de verificacion antes de dejarlo pasar
  if (!user.emailVerified) {
    return <Navigate to={`/verificar-correo?volver=${encodeURIComponent(aqui)}`} replace />;
  }

  return <>{children}</>;
}