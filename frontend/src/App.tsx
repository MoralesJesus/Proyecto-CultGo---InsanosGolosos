import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './App.css';
import './styles/admin.css';
import './styles/cuenta.css';
import Home from './pages/Home';
import DetalleEvento from './pages/DetalleEvento';
import Login from './pages/Login';
import VerificarCorreo from './pages/VerificarCorreo';
import AdminRoute from './components/auth/AdminRoute';
import { AvisoCuentaProvider } from './context/AvisoCuentaProvider';
import { CuentaProvider } from './context/CuentaProvider';
import ProtectedRoute from './components/auth/ProtectedRoute';
import MiCuenta from './pages/MiCuenta';
import ProponerEvento from './pages/ProponerEvento';
import AdminPropuestas from './pages/admin/AdminPropuestas';
import NoEncontrado from './pages/NoEncontrado';
import Acerca from './pages/Acerca';
import Privacidad from './pages/Privacidad';
import SaltarAlContenido from './components/comun/SaltarAlContenido';
import ScrollAlCambiar from './components/comun/ScrollAlCambiar';
import AdminLayout from './components/layout/AdminLayout';
import AdminInicio from './pages/admin/AdminInicio';
import AdminEventos from './pages/admin/AdminEventos';
import AdminEventoForm from './pages/admin/AdminEventoForm';

function App() {
  return (
    <BrowserRouter>
      <ScrollAlCambiar />
      <SaltarAlContenido />
      <AvisoCuentaProvider>
      <CuentaProvider>
      <Routes>
        {/* el inicio y los eventos se ven sin cuenta; las funciones que la
            necesitan usan useRequiereCuenta() y muestran el aviso de iniciar sesion */}
        <Route path="/" element={<Home />} />
        <Route path="/evento/:id" element={<DetalleEvento />} />
        {/* paginas que solo tienen sentido con cuenta */}
        <Route
          path="/mi-cuenta"
          element={
            <ProtectedRoute>
              <MiCuenta />
            </ProtectedRoute>
          }
        />
        <Route
          path="/proponer"
          element={
            <ProtectedRoute>
              <ProponerEvento />
            </ProtectedRoute>
          }
        />
        <Route path="/acerca" element={<Acerca />} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verificar-correo" element={<VerificarCorreo />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminInicio />} />
          <Route path="eventos" element={<AdminEventos />} />
          <Route path="eventos/nuevo" element={<AdminEventoForm />} />
          <Route path="eventos/:id/editar" element={<AdminEventoForm />} />
          <Route path="propuestas" element={<AdminPropuestas />} />
        </Route>
        <Route path="*" element={<NoEncontrado />} />
      </Routes>
      </CuentaProvider>
      </AvisoCuentaProvider>
    </BrowserRouter>
  );
}

export default App;