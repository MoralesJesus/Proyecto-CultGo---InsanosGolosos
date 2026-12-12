# Proyecto-CultGo---InsanosGolosos
Proyecto localizador de musica alternativa del Estado de Oaxaca enfocado en el Centro de Oaxaca
Proyecto: CultGo!
Integrantes

Integrante 1: Jesus Obed Cabrera Morales — MoralesJesus

Integrante 2: Gabriel Ezait Guzmán Rivera — GabrielEzaitGuzmanRivera140562

Integrante 3: Pedro Bolaños López — blpeter3014-hub

Integrante 4: Litzy Silva García — SugaarTea

1. Propuesta general

Nuestro proyecto se llamará CultGo! y estará enfocado en la búsqueda de eventos musicales dentro de Oaxaca de Juárez.

La idea principal es hacer una página web donde las personas puedan encontrar conciertos, presentaciones de artistas, música en vivo y otros eventos relacionados con la música.

Nos gustaría que la página tuviera un mapa interactivo, en donde se puedan ver los lugares donde se realizarán los eventos. Al seleccionar uno de los eventos, se mostraría información como el nombre del evento, artista, fecha, hora, lugar y dirección.

Elegimos esta idea porque creemos que muchas veces los eventos musicales se encuentran publicados en diferentes redes sociales o páginas y puede ser complicado encontrar toda la información en un solo lugar.

Con CultGo! queremos facilitar la búsqueda de estos eventos y también ayudar a dar a conocer a artistas y lugares de Oaxaca.

Por el momento el proyecto estará enfocado solamente en Oaxaca de Juárez, aunque en un futuro podría ampliarse a otras ciudades.

2. Objetivo general

Nuestro objetivo es desarrollar una página web que permita a los usuarios buscar y localizar eventos musicales en Oaxaca mediante un mapa interactivo.

También queremos que el usuario pueda consultar fácilmente la información de cada evento y encontrar actividades dependiendo de sus gustos o de la fecha.

Objetivos específicos
Crear un mapa de Oaxaca donde aparezcan los eventos musicales.
Mostrar información de cada evento.
Permitir buscar eventos y artistas.
Agregar filtros por fecha y género musical.
Crear un calendario de próximos eventos.
Crear un sistema de inicio de sesión.
Guardar la información de los eventos en una base de datos.
Hacer que la página pueda utilizarse tanto en computadora como en celular.
Realizar pruebas con usuarios para saber si la página es fácil de utilizar.
3. ¿Cómo funcionaría?

La página principal tendría el mapa de Oaxaca y sobre este aparecerían diferentes marcadores.

Cada marcador representaría un evento musical.

Por ejemplo, si una persona encuentra un marcador, podría seleccionarlo y aparecería algo como:

Concierto de [Artista]

Fecha: 20/10/2026
Hora: 8:00 PM
Lugar: [Nombre del lugar]
Género: Rock

Descripción:
Información sobre el evento.

También habría una opción para buscar eventos.

Por ejemplo:

Buscar: "Rock"

Y se mostrarían los eventos relacionados.

4. Funciones que tendría
Mapa

La función principal sería un mapa interactivo donde se puedan localizar los eventos musicales.

Para esto nosotros usaríamos Google Maps Platform, ya que consideramos que es una herramienta conocida y que facilitaría la ubicación de los eventos.

Eventos

Cada evento tendría información básica como:

Nombre.
Artista o grupo.
Género musical.
Fecha.
Hora.
Lugar.
Dirección.
Ubicación.
Descripción.
Búsqueda

El usuario podría buscar un evento por su nombre, artista o grupo.

Filtros

Nos gustaría agregar filtros para facilitar la búsqueda.

Principalmente:

Fecha.
Género musical.
Ubicación.
Calendario

También recomendamos agregar un calendario donde se puedan consultar los próximos eventos musicales.

Inicio de sesión

Para el inicio de sesión usaríamos Google Authentication mediante Firebase, ya que nos parece una opción más sencilla que crear nuestro propio sistema de contraseñas desde cero.

Artistas locales

Otra función que nos gustaría implementar es una sección donde se puedan conocer artistas locales.

Como función adicional, se podría agregar música de estos artistas, dependiendo de la disponibilidad y de los permisos para utilizar su contenido.

5. Tecnologías que utilizaríamos

Para el desarrollo del proyecto tenemos pensado utilizar las siguientes tecnologías:

Frontend

React.js + TypeScript

Usaríamos React para crear la interfaz de la página mediante componentes.

También utilizaríamos:

HTML5.
CSS3.
React Router.
Axios.

Elegimos React porque consideramos que nos puede facilitar la creación de una página con diferentes componentes y elementos que cambian dependiendo de las acciones del usuario.

Backend

Node.js + Express.js + TypeScript

Para el backend recomendamos utilizar Node.js junto con Express.js.

Con esto crearíamos una API que se encargue de recibir las solicitudes de la página y comunicarse con la base de datos.

Base de datos

PostgreSQL O NOSQL

Para guardar la información de los eventos utilizaríamos PostgreSQL o como segunda opcion NOSQL

Ahí podríamos almacenar datos como:

Eventos.
Artistas.
Lugares.
Géneros.
Fechas.
Horarios.
Ubicaciones.
Mapa

Google Maps Platform

Utilizaríamos Google Maps para mostrar el mapa y las ubicaciones de los eventos.

Autenticación

Firebase Authentication

Para el inicio de sesión utilizaríamos Firebase Authentication con Google.

Control de versiones

Git y GitHub

Utilizaríamos Git y GitHub para guardar el código y llevar un control de las diferentes versiones del proyecto.

También nos serviría para trabajar entre los integrantes sin perder los cambios realizados.

6. Arquitectura

La arquitectura que proponemos sería aproximadamente:

                 USUARIO
                    │
                    ▼
        ┌─────────────────────┐
        │      FRONTEND       │
        │ React + TypeScript  │
        └──────────┬──────────┘
                   │
                   │ Axios / HTTP
                   ▼
        ┌─────────────────────┐
        │       BACKEND       │
        │ Node.js + Express   │
        └──────────┬──────────┘
                   │
                   ▼
        ┌─────────────────────┐
        │     PostgreSQL      │
        │    Base de datos    │
        └─────────────────────┘

        ┌─────────────────────┐
        │    Google Maps      │
        │      Platform       │
        └─────────────────────┘

        ┌─────────────────────┐
        │      Firebase       │
        │   Authentication    │
        └─────────────────────┘
7. Información que guardaríamos

Los eventos tendrían información parecida a:

ID
Nombre del evento
Artista
Género musical
Fecha
Hora
Lugar
Dirección
Latitud
Longitud
Descripción

Las coordenadas de latitud y longitud servirían para colocar correctamente el evento dentro del mapa.

8. Alcances

Como este es un proyecto que queremos desarrollar a largo plazo, consideramos importante separar las funciones principales de las funciones que podrían agregarse después.

Primera versión

Como mínimo queremos que funcione:

Mapa.
Eventos musicales.
Información de eventos.
Búsqueda.
Filtros.
Próximos eventos.
Versión final

La versión que nos gustaría entregar tendría:

Mapa interactivo.
Base de datos.
Backend.
Búsqueda.
Filtros.
Calendario.
Inicio de sesión con Google.
Diseño para computadora y celular.
Información de artistas.
Funciones adicionales

Si tenemos tiempo suficiente, podríamos agregar:

Ubicación del usuario.
Distancia entre el usuario y un evento.
Eventos favoritos.
Recomendaciones.
Música de artistas locales.
Inteligencia artificial.

Estas funciones no serían indispensables para considerar terminado el proyecto principal.

9. Inteligencia artificial

También tenemos contemplado utilizar inteligencia artificial mediante una API de un modelo de lenguaje.

Por ejemplo, nos gustaría que posteriormente el usuario pudiera escribir algo como:

"Quiero encontrar música rock este fin de semana"

y que la IA ayudara a interpretar la búsqueda.

Por el momento no hemos decidido qué API utilizaríamos, ya que primero queremos comparar opciones dependiendo del costo, facilidad de implementación y disponibilidad.

La IA sería una función adicional y no afectaría el funcionamiento principal de la página.

10. Pruebas

Para comprobar que el proyecto funciona correctamente, realizaríamos pruebas con aproximadamente 5 a 10 personas.

Les pediríamos realizar algunas actividades, por ejemplo:

Buscar un evento.
Buscar un artista.
Utilizar un filtro.
Seleccionar un evento.
Encontrar su ubicación en el mapa.

Después recopilaríamos sus comentarios para saber qué partes de la página podrían mejorarse.

11. Métricas

Como métricas mínimas proponemos:

Tasa de éxito

Medir cuántas personas pudieron completar correctamente las tareas.

Nuestra meta sería que al menos el 80 % de los usuarios pudiera realizar las tareas principales.

Tiempo de búsqueda

Medir cuánto tarda una persona en encontrar un evento determinado.

Opinión de los usuarios

Al terminar las pruebas, realizaríamos una encuesta sencilla para conocer qué tan fácil fue utilizar la página.

12. Riesgos

Uno de los principales riesgos sería depender de servicios externos como Google Maps y Firebase.

También podría ser complicado mantener actualizada la información de los eventos, ya que las fechas, horarios o lugares podrían cambiar.

Otro riesgo sería intentar agregar demasiadas funciones y no tener suficiente tiempo para terminarlas.

Por eso nuestra prioridad sería desarrollar primero las funciones principales y después agregar las funciones adicionales.

13. ¿Qué vamos a entregar?

Al finalizar el proyecto queremos entregar una aplicación web funcional llamada CultGo!

La entrega incluiría:

Aplicación web

Una página donde se puedan consultar eventos musicales de Oaxaca.

Mapa interactivo

Un mapa donde aparezcan las ubicaciones de los eventos.

Sistema de eventos

Información de los eventos almacenada en PostgreSQL.

Búsqueda

Búsqueda de eventos y artistas.

Filtros

Filtros principalmente por fecha, género musical y ubicación.

Calendario

Calendario para consultar los próximos eventos.

Inicio de sesión

Inicio de sesión mediante Google.

Diseño adaptable

La página deberá funcionar tanto en computadora como en dispositivos móviles.

Backend

Un backend desarrollado con Node.js y Express.js.

Base de datos

Una base de datos PostgreSQL con la información necesaria para el funcionamiento de CultGo!.

Código

El código completo del proyecto estará almacenado en GitHub.

Documentación

También entregaríamos la documentación del proyecto, incluyendo:

Descripción del proyecto.
Objetivos.
Alcance.
Tecnologías utilizadas.
Arquitectura.
Base de datos.
Funcionamiento.
API.
Pruebas.
Resultados.
Presentación

Finalmente realizaríamos una demostración de la aplicación funcionando para mostrar las características que desarrollamos.

14. Resultado esperado

Al finalizar el proyecto esperamos tener una página web funcional que permita a las personas encontrar eventos musicales en Oaxaca de Juárez de una manera más sencilla, mostrando su información y ubicación mediante un mapa.

La idea principal de CultGo! sería juntar en una sola plataforma información que normalmente se encuentra repartida en diferentes lugares y facilitar que las personas puedan descubrir conciertos, artistas y eventos musicales de la ciudad.

Por ahora, el proyecto se encuentra en etapa de planeación, por lo que todavía no comenzaríamos con la programación. Esta propuesta nos serviría como base para posteriormente comenzar con el diseño, la base de datos y el desarrollo de la aplicación.

## Cómo correr el proyecto en local

### Requisitos
- **Node.js 20 o más nuevo** (incluye `npm`).
- **PostgreSQL** (el proyecto usa el puerto `5433`; cámbialo en `backend/.env` si el tuyo es `5432`).
- Un proyecto de **Firebase** con inicio de sesión por Google y por correo habilitados.
- Opcional: **Ollama** (o una clave de Groq/Gemini) para el asistente con IA. Sin IA el asistente sigue funcionando con palabras clave.

### 1. Base de datos
1. Crea la base `cultgo` en PostgreSQL.
2. Crea la tabla de eventos con `backend/TablaCultGo!.sql`.
3. Las demás tablas y cambios se aplican con las migraciones (paso 2). Cada migración se puede correr varias veces sin romper nada.

| Migración | Qué hace |
|---|---|
| `001_estado_y_enlaces.sql` | Estado del evento y enlaces de Spotify/YouTube |
| `002_fecha_y_hora_reales.sql` | Guarda la fecha y la hora como `DATE` y `TIME` |
| `003_cuentas_de_usuario.sql` | Usuarios, favoritos, recordatorios, seguidos, propuestas, reseñas e historial del asistente |
| `004_foto_de_perfil.sql` | Foto de perfil opcional de cada usuario |
| `005_imagenes_y_creado_en.sql` | Quién subió cada foto (y el límite diario) y cuándo se publicó cada evento |
| `006_indices_y_restricciones.sql` | Índices que faltaban; la base rechaza eventos sin fecha, con coordenadas fuera de rango o con nombre/artista en blanco |

`npm run migrar` anota cada migración en la tabla `migraciones_aplicadas` y la siguiente vez solo corre las nuevas. Cada una va en una transacción: si falla, no queda a medias.

> **Antes de migrar una base con datos, saca un respaldo** (`pg_dump -U postgres cultgo > respaldo.sql`). La migración 002 convierte la fecha y la hora de texto a `DATE`/`TIME` y ese cambio no se deshace solo.

### 2. Backend (Node.js + Express)
```bash
cd backend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
```
Llena en `backend/.env` al menos `DB_PASSWORD` y `ADMIN_CORREOS`. Luego:
```bash
npm run migrar    # aplica todas las migraciones en orden
npm run sembrar   # opcional: 8 eventos de ejemplo en Oaxaca (no se duplican)
npm start         # http://localhost:3000
npm test          # pruebas automáticas
```

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```
Si el backend no está en `http://localhost:3000`, copia `frontend/.env.example` a `frontend/.env` y cambia `VITE_API_URL`.

Otros comandos: `npm run build` (versión para producción en `dist/`) y `npm run lint` (revisa el código).

### Variables de entorno

**`backend/.env`**

| Variable | Para qué sirve |
|---|---|
| `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_NAME`, `DB_PORT` | Conexión a PostgreSQL |
| `FIREBASE_PROJECT_ID` | Proyecto de Firebase con el que se verifican las sesiones |
| `ADMIN_CORREOS` | Correos de los administradores, separados por comas |
| `IA_URL`, `IA_MODELO`, `IA_CLAVE` | Proveedor de IA del asistente (Ollama, Groq, Gemini...) |
| `SMTP_HOST`, `SMTP_PUERTO`, `SMTP_USUARIO`, `SMTP_CLAVE`, `CORREO_REMITENTE` | Envío de correos. Si `SMTP_HOST` está vacío, los correos se muestran en la consola del backend |
| `SITIO_URL` | Dirección de la página, para los enlaces de los correos |

**`frontend/.env`** (opcional)

| Variable | Para qué sirve |
|---|---|
| `VITE_API_URL` | Dirección del backend |
| `VITE_CORREO_CONTACTO` | Correo que aparece en la página "Acerca" |
| `VITE_FIREBASE_AUTH_EMULATOR` | Solo para pruebas con el emulador de Firebase |

### Cuentas de usuario
La página se puede usar **sin cuenta**: ver eventos, buscar, filtrar, usar el mapa, el asistente, agregar al calendario y compartir.

Con una cuenta (Google o correo verificado) se desbloquea:
- **Favoritos**: guardar eventos para verlos en *Mi cuenta*.
- **Recordatorios por correo**: un aviso cuando falta un día o menos para el evento.
- **Seguir artistas y lugares**: un correo cuando se publica un evento nuevo de ellos.
- **Reseñas con foto** de los eventos.
- **Historial del asistente** guardado en la cuenta.
- **Proponer eventos**: llegan al panel de administración para revisarse.
- **Foto de perfil** (opcional): se sube desde *Mi cuenta*; si no hay, se usa la de Google o la inicial.

Cuando alguien sin cuenta intenta usar una de estas funciones, aparece el aviso “Inicia sesión o regístrate”.

### Correos
Los recordatorios se revisan cada 30 minutos y cada uno se manda una sola vez. Para enviarlos de verdad con Gmail:
1. Activa la verificación en dos pasos en tu cuenta de Google.
2. Crea una **contraseña de aplicación** y ponla en `SMTP_CLAVE` (no uses tu contraseña normal).
3. `SMTP_HOST=smtp.gmail.com`, `SMTP_PUERTO=465`, `SMTP_USUARIO=tu-correo@gmail.com`.

### Administración
- El panel está en `/admin`. Entra con una cuenta cuyo correo esté en `ADMIN_CORREOS` (backend) **y** en `frontend/src/config/admins.ts` (frontend), y que esté verificado.
- **Eventos**: crear, editar, eliminar y cambiar de estado (activo, reprogramado, cancelado, finalizado). En **Expirados** aparecen los eventos cuya fecha ya pasó.
- **Propuestas**: aprobar (abre el formulario con los datos de la propuesta) o rechazar con un motivo, que se le avisa por correo a quien la mandó.

### API
| Ruta | Acceso |
|---|---|
| `GET /api/eventos` | Pública |
| `POST /api/eventos`, `PUT/PATCH/DELETE /api/eventos/:id` | Administradores |
| `POST /api/asistente` | Pública |
| `GET /api/eventos/:id/resenas` | Pública |
| `/api/cuenta/...` (favoritos, recordatorios, seguidos, mis propuestas, historial) | Con sesión |
| `POST /api/propuestas`, `POST /api/eventos/:id/resenas`, `DELETE /api/resenas/:id`, `POST /api/imagenes/usuario` | Con sesión |
| `GET /api/propuestas`, `PATCH /api/propuestas/:id`, `POST /api/imagenes` | Administradores |

Las rutas protegidas reciben `Authorization: Bearer <token de Firebase>`.

### Pruebas automáticas
En `backend/` corre `npm test`. Se prueban, sin necesidad de base de datos ni IA:
- La conversión de fechas y horas entre la página y PostgreSQL.
- El lector de mensajes del asistente: fechas (“mañana”, “el 5 de diciembre”), géneros, cercanía, tipo de pregunta y filtros.
- Que el texto de los usuarios no rompa el HTML de los correos.

### Probar sin cuentas reales
Se puede usar el emulador de Firebase Auth: arranca el backend con `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` y el frontend con `VITE_FIREBASE_AUTH_EMULATOR=http://127.0.0.1:9099`.

## Publicar en el servidor (VPS)

La página está en un VPS de Hostinger (`cultgo.teaminsanos.com.mx`). En el servidor, el script `~/actualizar.sh` trae los cambios de GitHub, instala dependencias, corre las migraciones, construye el frontend y reinicia el backend.

**Automático:** cada merge a `main` corre el workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):
1. **Revisar:** pruebas del backend, linter y build del frontend. Si algo falla, no se publica.
2. **Publicar:** entra al VPS por SSH y corre `~/actualizar.sh`.

También se puede lanzar a mano desde la pestaña **Actions → Publicar en el VPS → Run workflow**. Mientras no estén los Secrets, el paso de publicar se salta sin marcar error.

**A mano** (si el automático falla o no está configurado), con tu llave SSH:
```bash
ssh -i ~/.ssh/cultgo_vps root@<IP del VPS> "~/actualizar.sh"
```

### Configurar el deploy automático (una sola vez)
Lo hace quien administra el servidor y es dueño del repositorio (los Secrets solo los puede crear el dueño o un admin).

1. En el VPS, crea una llave solo para GitHub Actions y deja que **solo pueda correr `actualizar.sh`**:
   ```bash
   ssh-keygen -t ed25519 -N "" -C github-actions-cultgo -f ~/.ssh/github_actions
   echo "command=\"$HOME/actualizar.sh\",no-port-forwarding,no-X11-forwarding,no-agent-forwarding,no-pty $(cat ~/.ssh/github_actions.pub)" >> ~/.ssh/authorized_keys
   cat ~/.ssh/github_actions        # copia TODO, de -----BEGIN a -----END
   ```
2. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**:

   | Secret | Valor |
   |---|---|
   | `VPS_HOST` | IP del VPS |
   | `VPS_USUARIO` | `root` |
   | `VPS_LLAVE_SSH` | la llave privada del paso 1 |
   | `VPS_KNOWN_HOSTS` | la huella del servidor: corre `ssh-keyscan -t ed25519 <IP del VPS>` desde tu compu y comprueba con `ssh-keygen -lf` que coincide con la que muestra el servidor (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`) |
3. Borra la llave privada del servidor (ya está en GitHub): `rm ~/.ssh/github_actions ~/.ssh/github_actions.pub`
4. Prueba: **Actions → Publicar en el VPS → Run workflow**.

**Reglas:** nunca edites archivos directo en el servidor (el siguiente deploy los pisa); los cambios a la base van como migración nueva; si un cambio necesita una variable nueva en el `.env`, agrégala en el servidor **antes** del merge.
