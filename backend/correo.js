// Envio de correos (recordatorios, avisos de artistas/lugares seguidos y propuestas revisadas).
//
// Se configura en backend/.env con cualquier servidor SMTP (Gmail, Outlook, Brevo...):
//   SMTP_HOST=smtp.gmail.com  SMTP_PUERTO=465  SMTP_USUARIO=...  SMTP_CLAVE=...
//   CORREO_REMITENTE="CultGo! <tu-correo@gmail.com>"
// Si SMTP_HOST esta vacio, los correos NO se mandan: se imprimen en la consola
// del backend, para poder probar todo sin configurar nada.
const nodemailer = require('nodemailer');

const SITIO_URL = (process.env.SITIO_URL || 'http://localhost:5173').replace(/\/+$/, '');
const REMITENTE = process.env.CORREO_REMITENTE || process.env.SMTP_USUARIO || 'CultGo! <no-responder@cultgo.local>';

const transporte = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PUERTO) || 465,
      secure: (Number(process.env.SMTP_PUERTO) || 465) === 465,
      auth: { user: process.env.SMTP_USUARIO, pass: process.env.SMTP_CLAVE },
    })
  : null;

if (!transporte) {
  console.warn('Aviso: SMTP_HOST esta vacio en backend/.env; los correos se mostraran en la consola en lugar de enviarse.');
}

// para meter texto del usuario o de la base en el HTML del correo sin romperlo
const escapar = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// plantilla sencilla con los colores de la pagina
const plantilla = ({ titulo, parrafos, boton }) => `
<div style="background:#12132a;padding:32px 16px;font-family:Arial,sans-serif;color:#ece9f5">
  <div style="max-width:520px;margin:0 auto;background:#191b3a;border-radius:14px;padding:28px">
    <p style="margin:0 0 16px;font-size:22px;font-weight:bold;color:#fff">CultGo<span style="color:#f2a93b">!</span></p>
    <h1 style="margin:0 0 12px;font-size:22px;color:#fff">${escapar(titulo)}</h1>
    ${parrafos.map((p) => `<p style="margin:0 0 12px;line-height:1.5;color:#b9b5d0">${p}</p>`).join('')}
    ${boton ? `<p style="margin:20px 0 0"><a href="${escapar(boton.url)}" style="display:inline-block;background:#f2a93b;color:#14131f;font-weight:bold;text-decoration:none;padding:12px 22px;border-radius:999px">${escapar(boton.texto)}</a></p>` : ''}
  </div>
  <p style="max-width:520px;margin:16px auto 0;font-size:12px;color:#8e8aab;text-align:center">
    Recibes este correo por tu cuenta de CultGo!. Puedes quitar tus recordatorios y seguidos en
    <a href="${SITIO_URL}/mi-cuenta" style="color:#8e8aab">Mi cuenta</a>.
  </p>
</div>`;

// manda un correo; nunca lanza error (un correo que falla no debe romper la peticion)
const enviarCorreo = async ({ para, asunto, titulo, parrafos, boton }) => {
  const texto = [titulo, ...parrafos.map((p) => p.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')), boton ? `${boton.texto}: ${boton.url}` : '']
    .filter(Boolean)
    .join('\n\n');

  if (!transporte) {
    console.log(`\n[correo de prueba] Para: ${para}\nAsunto: ${asunto}\n${texto}\n`);
    return true;
  }
  try {
    await transporte.sendMail({ from: REMITENTE, to: para, subject: asunto, text: texto, html: plantilla({ titulo, parrafos, boton }) });
    return true;
  } catch (error) {
    console.error(`No se pudo mandar el correo a ${para}:`, error.message);
    return false;
  }
};

const enlaceEvento = (id) => `${SITIO_URL}/evento/${id}`;

module.exports = { enviarCorreo, escapar, enlaceEvento, SITIO_URL };
