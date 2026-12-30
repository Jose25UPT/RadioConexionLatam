import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import AudioPlayer from './components/layout/AudioPlayer';
import SocialFloating from './components/layout/SocialFloating';
import ScrollToTop from './components/layout/ScrollToTop';
import ScrollProgress from './components/layout/ScrollProgress';

import Home from './pages/Home';

import AllNewsModern from './components/AllNewsModern';
import NewsDetailModern from './components/NewsDetailModern';
import NotFound from './components/NotFound';
import ErrorBoundary from './components/ErrorBoundary';
import DialogoHost from './components/ui/Dialogo';

import TodasLasNotas from './pages/TodasLasNotas';
import SalonDeLaFama from './pages/SalonDeLaFama';

import LoginPanel from './secure_panel_rva_gestor_2025/Login';
import { PANEL_BASE, PANEL_LOGIN } from './secure_panel_rva_gestor_2025/secureRoute';
import { RequireAuth, type Role } from './secure_panel_rva_gestor_2025/auth';

// El panel (con su editor de texto) se descarga solo al entrar en él.
const PanelAdministrador = lazy(() => import('./secure_panel_rva_gestor_2025/PanelAdministrador'));
const EditarNoticia = lazy(() => import('./secure_panel_rva_gestor_2025/EditarNoticia'));
const AgregarNoticia = lazy(() => import('./secure_panel_rva_gestor_2025/AgregarNoticia'));
const AdminDashboard = lazy(() => import('./secure_panel_rva_gestor_2025/AdminDashboard'));
const MiPerfil = lazy(() => import('./secure_panel_rva_gestor_2025/MiPerfil'));
const GestorCategorias = lazy(() => import('./secure_panel_rva_gestor_2025/GestorCategorias'));
const GestorNotas = lazy(() => import('./secure_panel_rva_gestor_2025/GestorNotas'));
const GestorTimeline = lazy(() => import('./secure_panel_rva_gestor_2025/GestorTimeline'));

const PANEL_ROLES: Role[] = ['EDITOR', 'INTERNACIONAL'];

interface ShellProps {
  children: React.ReactNode;
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
}

/** Estructura común: cabecera, contenido, pie y reproductor persistente. */
function Shell({ children, isMenuOpen, setIsMenuOpen }: ShellProps) {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollProgress />
      <Header isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
      <main key={pathname} className="animate-page flex-1">
        <ErrorBoundary>
          <Suspense fallback={<div className="min-h-screen bg-stone-50" />}>{children}</Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <AudioPlayer />
    </div>
  );
}

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    document.body.classList.add('player-visible');
    return () => document.body.classList.remove('player-visible');
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <DialogoHost />
      <Routes>
        {/* Acceso al panel */}
        <Route path={PANEL_LOGIN} element={<LoginPanel />} />

        {/* Panel administrativo y editorial */}
        <Route
          path={`${PANEL_BASE}/admin`}
          element={
            <RequireAuth roles={['ADMIN']}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <AdminDashboard />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={PANEL_BASE}
          element={
            <RequireAuth roles={PANEL_ROLES}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <PanelAdministrador />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={`${PANEL_BASE}/editar/:id`}
          element={
            <RequireAuth roles={PANEL_ROLES}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <EditarNoticia />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={`${PANEL_BASE}/agregar`}
          element={
            <RequireAuth roles={PANEL_ROLES}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <AgregarNoticia />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={`${PANEL_BASE}/categorias`}
          element={
            <RequireAuth roles={PANEL_ROLES}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <GestorCategorias />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={`${PANEL_BASE}/mi-perfil`}
          element={
            <RequireAuth roles={['ADMIN', 'EDITOR']}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <MiPerfil />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={`${PANEL_BASE}/notas`}
          element={
            <RequireAuth roles={PANEL_ROLES}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <GestorNotas />
              </Shell>
            </RequireAuth>
          }
        />
        <Route
          path={`${PANEL_BASE}/timeline`}
          element={
            <RequireAuth roles={PANEL_ROLES}>
              <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
                <GestorTimeline />
              </Shell>
            </RequireAuth>
          }
        />

        {/* Público */}
        <Route
          path="/"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <Home />
            </Shell>
          }
        />
        <Route
          path="/noticias"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <AllNewsModern />
            </Shell>
          }
        />
        <Route
          path="/noticia/:slug"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <NewsDetailModern />
            </Shell>
          }
        />
        <Route
          path="/notas"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <TodasLasNotas />
            </Shell>
          }
        />
        <Route
          path="/salon-de-la-fama"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <SalonDeLaFama />
            </Shell>
          }
        />
        {/* Resultados de Fans Choice: retirados del sitio público */}
        <Route path="/fans-choice-resultados/*" element={<Navigate to="/" replace />} />

        <Route
          path="*"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <NotFound />
            </Shell>
          }
        />
      </Routes>
      <SocialFloating />
    </Router>
  );
}
