import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCMwib5uWibmec000N5HOSTomnwWMAssjo",
  // en el servidor se usa el dominio de la pagina (Nginx pasa /__/auth a Firebase);
  // asi el login con Google funciona en iPhone, que bloquea el de firebaseapp.com
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "cultgo.firebaseapp.com",
  projectId: "cultgo",
  storageBucket: "cultgo.firebasestorage.app",
  messagingSenderId: "635309301187",
  appId: "1:635309301187:web:ac341598892e8f39083176"
};

const app = initializeApp(firebaseConfig);

// esto es lo que vamos a usar para manejar el login/logout
export const auth = getAuth(app);

// para pruebas locales: si VITE_FIREBASE_AUTH_EMULATOR tiene una URL (ej. http://127.0.0.1:9099)
// el login usa el emulador de Firebase en lugar de las cuentas reales
const emuladorAuth = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR;
if (emuladorAuth) {
  connectAuthEmulator(auth, emuladorAuth, { disableWarnings: true });
}

// proveedor para que la gente inicie sesion con su cuenta de Google
export const googleProvider = new GoogleAuthProvider();

// abre la ventana de Google para iniciar sesión
export const loginConGoogle = () => signInWithPopup(auth, googleProvider);

// cierra la sesión actual
export const cerrarSesion = () => signOut(auth);

// crea una cuenta nueva con correo y contraseña, le asigna un nombre
// y le envia un correo de verificacion
export const registrarConCorreo = async (
  correo: string,
  contrasena: string,
  nombre: string
) => {
  const credencial = await createUserWithEmailAndPassword(auth, correo, contrasena);
  await updateProfile(credencial.user, { displayName: nombre });
  await sendEmailVerification(credencial.user);
  return credencial;
};

// inicia sesión con una cuenta ya existente
export const loginConCorreo = (correo: string, contrasena: string) =>
  signInWithEmailAndPassword(auth, correo, contrasena);

// vuelve a enviar el correo de verificacion (por si no llego o expiro)
export const reenviarVerificacion = () => {
  if (auth.currentUser) {
    return sendEmailVerification(auth.currentUser);
  }
};