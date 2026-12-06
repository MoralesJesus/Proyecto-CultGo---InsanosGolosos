// enlace a /login que, al terminar, regresa a la pagina "volver"
// enlaceLogin("/evento/3")        -> "/login?volver=%2Fevento%2F3"
// enlaceLogin("/evento/3", true)  -> "/login?modo=registro&volver=%2Fevento%2F3"
export const enlaceLogin = (volver?: string, registro = false) => {
  const parametros = new URLSearchParams();
  if (registro) parametros.set("modo", "registro");
  if (volver && volver !== "/") parametros.set("volver", volver);
  const texto = parametros.toString();
  return texto ? `/login?${texto}` : "/login";
};

// solo se regresa a rutas de esta misma pagina ("/evento/3"), nunca a otro sitio.
// Ojo: el navegador ignora tabuladores y saltos de linea en los enlaces, asi que
// "/\t/sitio-malo.com" terminaria en "//sitio-malo.com"; por eso se rechazan espacios y "\"
export const destinoSeguro = (volver: string | null) =>
  volver && /^\/(?![/\\])[^\s\\]*$/.test(volver) ? volver : "/";
