// "la marimba", "el jazz", "la banda de viento", "el son istmeño"...
// regla sencilla del español: si la primera palabra termina en "a" es femenina
const FEMENINOS_SIN_A = ['canción', 'cancion'];
const MASCULINOS_CON_A = ['ska'];

export const articulo = (genero: string): 'el' | 'la' => {
  const primera = genero.trim().toLowerCase().split(/\s+/)[0] ?? '';
  if (FEMENINOS_SIN_A.includes(primera)) return 'la';
  if (MASCULINOS_CON_A.includes(primera)) return 'el';
  return primera.endsWith('a') ? 'la' : 'el';
};

// "la trova", "el rock"
export const conArticulo = (genero: string) => `${articulo(genero)} ${genero.trim().toLowerCase()}`;

// dibujo para cuando el evento no tiene foto (carta de la loteria, tarjetas del inicio)
const DIBUJOS: [RegExp, string][] = [
  [/rock|metal|punk/, '🎸'],
  [/jazz|blues/, '🎷'],
  [/banda|viento|filarm/, '🎺'],
  [/marimba/, '🎼'],
  [/son|chilena|danz/, '💃'],
  [/electr|techno|house/, '🎧'],
  [/trova|canci|cantautor/, '🎤'],
];
export const dibujoDe = (genero: string) => DIBUJOS.find(([re]) => re.test(genero.toLowerCase()))?.[1] ?? '🎵';

// color de respaldo por genero: el mismo genero siempre sale del mismo color
const COLORES = ['#8f1d38', '#1f5a3a', '#2c3280', '#8a4f0f', '#5b2a86', '#155e75'];
export const colorDe = (texto: string) =>
  COLORES[[...texto].reduce((suma, letra) => suma + letra.charCodeAt(0), 0) % COLORES.length];
