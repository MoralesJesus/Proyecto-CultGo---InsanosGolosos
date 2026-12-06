import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Evento, Resena } from "../../types";
import { useAuth } from "../../context/useAuth";
import { useCuenta } from "../../context/useCuenta";
import { useRequiereCuenta } from "../../context/useRequiereCuenta";
import { borrarResena, guardarResena, obtenerResenas, subirImagenUsuario } from "../../services/cuentaService";
import { esExpirado } from "../../utils/formato";
import { urlImagen } from "../../utils/imagenes";
import CampoImagen from "../admin/CampoImagen";
import { esAdmin } from "../../config/admins";
import Dialogo from "../comun/Dialogo";
import { EsqueletoLista } from "../comun/Esqueletos";
import Avatar from "../comun/Avatar";

const Estrellas = ({ valor }: { valor: number }) => (
  <span className="estrellas" aria-label={`${valor} de 5 estrellas`}>
    {"★★★★★".slice(0, valor)}
    <span className="estrellas-vacias">{"★★★★★".slice(valor)}</span>
  </span>
);

const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });

// reseñas del evento: todos las leen; para escribir una se necesita cuenta y que el evento ya haya sido
export default function Resenas({ evento }: { evento: Evento }) {
  const { user } = useAuth();
  const { lista: hayCuenta, foto: fotoPropia } = useCuenta();
  const pedirCuenta = useRequiereCuenta();

  const [resenas, setResenas] = useState<Resena[]>([]);
  // para que evento y sesion ya se cargaron las reseñas
  const claveCarga = `${evento.id}-${user?.uid ?? ""}-${hayCuenta}`;
  const [cargadoPara, setCargadoPara] = useState("");
  const cargando = cargadoPara !== claveCarga;
  const [escribiendo, setEscribiendo] = useState(false);
  const [calificacion, setCalificacion] = useState(0);
  const [texto, setTexto] = useState("");
  const [foto, setFoto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [porBorrar, setPorBorrar] = useState<Resena | null>(null);
  const [borrando, setBorrando] = useState(false);
  const [errorLista, setErrorLista] = useState("");

  // se recargan al cambiar de sesion para saber cual es "la mia"
  useEffect(() => {
    let vigente = true;
    obtenerResenas(evento.id)
      .then((r) => vigente && setResenas(r))
      .catch((e) => console.error("No se pudieron cargar las reseñas:", e))
      .finally(() => vigente && setCargadoPara(claveCarga));
    return () => {
      vigente = false;
    };
  }, [evento.id, claveCarga]);

  const mia = resenas.find((r) => r.propia);
  const yaFue = (esExpirado(evento.fecha) || evento.estado === "finalizado" ||
    // el mismo dia tambien se vale (al salir del concierto)
    evento.fecha === new Date().toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" })) &&
    evento.estado !== "cancelado";
  const promedio = resenas.length ? resenas.reduce((s, r) => s + r.calificacion, 0) / resenas.length : 0;

  const abrirFormulario = () => {
    if (!pedirCuenta("dejar una reseña")) return;
    setCalificacion(mia?.calificacion ?? 0);
    setTexto(mia?.texto ?? "");
    setFoto(mia?.foto ?? "");
    setError("");
    setEscribiendo(true);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!calificacion) {
      setError("Elige cuántas estrellas le das.");
      return;
    }
    setGuardando(true);
    setError("");
    try {
      const nueva = await guardarResena(evento.id, { calificacion, texto: texto.trim(), foto: foto || undefined });
      setResenas((actuales) => [nueva, ...actuales.filter((r) => !r.propia)]);
      setEscribiendo(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar tu reseña.");
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async () => {
    if (!porBorrar) return;
    setBorrando(true);
    setErrorLista("");
    try {
      await borrarResena(porBorrar.id);
      setResenas((actuales) => actuales.filter((r) => r.id !== porBorrar.id));
    } catch (err) {
      setErrorLista(err instanceof Error ? err.message : "No se pudo borrar la reseña.");
    } finally {
      setBorrando(false);
      setPorBorrar(null);
    }
  };

  return (
    <section className="resenas" aria-labelledby="titulo-resenas">
      <div className="resenas-cabeza">
        <div>
          <h2 id="titulo-resenas">Reseñas</h2>
          {resenas.length > 0 && (
            <p className="resenas-resumen">
              <Estrellas valor={Math.round(promedio)} /> {promedio.toFixed(1)} · {resenas.length}{" "}
              {resenas.length === 1 ? "reseña" : "reseñas"}
            </p>
          )}
        </div>
        {yaFue && !escribiendo && (
          <button type="button" className="accion-evento" onClick={abrirFormulario}>
            {mia ? "Editar mi reseña" : "✎ Escribir reseña"}
          </button>
        )}
      </div>

      {escribiendo && (
        <form className="resena-formulario" onSubmit={enviar}>
          <div className="selector-estrellas" role="radiogroup" aria-label="Calificación">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={calificacion === n}
                aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
                className={n <= calificacion ? "llena" : ""}
                onClick={() => setCalificacion(n)}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="¿Qué tal estuvo? (opcional)"
            maxLength={1000}
            rows={4}
          />
          <CampoImagen
            valor={foto}
            onCambio={setFoto}
            subir={subirImagenUsuario}
            titulo="Foto (opcional)"
            ayuda="Tu foto se verá junto a tu reseña."
            permitirEnlace={false}
          />
          {error && <p className="mensaje-error">{error}</p>}
          <div className="resena-botones">
            <button type="button" className="accion-evento" onClick={() => setEscribiendo(false)}>
              Cancelar
            </button>
            <button type="submit" className="accion-evento activa" disabled={guardando}>
              {guardando ? "Guardando..." : "Publicar reseña"}
            </button>
          </div>
        </form>
      )}

      {cargando ? (
        <EsqueletoLista filas={2} />
      ) : resenas.length === 0 ? (
        <p className="resenas-vacio">
          {yaFue
            ? "Nadie ha escrito una reseña todavía. ¿Fuiste? Cuéntanos qué tal estuvo."
            : "Cuando pase el evento, quienes fueron podrán dejar su reseña aquí."}
        </p>
      ) : (
        <ul className="resenas-lista">
          {resenas.map((r) => (
            <li key={r.id} className="resena">
              <div className="resena-cabeza">
                <Avatar nombre={r.autor} foto={r.propia ? (fotoPropia ?? user?.photoURL) : r.autorFoto} className="resena-avatar" />
                <strong>{r.propia ? "Tú" : r.autor}</strong>
                <Estrellas valor={r.calificacion} />
                <small>{fechaCorta(r.creadoEn)}</small>
              </div>
              {r.texto && <p>{r.texto}</p>}
              {r.foto && (
                <a href={urlImagen(r.foto)} target="_blank" rel="noopener noreferrer">
                  <img src={urlImagen(r.foto)} alt={`Foto de ${r.propia ? "tu reseña" : r.autor}`} className="resena-foto" loading="lazy" decoding="async" />
                </a>
              )}
              {(r.propia || esAdmin(user?.email)) && (
                <button type="button" className="resena-borrar" onClick={() => setPorBorrar(r)}>
                  Borrar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {errorLista && <p className="mensaje-error">{errorLista}</p>}

      {porBorrar && (
        <Dialogo
          titulo="Borrar reseña"
          texto={porBorrar.propia ? "¿Seguro que quieres borrar tu reseña? No se puede deshacer." : `¿Borrar la reseña de ${porBorrar.autor}? No se puede deshacer.`}
          textoConfirmar="Borrar"
          peligro
          ocupado={borrando}
          onConfirmar={borrar}
          onCancelar={() => setPorBorrar(null)}
        />
      )}
    </section>
  );
}
