// filtros rapidos de fecha del inicio: "Hoy", "Este fin de semana", "Próximos 7 días", "Este mes"
export type FiltroRapido = "" | "hoy" | "finde" | "semana" | "mes";

export const FILTROS_RAPIDOS: { valor: Exclude<FiltroRapido, "">; texto: string }[] = [
  { valor: "hoy", texto: "Hoy" },
  { valor: "finde", texto: "Este fin de semana" },
  { valor: "semana", texto: "Próximos 7 días" },
  { valor: "mes", texto: "Este mes" },
];

const sinHora = (f: Date) => new Date(f.getFullYear(), f.getMonth(), f.getDate());
const sumarDias = (f: Date, n: number) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);

// [desde, hasta] (incluidos) para cada filtro
export const rangoRapido = (filtro: Exclude<FiltroRapido, "">, ahora = new Date()): [Date, Date] => {
  const hoy = sinHora(ahora);
  switch (filtro) {
    case "hoy":
      return [hoy, hoy];
    case "finde": {
      // viernes a domingo; si ya es fin de semana, desde hoy
      const dia = hoy.getDay(); // 0 domingo ... 6 sabado
      if (dia === 0) return [hoy, hoy];
      const viernes = dia >= 5 ? hoy : sumarDias(hoy, 5 - dia);
      return [viernes, sumarDias(hoy, 7 - dia)];
    }
    case "semana":
      return [hoy, sumarDias(hoy, 6)];
    case "mes":
      return [hoy, new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)];
  }
};

// "20/10/2026" dentro del rango?
export const enRango = (dma: string, [desde, hasta]: [Date, Date]) => {
  const [d, m, a] = dma.split("/").map(Number);
  if (!d || !m || !a) return false;
  const fecha = new Date(a, m - 1, d);
  return fecha >= desde && fecha <= hasta;
};
