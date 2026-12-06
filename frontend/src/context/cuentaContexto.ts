import { createContext } from "react";
import type { Evento, Seguido, TipoSeguido } from "../types";

// lo que la persona con cuenta tiene guardado: favoritos, recordatorios y seguidos.
// Las funciones "alternar" piden cuenta (aviso de iniciar sesion) si no hay sesion.
export interface CuentaContextType {
  // true cuando hay sesion verificada y ya se cargaron sus datos
  lista: boolean;
  favoritos: number[];
  recordatorios: number[];
  seguidos: Seguido[];
  esFavorito: (eventoId: number) => boolean;
  tieneRecordatorio: (eventoId: number) => boolean;
  sigue: (tipo: TipoSeguido, nombre: string) => boolean;
  alternarFavorito: (evento: Evento) => void;
  alternarRecordatorio: (evento: Evento) => void;
  alternarSeguido: (tipo: TipoSeguido, nombre: string) => void;
}

export const CuentaContext = createContext<CuentaContextType>({
  lista: false,
  favoritos: [],
  recordatorios: [],
  seguidos: [],
  esFavorito: () => false,
  tieneRecordatorio: () => false,
  sigue: () => false,
  alternarFavorito: () => {},
  alternarRecordatorio: () => {},
  alternarSeguido: () => {},
});
