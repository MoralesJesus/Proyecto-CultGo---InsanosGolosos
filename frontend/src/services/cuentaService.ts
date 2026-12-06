import type { DatosCuenta, DatosPropuesta, Evento, MiResena, Propuesta, Resena, Seguido } from "../types";
import { pedir } from "./api";

// funciones con cuenta (backend/cuenta.js); todas mandan el token de Firebase

export const obtenerCuenta = () => pedir<DatosCuenta>("/api/cuenta");

// foto de perfil ya subida con subirImagenUsuario; null la quita
export const guardarFotoPerfil = (foto: string | null) =>
  pedir<{ foto: string | null }>("/api/cuenta/foto", { method: "PUT", body: JSON.stringify({ foto }) });

export const ponerFavorito = (eventoId: number, activo: boolean) =>
  pedir<void>(`/api/cuenta/favoritos/${eventoId}`, { method: activo ? "PUT" : "DELETE" });

export const ponerRecordatorio = (eventoId: number, activo: boolean) =>
  pedir<void>(`/api/cuenta/recordatorios/${eventoId}`, { method: activo ? "PUT" : "DELETE" });

export const ponerSeguido = (seguido: Seguido, activo: boolean) =>
  pedir<void>("/api/cuenta/seguidos", { method: activo ? "POST" : "DELETE", body: JSON.stringify(seguido) });

// ---------- propuestas ----------

export const proponerEvento = (datos: DatosPropuesta) =>
  pedir<Propuesta>("/api/propuestas", { method: "POST", body: JSON.stringify(datos) });

export const misPropuestas = () => pedir<Propuesta[]>("/api/cuenta/propuestas");

// admins
export const obtenerPropuestas = (estado: Propuesta["estado"] = "pendiente") =>
  pedir<Propuesta[]>(`/api/propuestas?estado=${estado}`);

// publica la propuesta como evento (el backend crea el evento y la aprueba en una sola transaccion)
export const publicarPropuesta = (id: number, evento: Omit<Evento, "id">) =>
  pedir<{ propuesta: Propuesta; eventoId: number }>(`/api/propuestas/${id}/publicar`, {
    method: "POST",
    body: JSON.stringify(evento),
  });

export const rechazarPropuesta = (id: number, motivo: string) =>
  pedir<Propuesta>(`/api/propuestas/${id}`, { method: "PATCH", body: JSON.stringify({ estado: "rechazada", motivo }) });

// ---------- reseñas ----------

export const obtenerResenas = (eventoId: number) => pedir<Resena[]>(`/api/eventos/${eventoId}/resenas`);

export const guardarResena = (eventoId: number, datos: { calificacion: number; texto: string; foto?: string }) =>
  pedir<Resena>(`/api/eventos/${eventoId}/resenas`, { method: "POST", body: JSON.stringify(datos) });

export const misResenas = () => pedir<MiResena[]>("/api/cuenta/resenas");

export const borrarResena = (id: number) => pedir<void>(`/api/resenas/${id}`, { method: "DELETE" });

// fotos de reseñas y propuestas (ya achicadas con prepararImagen)
export const subirImagenUsuario = (datos: string) =>
  pedir<{ url: string }>("/api/imagenes/usuario", { method: "POST", body: JSON.stringify({ datos }) });

// ---------- historial del asistente ----------

export const obtenerHistorial = <T>() => pedir<{ mensajes: T[] }>("/api/cuenta/historial");

export const guardarHistorial = (mensajes: unknown[]) =>
  pedir<void>("/api/cuenta/historial", { method: "PUT", body: JSON.stringify({ mensajes }) });

export const borrarHistorial = () => pedir<void>("/api/cuenta/historial", { method: "DELETE" });
