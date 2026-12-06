import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Evento, Seguido, TipoSeguido } from "../types";
import { CuentaContext } from "./cuentaContexto";
import { useAuth } from "./useAuth";
import { useRequiereCuenta } from "./useRequiereCuenta";
import { guardarFotoPerfil, obtenerCuenta, ponerFavorito, ponerRecordatorio, ponerSeguido, subirImagenUsuario } from "../services/cuentaService";
import { prepararImagen } from "../utils/imagenes";
import { normalizar } from "../utils/texto";

// carga y guarda los favoritos, recordatorios y seguidos de la persona con sesion.
// Los cambios se ven al instante y se deshacen si el servidor falla.
export function CuentaProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pedirCuenta = useRequiereCuenta();
  const verificado = !!user?.emailVerified;
  const uid = user?.uid;

  // uid cuyos datos ya se cargaron; sin sesion (o con otra cuenta) las listas se ven vacias
  const [cargadoDe, setCargadoDe] = useState<string | null>(null);
  const [favoritosGuardados, setFavoritos] = useState<number[]>([]);
  const [recordatoriosGuardados, setRecordatorios] = useState<number[]>([]);
  const [seguidosGuardados, setSeguidos] = useState<Seguido[]>([]);
  const [fotoGuardada, setFoto] = useState<string | null>(null);
  const [miembroDesdeGuardado, setMiembroDesde] = useState<string | null>(null);
  const [esAdminGuardado, setEsAdmin] = useState(false);
  // uid cuya carga fallo
  const [falloDe, setFalloDe] = useState<string | null>(null);
  const lista = verificado && !!uid && cargadoDe === uid;
  const fallo = verificado && !!uid && falloDe === uid && !lista;
  const esAdmin = lista && esAdminGuardado;
  const favoritos = lista ? favoritosGuardados : [];
  const recordatorios = lista ? recordatoriosGuardados : [];
  const seguidos = lista ? seguidosGuardados : [];
  const foto = lista ? fotoGuardada : null;
  const miembroDesde = lista ? miembroDesdeGuardado : null;
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (!verificado || !uid) return;
    let vigente = true;
    obtenerCuenta()
      .then((datos) => {
        if (!vigente) return;
        setFavoritos(datos.favoritos);
        setRecordatorios(datos.recordatorios);
        setSeguidos(datos.seguidos);
        setFoto(datos.foto ?? null);
        setMiembroDesde(datos.miembroDesde ?? null);
        setEsAdmin(datos.esAdmin === true);
        setCargadoDe(uid);
      })
      .catch((e) => {
        console.error("No se pudo cargar la cuenta:", e);
        if (vigente) setFalloDe(uid);
      });
    return () => {
      vigente = false;
    };
  }, [verificado, uid]);

  // el aviso de abajo ("Guardado en favoritos") se quita solo
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3200);
    return () => clearTimeout(t);
  }, [aviso]);

  // cambia la lista en pantalla, llama al servidor y, si falla, la regresa como estaba
  const cambiar = useCallback(
    async <T,>(
      poner: (fn: (actual: T[]) => T[]) => void,
      quitarOAgregar: (actual: T[]) => T[],
      deshacer: (actual: T[]) => T[],
      llamada: () => Promise<void>,
      textoOk: string
    ) => {
      poner(quitarOAgregar);
      try {
        await llamada();
        setAviso({ texto: textoOk });
      } catch (e) {
        poner(deshacer);
        setAviso({ texto: e instanceof Error ? e.message : "No se pudo guardar. Intenta de nuevo.", error: true });
      }
    },
    []
  );

  const cambiarFoto = async (archivo: File | null) => {
    if (archivo) {
      const datos = await prepararImagen(archivo);
      const { url } = await subirImagenUsuario(datos);
      await guardarFotoPerfil(url);
      setFoto(url);
      setAviso({ texto: "Foto de perfil actualizada" });
    } else {
      await guardarFotoPerfil(null);
      setFoto(null);
      setAviso({ texto: "Foto de perfil quitada" });
    }
  };

  const esFavorito = (id: number) => favoritos.includes(id);
  const tieneRecordatorio = (id: number) => recordatorios.includes(id);
  const sigue = (tipo: TipoSeguido, nombre: string) =>
    seguidos.some((s) => s.tipo === tipo && normalizar(s.nombre) === normalizar(nombre));

  const alternarFavorito = (evento: Evento) => {
    if (!pedirCuenta("guardar eventos en favoritos")) return;
    const activo = !esFavorito(evento.id);
    const agregar = (l: number[]) => [evento.id, ...l.filter((x) => x !== evento.id)];
    const quitar = (l: number[]) => l.filter((x) => x !== evento.id);
    cambiar(setFavoritos, activo ? agregar : quitar, activo ? quitar : agregar,
      () => ponerFavorito(evento.id, activo),
      activo ? "Guardado en tus favoritos" : "Quitado de tus favoritos");
  };

  const alternarRecordatorio = (evento: Evento) => {
    if (!pedirCuenta("recibir un recordatorio por correo")) return;
    const activo = !tieneRecordatorio(evento.id);
    const agregar = (l: number[]) => [evento.id, ...l.filter((x) => x !== evento.id)];
    const quitar = (l: number[]) => l.filter((x) => x !== evento.id);
    cambiar(setRecordatorios, activo ? agregar : quitar, activo ? quitar : agregar,
      () => ponerRecordatorio(evento.id, activo),
      activo ? "Te mandaremos un correo un día antes" : "Recordatorio quitado");
  };

  const alternarSeguido = (tipo: TipoSeguido, nombre: string) => {
    if (!pedirCuenta(tipo === "artista" ? "seguir a este artista" : "seguir este lugar")) return;
    const activo = !sigue(tipo, nombre);
    const mismo = (s: Seguido) => s.tipo === tipo && normalizar(s.nombre) === normalizar(nombre);
    const agregar = (l: Seguido[]) => [{ tipo, nombre }, ...l.filter((s) => !mismo(s))];
    const quitar = (l: Seguido[]) => l.filter((s) => !mismo(s));
    cambiar(setSeguidos, activo ? agregar : quitar, activo ? quitar : agregar,
      () => ponerSeguido({ tipo, nombre }, activo),
      activo ? `Te avisaremos cuando ${nombre} tenga eventos nuevos` : `Dejaste de seguir a ${nombre}`);
  };

  return (
    <CuentaContext.Provider
      value={{
        lista,
        fallo,
        esAdmin,
        favoritos,
        recordatorios,
        seguidos,
        foto,
        miembroDesde,
        cambiarFoto,
        esFavorito,
        tieneRecordatorio,
        sigue,
        alternarFavorito,
        alternarRecordatorio,
        alternarSeguido,
      }}
    >
      {children}
      {aviso && (
        <div className={`aviso-flotante${aviso.error ? " error" : ""}`} role="status">
          {aviso.texto}
        </div>
      )}
    </CuentaContext.Provider>
  );
}
