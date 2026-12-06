import { auth } from "./firebase";

// la URL del backend se puede cambiar con VITE_API_URL en frontend/.env
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// si hay sesion se manda el token de Firebase; el backend decide que puede hacer cada quien
export const encabezados = async (): Promise<HeadersInit> => {
  const token = await auth.currentUser?.getIdToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// fetch al backend: regresa el JSON o lanza un Error con el mensaje del servidor
export const pedir = async <T>(ruta: string, opciones: RequestInit = {}): Promise<T> => {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: await encabezados(),
  });
  if (!respuesta.ok) {
    const cuerpo = await respuesta.json().catch(() => null);
    throw new Error(cuerpo?.error ?? `Error ${respuesta.status} en el servidor`);
  }
  return (respuesta.status === 204 ? undefined : await respuesta.json()) as T;
};
