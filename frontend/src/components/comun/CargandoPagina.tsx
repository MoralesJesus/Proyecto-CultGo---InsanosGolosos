// mientras Firebase confirma si hay sesion (un instante al abrir la pagina)
export default function CargandoPagina() {
  return (
    <div className="cargando-pagina" role="status" aria-label="Cargando">
      <span className="spinner" />
    </div>
  );
}
