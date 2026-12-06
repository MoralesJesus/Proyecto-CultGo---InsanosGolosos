// siluetas grises mientras llegan los datos: la pagina se siente mas rapida
// que con un "Cargando..." y no salta cuando aparece el contenido

export function EsqueletoInicio() {
  return (
    <div className="esqueleto-inicio" aria-busy="true" aria-label="Cargando eventos">
      <div className="esqueleto esqueleto-titulo" />
      <div className="esqueleto-carteles">
        {[0, 1, 2].map((i) => (
          <div key={i} className="esqueleto esqueleto-cartel" />
        ))}
      </div>
      <div className="esqueleto esqueleto-titulo" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="esqueleto esqueleto-fila" />
      ))}
    </div>
  );
}

export function EsqueletoDetalle() {
  return (
    <div className="pagina-detalle" aria-busy="true" aria-label="Cargando evento">
      <div className="esqueleto esqueleto-linea" style={{ width: 140 }} />
      <div className="esqueleto esqueleto-portada" />
      <div className="esqueleto esqueleto-linea" />
      <div className="esqueleto esqueleto-linea" style={{ width: "70%" }} />
      <div className="esqueleto esqueleto-linea" style={{ width: "50%" }} />
    </div>
  );
}

export function EsqueletoLista({ filas = 3 }: { filas?: number }) {
  return (
    <div aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="esqueleto esqueleto-fila" />
      ))}
    </div>
  );
}
