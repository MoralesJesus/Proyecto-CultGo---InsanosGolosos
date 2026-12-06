import { createContext } from "react";
import type { Evento, Seguido, TipoSeguido } from "../types";

// lo que la persona con cuenta tiene guardado: favoritos, recordatorios y seguidos.
// Las funciones "alternar" piden cuenta (aviso de iniciar sesion) si no hay sesion.
export interface CuentaContextType {
  // true cuando hay sesion verificada y ya se cargaron sus datos
  lista: boolean;
  // true si no se pudieron cargar los datos (backend apagado o sin internet)
  fallo: boolean;
  // lo decide el backend (ADMIN_CORREOS); la lista de correos ya no esta en el frontend
  esAdmin: boolean;
  favoritos: number[];
  recordatorios: number[];
  seguidos: Seguido[];
  // foto de perfil subida a CultGo! (null = no tiene; se usa la de Google o la inicial)
  foto: string | null;
  miembroDesde: string | null;
  // sube una foto nueva (archivo) o la quita (null); lanza un error con mensaje claro si falla
  cambiarFoto: (archivo: File | null) => Promise<void>;
  esFavorito: (eventoId: number) => boolean;
  tieneRecordatorio: (eventoId: number) => boolean;
  sigue: (tipo: TipoSeguido, nombre: string) => boolean;
  alternarFavorito: (evento: Evento) => void;
  alternarRecordatorio: (evento: Evento) => void;
  alternarSeguido: (tipo: TipoSeguido, nombre: string) => void;
}

export const CuentaContext = createContext<CuentaContextType>({
  lista: false,
  fallo: false,
  esAdmin: false,
  favoritos: [],
  recordatorios: [],
  seguidos: [],
  foto: null,
  miembroDesde: null,
  cambiarFoto: async () => {},
  esFavorito: () => false,
  tieneRecordatorio: () => false,
  sigue: () => false,
  alternarFavorito: () => {},
  alternarRecordatorio: () => {},
  alternarSeguido: () => {},
});
