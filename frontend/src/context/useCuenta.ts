import { useContext } from "react";
import { CuentaContext } from "./cuentaContexto";

export const useCuenta = () => useContext(CuentaContext);
