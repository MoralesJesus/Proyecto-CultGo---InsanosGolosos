import { createContext } from "react";
import type { Evento } from "../types";

export interface EventosContextType {
  eventos: Evento[];
  cargando: boolean;
  // mensaje si no se pudieron cargar los eventos (por ejemplo, backend apagado)
  error: string;
  agregar: (datos: Omit<Evento, "id">) => Promise<Evento>;
  editar: (evento: Evento) => Promise<void>;
  borrar: (id: number) => Promise<void>;
  // vuelve a pedir la lista (por ejemplo, despues de publicar una propuesta)
  recargar: () => Promise<void>;
}

export const EventosContext = createContext<EventosContextType>({
  eventos: [],
  cargando: true,
  error: "",
  agregar: async () => {
    throw new Error("Sin EventosProvider");
  },
  editar: async () => {},
  borrar: async () => {},
  recargar: async () => {},
});
