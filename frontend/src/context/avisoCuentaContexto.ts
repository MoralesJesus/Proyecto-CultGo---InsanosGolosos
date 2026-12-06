import { createContext } from "react";

// pedirCuenta("guardar este evento en favoritos"):
//   - si hay sesion con el correo verificado regresa true y la funcion sigue;
//   - si no, muestra el aviso "Inicia sesion o registrate" y regresa false.
export type PedirCuenta = (motivo: string) => boolean;

export const AvisoCuentaContext = createContext<PedirCuenta>(() => true);
