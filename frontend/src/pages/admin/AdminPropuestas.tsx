import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { EstadoPropuesta, Propuesta } from "../../types";
import { obtenerPropuestas, rechazarPropuesta } from "../../services/cuentaService";
import { enlaceSeguro, urlImagen } from "../../utils/imagenes";
import { EsqueletoLista } from "../../components/comun/Esqueletos";
import { useTitulo } from "../../hooks/useTitulo";

const FILTROS: { valor: EstadoPropuesta; texto: string }[] = [
  { valor: "pendiente", texto: "Pendientes" },
  { valor: "aprobada", texto: "Publicadas" },
  { valor: "rechazada", texto: "Rechazadas" },
];

// eventos que mandaron las personas: "Revisar y publicar" abre el formulario de evento
// con sus datos; "Rechazar" pide un motivo que se le manda por correo a quien la propuso
export default function AdminPropuestas() {
  const navigate = useNavigate();
  const [parametros, setParametros] = useSearchParams();
  const estado = (FILTROS.find((f) => f.valor === parametros.get("estado"))?.valor ?? "pendiente") as EstadoPropuesta;

  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  useTitulo("Propuestas · Admin");
  // para que pestaña ya se cargo la lista
  const [cargadoDe, setCargadoDe] = useState<EstadoPropuesta | null>(null);
  const cargando = cargadoDe !== estado;
  const [error, setError] = useState("");
  const [rechazando, setRechazando] = useState<Propuesta | null>(null);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    obtenerPropuestas(estado)
      .then((p) => {
        if (!vigente) return;
        setPropuestas(p);
        setError("");
      })
      .catch((e) => vigente && setError(e instanceof Error ? e.message : "No se pudieron cargar las propuestas."))
      .finally(() => vigente && setCargadoDe(estado));
    return () => {
      vigente = false;
    };
  }, [estado]);

  const rechazar = async () => {
    if (!rechazando) return;
    setGuardando(true);
    try {
      await rechazarPropuesta(rechazando.id, motivo.trim());
      setPropuestas((lista) => lista.filter((p) => p.id !== rechazando.id));
      setRechazando(null);
      setMotivo("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo rechazar la propuesta.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div>
      <div className="admin-encabezado">
        <div>
          <h1>Propuestas</h1>
          <p className="admin-subtitulo">Eventos que mandó la gente. Revísalos antes de publicarlos.</p>
        </div>
      </div>

      <div className="admin-filtros" role="tablist">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            role="tab"
            aria-selected={estado === f.valor}
            className={estado === f.valor ? "activo" : ""}
            onClick={() => setParametros(f.valor === "pendiente" ? {} : { estado: f.valor })}
          >
            {f.texto}
          </button>
        ))}
      </div>

      {error && <p className="admin-error">{error}</p>}

      {cargando ? (
        <EsqueletoLista />
      ) : propuestas.length === 0 ? (
        <p>{estado === "pendiente" ? "No hay propuestas por revisar." : "No hay propuestas aquí."}</p>
      ) : (
        <div className="admin-tabla-caja">
          <table className="admin-tabla">
            <thead>
              <tr>
                <th>Evento</th>
                <th>Fecha</th>
                <th>Lugar</th>
                <th>Propuso</th>
                <th>{estado === "rechazada" ? "Motivo" : "Acciones"}</th>
              </tr>
            </thead>
            <tbody>
              {propuestas.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nombre}</strong>
                    <br />
                    <small>
                      {p.artista}
                      {p.genero && ` · ${p.genero}`}
                    </small>
                    {p.descripcion && <p className="admin-propuesta-descripcion">{p.descripcion}</p>}
                    {(p.enlaceSpotify || p.enlaceYoutube || p.imagen) && (
                      <div className="admin-acciones">
                        {urlImagen(p.imagen) && (
                          <a href={urlImagen(p.imagen)} target="_blank" rel="noopener noreferrer">Foto</a>
                        )}
                        {enlaceSeguro(p.enlaceSpotify) && (
                          <a href={enlaceSeguro(p.enlaceSpotify)} target="_blank" rel="noopener noreferrer">Spotify</a>
                        )}
                        {enlaceSeguro(p.enlaceYoutube) && (
                          <a href={enlaceSeguro(p.enlaceYoutube)} target="_blank" rel="noopener noreferrer">YouTube</a>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    {p.fecha}
                    {p.hora && ` · ${p.hora}`}
                  </td>
                  <td>
                    {p.lugar}
                    {p.direccion && (
                      <>
                        <br />
                        <small>{p.direccion}</small>
                      </>
                    )}
                  </td>
                  <td>
                    {p.autor?.nombre || "—"}
                    <br />
                    <small>{p.autor?.correo}</small>
                  </td>
                  <td>
                    {estado === "pendiente" ? (
                      <div className="admin-acciones">
                        <button
                          className="admin-boton"
                          onClick={() => navigate("/admin/eventos/nuevo", { state: { propuesta: p } })}
                        >
                          Revisar y publicar
                        </button>
                        <button className="admin-boton-peligro" onClick={() => setRechazando(p)}>
                          Rechazar
                        </button>
                      </div>
                    ) : estado === "rechazada" ? (
                      p.motivo || "—"
                    ) : p.eventoId ? (
                      <a href={`/evento/${p.eventoId}`} target="_blank" rel="noopener noreferrer">
                        Ver evento
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rechazando && (
        <div className="admin-modal-fondo" onClick={() => setRechazando(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Rechazar propuesta</h3>
            <p>
              Le avisaremos por correo a quien mandó "{rechazando.nombre}". Si quieres, explica por qué
              para que pueda corregirla.
            </p>
            <textarea
              className="admin-motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej. Faltan la hora y el lugar exacto"
              maxLength={500}
              rows={3}
            />
            <div className="admin-modal-botones">
              <button className="admin-boton-sec" onClick={() => setRechazando(null)}>
                Cancelar
              </button>
              <button className="admin-boton-peligro" onClick={rechazar} disabled={guardando}>
                {guardando ? "Rechazando..." : "Rechazar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
