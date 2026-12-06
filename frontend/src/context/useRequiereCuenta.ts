import { useContext } from "react";
import { AvisoCuentaContext } from "./avisoCuentaContexto";

// Para las funciones que necesitan cuenta. Ejemplo:
//   const pedirCuenta = useRequiereCuenta();
//   const guardar = () => {
//     if (!pedirCuenta("guardar eventos en favoritos")) return;
//     ...lo que hace la funcion...
//   };
export const useRequiereCuenta = () => useContext(AvisoCuentaContext);
