import type { Evento } from "../types";
import { pedir } from "./api";

// los eventos se guardan en PostgreSQL a traves del backend (backend/server.js);
// para crear, editar o eliminar se manda el token y el backend revisa que sea admin
export const obtenerEventos = (): Promise<Evento[]> => pedir<Evento[]>("/api/eventos");

export const crearEvento = (datos: Omit<Evento, "id">): Promise<Evento> =>
  pedir<Evento>("/api/eventos", { method: "POST", body: JSON.stringify(datos) });

export const actualizarEvento = ({ id, ...datos }: Evento): Promise<Evento> =>
  pedir<Evento>(`/api/eventos/${id}`, { method: "PUT", body: JSON.stringify(datos) });

export const eliminarEvento = (id: number): Promise<void> =>
  pedir<void>(`/api/eventos/${id}`, { method: "DELETE" });

// sube una foto (ya achicada con prepararImagen) y regresa su direccion: "/uploads/abc.jpg"
export const subirImagen = (datos: string): Promise<{ url: string }> =>
  pedir<{ url: string }>("/api/imagenes", { method: "POST", body: JSON.stringify({ datos }) });
