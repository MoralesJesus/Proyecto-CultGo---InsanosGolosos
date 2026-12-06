// "Los Alebrijes Eléctricos " -> "los alebrijes electricos" (igual que el backend, para comparar nombres)
export const normalizar = (texto: string) =>
  texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
