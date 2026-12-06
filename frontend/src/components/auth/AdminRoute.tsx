import type { ReactNode } from "react";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { useCuenta } from "../../context/useCuenta";
import CargandoPagina from "../comun/CargandoPagina";

// el backend dice si la cuenta es admin (GET /api/cuenta); asi los correos de los
// admins no quedan a la vista en el codigo de la pagina. De todas formas el backend
// revisa el permiso en cada cambio.
export default function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { lista, fallo, esAdmin } = useCuenta();

  if (loading) return <CargandoPagina />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.emailVerified && !lista && !fallo) return <CargandoPagina />;

  if (!esAdmin) {
    return (
      <div className="admin-sin-permiso">
        <h2>No tienes permiso</h2>
        <p>
          {fallo
            ? "No pudimos revisar tu cuenta. Revisa tu conexión y recarga la página."
            : "Esta zona es solo para administradores."}
        </p>
        <Link to="/">Volver al inicio</Link>
      </div>
    );
  }

  return <>{children}</>;
}
