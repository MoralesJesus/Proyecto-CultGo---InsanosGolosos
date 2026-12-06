import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { reenviarVerificacion, cerrarSesion, auth } from "../services/firebase";
import { useAuth } from "../context/useAuth";
import { destinoSeguro } from "../utils/sesion";
import { useTitulo } from "../hooks/useTitulo";

const VerificarCorreo = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [parametros] = useSearchParams();
  const destino = destinoSeguro(parametros.get("volver"));
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  useTitulo("Verifica tu correo");

  // si ya no hay sesion, regresa al login; si ya esta verificado, no hay nada que hacer aqui
  useEffect(() => {
    if (loading) return;
    if (!user) navigate("/login", { replace: true });
    else if (user.emailVerified) navigate(destino, { replace: true });
  }, [user, loading, navigate, destino]);

  // revisa cada 3 segundos si el usuario ya verifico su correo,
  // y lo regresa a donde estaba en cuanto lo haga
  useEffect(() => {
    const intervalo = setInterval(async () => {
      await auth.currentUser?.reload();
      if (auth.currentUser?.emailVerified) {
        clearInterval(intervalo);
        // recarga para que el estado de sesion se actualice con el correo ya verificado
        window.location.href = destino;
      }
    }, 3000);

    return () => clearInterval(intervalo);
  }, [destino]);

  const handleReenviar = async () => {
    setCargando(true);
    try {
      await reenviarVerificacion();
      setEnviado(true);
    } catch (e) {
      console.error(e);
    } finally {
      setCargando(false);
    }
  };

  const handleVolver = async () => {
    await cerrarSesion();
    navigate("/login", { replace: true });
  };

  return (
    <div className="pantalla-login">
      <div className="marca-login">
        <h1 className="titulo-animado">CultGo!</h1>
      </div>

      <div className="tarjeta-login">
        <h2>Verifica tu correo</h2>
        <p className="texto-ayuda">
          Te enviamos un enlace de verificación a <strong>{user?.email}</strong>.
          Ábrelo para continuar; esta página se actualizará sola en cuanto lo confirmes.
        </p>

        <button
          className="boton-google"
          onClick={handleReenviar}
          disabled={cargando || enviado}
        >
          {cargando ? "Enviando..." : enviado ? "Correo reenviado" : "Reenviar correo"}
        </button>

        <Link to={destino} className="login-sin-cuenta">
          ← Seguir explorando mientras tanto
        </Link>

        <p className="alternar-modo volver-login">
          <button type="button" onClick={handleVolver}>
            Usar otra cuenta
          </button>
        </p>
      </div>
    </div>
  );
};

export default VerificarCorreo;