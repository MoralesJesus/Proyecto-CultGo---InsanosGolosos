// "2026-10-20" -> "20/10/2026"
export const isoADma = (iso: string) => {
  const [anio, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${anio}`;
};

// "20/10/2026" -> "2026-10-20"
export const dmaAIso = (dma: string) => {
  const [dia, mes, anio] = dma.split("/");
  if (!dia || !mes || !anio) return "";
  return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
};

// "20:00" -> "8:00 PM"
export const a12Horas = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "";
  const sufijo = h >= 12 ? "PM" : "AM";
  const hora = h % 12 === 0 ? 12 : h % 12;
  return `${hora}:${String(m).padStart(2, "0")} ${sufijo}`;
};

// "8:00 PM" -> "20:00"
export const a24Horas = (texto: string) => {
  const coincide = texto.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!coincide) return "";
  let h = Number(coincide[1]);
  const sufijo = coincide[3]?.toUpperCase();
  if (sufijo === "PM" && h < 12) h += 12;
  if (sufijo === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${coincide[2]}`;
};

// un evento esta expirado si su fecha ("20/10/2026") es anterior al dia de hoy
export const esExpirado = (dma: string) => {
  const [dia, mes, anio] = dma.split("/").map(Number);
  if (!dia || !mes || !anio) return false;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return new Date(anio, mes - 1, dia).getTime() < hoy.getTime();
};

// "20/10/2026" -> numero para ordenar por fecha
export const valorFecha = (dma: string) => {
  const [dia, mes, anio] = dma.split("/").map(Number);
  return new Date(anio, mes - 1, dia).getTime() || 0;
};

// "20/10/2026" -> { dia: "20", mes: "oct", semana: "mar" } para el talón del boleto
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

export const partesFecha = (dma: string) => {
  const [dia, mes, anio] = dma.split("/").map(Number);
  if (!dia || !mes || !anio) return { dia: "--", mes: "", semana: "" };
  const fecha = new Date(anio, mes - 1, dia);
  return {
    dia: String(dia).padStart(2, "0"),
    mes: MESES[mes - 1],
    semana: DIAS[fecha.getDay()],
  };
};

const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// "16/10/2026" -> "Viernes 16 de octubre" (con el año solo si no es este año)
export const fechaLarga = (dma: string, { conAnio = false }: { conAnio?: boolean } = {}) => {
  const [dia, mes, anio] = dma.split("/").map(Number);
  if (!dia || !mes || !anio) return dma;
  const fecha = new Date(anio, mes - 1, dia);
  const semana = DIAS_SEMANA[fecha.getDay()];
  const otroAnio = anio !== new Date().getFullYear();
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)} ${dia} de ${MESES_LARGOS[mes - 1]}${conAnio || otroAnio ? ` de ${anio}` : ""}`;
};
