export interface Evento {
  id: number;
  nombre: string;
  artista: string;
  genero: string;
  fecha: string;
  hora: string;
  lugar: string;
  direccion: string;
  latitud: number;
  longitud: number;
  descripcion: string;
  // links a la musica del artista ( no todos los artistas los tienen)
  enlaceSpotify?: string;
  enlaceYoutube?: string;
    // foto del evento (opcional)
  imagen?: string;
  // estado del evento (lo guarda el backend; si no viene se toma como "activo")
  estado?: EstadoEvento;
}

export type EstadoEvento = 'activo' | 'reprogramado' | 'cancelado' | 'finalizado';
// ---------- funciones con cuenta ----------

export type TipoSeguido = 'artista' | 'lugar';

export interface Seguido {
  tipo: TipoSeguido;
  nombre: string;
}

export interface DatosCuenta {
  favoritos: number[];
  recordatorios: number[];
  seguidos: Seguido[];
  esAdmin: boolean;
  // foto de perfil subida por la persona ("/uploads/..."); null = sin foto
  foto: string | null;
  // cuando se creo la cuenta (fecha ISO)
  miembroDesde: string | null;
}

export interface Resena {
  id: number;
  eventoId: number;
  autor: string;
  calificacion: number;
  texto: string;
  foto?: string;
  // foto de perfil de quien la escribio
  autorFoto?: string;
  creadoEn: string;
  // true si la escribio la persona que tiene la sesion abierta
  propia: boolean;
}

export type EstadoPropuesta = 'pendiente' | 'aprobada' | 'rechazada';

// evento que alguien propone; un admin lo revisa antes de publicarlo
export interface Propuesta {
  id: number;
  nombre: string;
  artista: string;
  genero: string;
  fecha: string;
  hora: string;
  lugar: string;
  direccion: string;
  descripcion: string;
  enlaceSpotify?: string;
  enlaceYoutube?: string;
  imagen?: string;
  estado: EstadoPropuesta;
  motivo?: string;
  eventoId?: number;
  creadoEn: string;
  // solo lo ven los admins
  autor?: { nombre: string; correo: string };
}

export type DatosPropuesta = Omit<Propuesta, 'id' | 'estado' | 'motivo' | 'eventoId' | 'creadoEn' | 'autor'>;

// una reseña propia con los datos del evento (pestaña "Reseñas" de Mi cuenta)
export interface MiResena extends Resena {
  evento: { nombre: string; fecha: string; lugar: string };
}
