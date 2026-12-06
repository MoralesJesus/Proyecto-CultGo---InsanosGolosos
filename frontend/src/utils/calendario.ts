import type { Evento } from "../types";
import { a24Horas } from "./formato";

// duracion supuesta de un evento (no se guarda la hora de fin)
const DURACION_HORAS = 2;

// Date -> "20261020T020000Z" (UTC, el formato de los calendarios)
const aUtc = (fecha: Date) => fecha.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
// "20/10/2026" -> "20261020" (para eventos sin hora: todo el dia)
const aDia = (dma: string) => dma.split("/").reverse().map((p) => p.padStart(2, "0")).join("");
const diaSiguiente = (dma: string) => {
  const [d, m, a] = dma.split("/").map(Number);
  const f = new Date(a, m - 1, d + 1);
  return `${f.getFullYear()}${String(f.getMonth() + 1).padStart(2, "0")}${String(f.getDate()).padStart(2, "0")}`;
};

// Oaxaca esta en UTC-6 todo el año (Mexico quito el horario de verano en 2022);
// se calcula asi y no con la zona del navegador, para que alguien fuera de Mexico vea la hora correcta
const DIFERENCIA_UTC_HORAS = 6;

const rango = (evento: Evento) => {
  const hhmm = evento.hora ? a24Horas(evento.hora) : "";
  const [d, m, a] = evento.fecha.split("/").map(Number);
  if (!hhmm || !d) return { todoElDia: true, inicio: aDia(evento.fecha), fin: diaSiguiente(evento.fecha) };
  const [h, min] = hhmm.split(":").map(Number);
  const inicio = new Date(Date.UTC(a, m - 1, d, h + DIFERENCIA_UTC_HORAS, min));
  const fin = new Date(inicio.getTime() + DURACION_HORAS * 60 * 60 * 1000);
  return { todoElDia: false, inicio: aUtc(inicio), fin: aUtc(fin) };
};

const lugarCompleto = (evento: Evento) => [evento.lugar, evento.direccion].filter(Boolean).join(", ");
const enlaceEvento = (evento: Evento) => `${window.location.origin}/evento/${evento.id}`;

// enlace que abre Google Calendar con el evento ya lleno
export const enlaceGoogleCalendar = (evento: Evento) => {
  const { inicio, fin } = rango(evento);
  const parametros = new URLSearchParams({
    action: "TEMPLATE",
    text: `${evento.nombre} · ${evento.artista}`,
    dates: `${inicio}/${fin}`,
    details: `${evento.descripcion ? `${evento.descripcion}\n\n` : ""}Más información: ${enlaceEvento(evento)}`,
    location: lugarCompleto(evento),
    ctz: "America/Mexico_City",
  });
  return `https://calendar.google.com/calendar/render?${parametros}`;
};

// en .ics hay que "escapar" comas, punto y coma y saltos de linea
const escapar = (texto: string) => texto.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

// descarga un archivo .ics (calendario del celular, Apple, Outlook...)
export const descargarIcs = (evento: Evento) => {
  const { todoElDia, inicio, fin } = rango(evento);
  const lineas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CultGo!//Eventos de Oaxaca//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:evento-${evento.id}@cultgo`,
    `DTSTAMP:${aUtc(new Date())}`,
    todoElDia ? `DTSTART;VALUE=DATE:${inicio}` : `DTSTART:${inicio}`,
    todoElDia ? `DTEND;VALUE=DATE:${fin}` : `DTEND:${fin}`,
    `SUMMARY:${escapar(`${evento.nombre} · ${evento.artista}`)}`,
    `LOCATION:${escapar(lugarCompleto(evento))}`,
    `DESCRIPTION:${escapar(`${evento.descripcion ?? ""}\n\n${enlaceEvento(evento)}`.trim())}`,
    `URL:${enlaceEvento(evento)}`,
    // aviso una hora antes
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapar(evento.nombre)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const archivo = new Blob([lineas.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `${evento.nombre.normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "evento"}.ics`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
