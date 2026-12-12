# CultGo!

**La música en vivo de Oaxaca, en un solo lugar.**

CultGo! es una página web para encontrar conciertos, sones, marimbas, jazz y más eventos musicales en Oaxaca de Juárez. Muestra qué hay, cuándo, dónde y cómo llegar.

**Página:** [cultgo.teaminsanos.com.mx](https://cultgo.teaminsanos.com.mx)

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-333333?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?logo=postgresql&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth-dd2c00?logo=firebase&logoColor=white)
[![Publicar en el VPS](https://github.com/MoralesJesus/Proyecto-CultGo---InsanosGolosos/actions/workflows/deploy.yml/badge.svg)](https://github.com/MoralesJesus/Proyecto-CultGo---InsanosGolosos/actions/workflows/deploy.yml)

![Inicio de CultGo! con el próximo evento y la cuenta regresiva](docs/img/inicio.jpg)

## Contenido

- [Por qué CultGo!](#por-qué-cultgo)
- [Qué se puede hacer](#qué-se-puede-hacer)
- [Tecnologías](#tecnologías)
- [Cómo funciona](#cómo-funciona)
- [Correr el proyecto en tu computadora](#correr-el-proyecto-en-tu-computadora)
- [Variables de entorno](#variables-de-entorno)
- [Base de datos](#base-de-datos)
- [API](#api)
- [Pruebas](#pruebas)
- [Publicar cambios](#publicar-cambios)
- [Equipo](#equipo)

## Por qué CultGo!

Los eventos musicales de Oaxaca se anuncian en muchas redes sociales y páginas distintas, y es difícil enterarse de todo. CultGo! los junta en un solo lugar y ayuda a dar a conocer a los artistas y foros de la ciudad.

La [propuesta inicial](docs/propuesta-inicial.md) del proyecto tiene los objetivos y alcances con los que empezamos.

## Qué se puede hacer

### Sin cuenta

- **Buscar y filtrar** por nombre, artista, lugar, género o fecha, con accesos rápidos como *Hoy* o *Este fin de semana*.
- **Ver el mapa** con los próximos eventos y ordenarlos por cercanía.
- **Consultar cada evento**: fecha, hora, lugar, descripción, enlaces de Spotify y YouTube, reseñas y ruta en Google Maps.
- **Agregarlo al calendario** o compartirlo.
- **Jugar a la lotería**: si no sabes a dónde ir, escoge una carta y te sugiere un evento.

### Con cuenta (Google o correo verificado)

- **Asistente**: escribe como hablas (*"quiero rock este fin de semana"*, *"¿qué me queda cerca?"*) y responde con eventos reales. La conversación se guarda en tu cuenta.
- **Favoritos** y **recordatorios por correo** cuando falta un día o menos.
- **Seguir artistas y lugares** para recibir un correo cuando se publica un evento suyo.
- **Reseñas con foto** de los eventos.
- **Proponer eventos**, que el equipo revisa antes de publicarlos.

### Administración (`/admin`)

- Crear, editar, eliminar y cambiar el estado de los eventos (activo, reprogramado, cancelado o finalizado).
- Publicar o rechazar las propuestas. A quien la mandó le llega un correo con la respuesta.

| Buscar y filtrar | Mapa |
|---|---|
| ![Buscador con filtros por fecha y género](docs/img/buscar.jpg) | ![Mapa de Oaxaca con los próximos eventos](docs/img/mapa.jpg) |
| **Detalle de un evento** | **Lotería** |
| ![Página de un evento con fecha, lugar y acciones](docs/img/evento.jpg) | ![Tres cartas de lotería para descubrir un evento](docs/img/loteria.jpg) |

<p align="center">
  <img src="docs/img/movil.jpg" alt="CultGo! en pantalla de celular" width="280">
</p>

## Tecnologías

| Parte | Con qué está hecha |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| Mapa | Leaflet con OpenStreetMap |
| Backend | Node.js, Express 5 |
| Base de datos | PostgreSQL |
| Inicio de sesión | Firebase Authentication (Google y correo) |
| Asistente | Cualquier IA con API compatible con OpenAI (Groq, Gemini, Ollama...) |
| Correos | Nodemailer por SMTP |
| Servidor | VPS con Ubuntu, Nginx y systemd; publicación con GitHub Actions |

## Cómo funciona

```mermaid
flowchart LR
    U[Navegador] -->|página| N[Nginx]
    U -->|inicio de sesión| F[Firebase Auth]
    U -->|mapa| O[OpenStreetMap]
    N -->|/api y /uploads| B[Backend<br>Express]
    B --> P[(PostgreSQL)]
    B -->|verifica la sesión| F
    B -->|mensaje del asistente| I[Servicio de IA]
    B -->|avisos| C[Correo SMTP]
```

- **El asistente no inventa eventos.** La IA solo ayuda a entender el mensaje; los eventos, las fechas y las distancias salen de PostgreSQL y del backend. Si la IA no responde, un lector de palabras clave la reemplaza.
- **Los permisos se revisan en el backend.** Cada petición protegida lleva el token de Firebase, y los administradores se definen en el servidor.
- **La hora es siempre la de Oaxaca**, aunque el servidor esté en otra zona horaria.

### Carpetas

```text
├── backend/
│   ├── server.js          arranque y API de eventos
│   ├── cuenta.js          favoritos, recordatorios, seguidos, propuestas y reseñas
│   ├── asistente.js       asistente con IA
│   ├── auth.js            verificación de sesiones y administradores
│   ├── seguridad.js       CORS, cabeceras y límite de peticiones
│   ├── validar.js         revisión de textos y enlaces
│   ├── imagenes.js        subida de fotos
│   ├── correo.js          envío de correos
│   ├── fechas.js          conversión de fechas y zona horaria
│   ├── migraciones/       cambios a la base de datos, en orden
│   ├── scripts/           migrar y cargar eventos de ejemplo
│   └── test/              pruebas automáticas
├── frontend/src/
│   ├── pages/             una por cada pantalla
│   ├── components/        piezas de la interfaz
│   ├── services/          comunicación con la API y Firebase
│   ├── utils/             fechas, distancias, calendario y mapas
│   └── styles/            estilos
├── docs/                  propuesta inicial, despliegue e imágenes
└── .github/workflows/     publicación automática
```

## Correr el proyecto en tu computadora

### Necesitas

- [Node.js](https://nodejs.org) **22.12 o más nuevo** (incluye `npm`).
- [PostgreSQL](https://www.postgresql.org/download/).
- Opcional: una IA para el asistente. Sin ella funciona con palabras clave.

### 1. Descarga el código

```bash
git clone https://github.com/MoralesJesus/Proyecto-CultGo---InsanosGolosos.git
cd Proyecto-CultGo---InsanosGolosos
```

### 2. Crea la base de datos

Crea una base llamada `cultgo` (con pgAdmin o `createdb -U postgres cultgo`) y corre en ella el archivo `backend/TablaCultGo!.sql`, que crea la tabla de eventos. Las demás tablas se crean en el paso 3.

### 3. Prepara el backend

```bash
cd backend
npm install
cp .env.example .env
```

En `backend/.env` llena al menos `DB_PASSWORD`, `ADMIN_CORREOS` (tu correo, para entrar a `/admin`) y revisa `DB_PORT`: el ejemplo trae `5433`, pero PostgreSQL normalmente usa `5432`. Luego:

```bash
npm run migrar     # crea las demás tablas
npm run sembrar    # opcional: 8 eventos de ejemplo
npm start          # http://localhost:3000
```

### 4. Prepara el frontend

En otra terminal, desde la carpeta del proyecto:

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Abre [http://localhost:5173](http://localhost:5173) y listo.

## Variables de entorno

Los archivos `.env` tienen contraseñas y **nunca se suben a GitHub**. Cada carpeta trae un `.env.example` con todas las variables explicadas.

<details>
<summary><b>backend/.env</b></summary>

| Variable | Para qué sirve |
|---|---|
| `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_NAME`, `DB_PORT` | Conexión a PostgreSQL |
| `FIREBASE_PROJECT_ID` | Proyecto de Firebase con el que se verifican las sesiones |
| `ADMIN_CORREOS` | Correos de los administradores, separados por comas |
| `IA_URL`, `IA_MODELO`, `IA_CLAVE` | Servicio de IA del asistente |
| `SMTP_HOST`, `SMTP_PUERTO`, `SMTP_USUARIO`, `SMTP_CLAVE`, `CORREO_REMITENTE` | Envío de correos. Sin `SMTP_HOST`, se muestran en la consola en lugar de enviarse |
| `SITIO_URL` | Dirección de la página, para los enlaces de los correos |
| `CORS_ORIGENES` | Páginas que pueden usar la API. Vacío = `SITIO_URL` |
| `NODE_ENV` | `production` en el servidor |
| `HOST` | `127.0.0.1` en el servidor, para que solo Nginx llegue al backend |
| `CONFIAR_PROXY` | Cuántos proxies hay delante del backend |
| `LIMITE_API_POR_MINUTO`, `ASISTENTE_POR_MINUTO`, `ASISTENTE_TOTAL_POR_MINUTO` | Límites de peticiones |

Para enviar correos con Gmail usa una **contraseña de aplicación** de Google en `SMTP_CLAVE`, no tu contraseña normal.

</details>

<details>
<summary><b>frontend/.env</b> (opcional)</summary>

| Variable | Para qué sirve |
|---|---|
| `VITE_API_URL` | Dirección del backend. Por defecto `http://localhost:3000` |
| `VITE_CORREO_CONTACTO` | Correo que aparece en la página *Acerca* |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio del inicio de sesión. Solo se llena en el servidor |
| `VITE_FIREBASE_AUTH_EMULATOR` | Solo para pruebas con el emulador de Firebase |

</details>

## Base de datos

La tabla principal es `eventos_cultgo`. Alrededor están `usuarios`, `favoritos`, `recordatorios`, `seguidos`, `avisos_seguidos`, `propuestas`, `resenas`, `historial_asistente` e `imagenes`.

Los cambios se hacen con archivos en `backend/migraciones/`. `npm run migrar` aplica solo los que faltan y los anota en la tabla `migraciones_aplicadas`. Si uno falla, no queda a medias.

| Migración | Qué hace |
|---|---|
| `001_estado_y_enlaces.sql` | Estado del evento y enlaces de Spotify y YouTube |
| `002_fecha_y_hora_reales.sql` | Guarda la fecha y la hora como `DATE` y `TIME` |
| `003_cuentas_de_usuario.sql` | Usuarios, favoritos, recordatorios, seguidos, propuestas, reseñas e historial del asistente |
| `004_foto_de_perfil.sql` | Foto de perfil opcional |
| `005_imagenes_y_creado_en.sql` | Quién subió cada foto y cuándo se publicó cada evento |
| `006_indices_y_restricciones.sql` | Índices y reglas que rechazan eventos con datos inválidos |

> **Antes de migrar una base con datos, saca un respaldo y guárdalo fuera del proyecto**, porque contiene datos personales. Desde `backend/`: `pg_dump -U postgres -f ../../respaldo-cultgo.sql cultgo`

## API

Las rutas protegidas reciben `Authorization: Bearer <token de Firebase>`.

| Ruta | Para qué | Acceso |
|---|---|---|
| `GET /api/eventos` | Lista de eventos | Pública |
| `GET /api/eventos/:id/resenas` | Reseñas de un evento | Pública |
| `POST /api/asistente` | Mensaje al asistente | Con sesión |
| `/api/cuenta/...` | Perfil, favoritos, recordatorios, seguidos, propuestas, reseñas e historial | Con sesión |
| `POST /api/propuestas` | Proponer un evento | Con sesión |
| `POST /api/eventos/:id/resenas`, `DELETE /api/resenas/:id` | Publicar o borrar una reseña | Con sesión |
| `POST /api/imagenes/usuario` | Subir una foto (máximo 20 al día) | Con sesión |
| `POST /api/eventos`, `PUT`, `PATCH` y `DELETE /api/eventos/:id` | Administrar eventos | Administradores |
| `GET /api/propuestas`, `PATCH /api/propuestas/:id`, `POST /api/propuestas/:id/publicar` | Revisar propuestas | Administradores |
| `POST /api/imagenes` | Subir la imagen de un evento | Administradores |

## Pruebas

```bash
cd backend
npm test           # pruebas automáticas, sin base de datos ni IA
```

```bash
cd frontend
npm run lint       # revisa el código
npm run build      # revisa los tipos y construye la versión final
```

Las pruebas cubren las fechas y horas, cómo entiende los mensajes el asistente, los correos y las protecciones del servidor.

Para probar cuentas sin usar correos reales, usa el emulador de Firebase Auth: arranca el backend con `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` y el frontend con `VITE_FIREBASE_AUTH_EMULATOR=http://127.0.0.1:9099`.

## Publicar cambios

1. Crea una rama desde `main` y haz ahí tus cambios.
2. Abre un pull request hacia `main`.
3. Al integrarlo, GitHub Actions corre las pruebas y, si pasan, **publica la página sola** en uno o dos minutos.

Nunca edites archivos directo en el servidor: la siguiente publicación los reemplaza. La configuración del servidor y cómo publicar a mano están en [docs/despliegue.md](docs/despliegue.md).

## Equipo

**Insanos Golosos**

| Integrante | GitHub |
|---|---|
| Jesus Obed Cabrera Morales | [@MoralesJesus](https://github.com/MoralesJesus) |
| Gabriel Ezait Guzmán Rivera | [@GabrielEzaitGuzmanRivera140562](https://github.com/GabrielEzaitGuzmanRivera140562) |
| Pedro Bolaños López | [@blpeter3014-hub](https://github.com/blpeter3014-hub) |
| Litzy Silva García | [@SugaarTea](https://github.com/SugaarTea) |

Mapa: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
