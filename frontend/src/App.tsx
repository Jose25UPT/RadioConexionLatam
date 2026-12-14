import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';

import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import AudioPlayer from './components/layout/AudioPlayer';
import SocialFloating from './components/layout/SocialFloating';
import ScrollToTop from './components/layout/ScrollToTop';

import Hero from './components/home/Hero';
import NewsSection from './components/home/NewsSection';
import FansChoiceBanner from './components/home/FansChoiceBanner';
import SocialMedia from './components/home/SocialMedia';

import AllNewsModern from './components/AllNewsModern';
import NewsDetailModern from './components/NewsDetailModern';
import NotFound from './components/NotFound';

import TodasLasNotas from './pages/TodasLasNotas';
import FansChoiceResultados from './pages/FansChoiceResultados';
import SalonDeLaFama from './pages/SalonDeLaFama';

import PanelAdministrador from './secure_panel_rva_gestor_2025/PanelAdministrador';
import EditarNoticia from './secure_panel_rva_gestor_2025/EditarNoticia';
import AgregarNoticia from './secure_panel_rva_gestor_2025/AgregarNoticia';
import LoginPanel from './secure_panel_rva_gestor_2025/Login';
import AdminDashboard from './secure_panel_rva_gestor_2025/AdminDashboard';
import MiPerfil from './secure_panel_rva_gestor_2025/MiPerfil';
import GestorCategorias from './secure_panel_rva_gestor_2025/GestorCategorias';
import GestorNotas from './secure_panel_rva_gestor_2025/GestorNotas';
import GestorTimeline from './secure_panel_rva_gestor_2025/GestorTimeline';
import { PANEL_BASE, PANEL_LOGIN } from './secure_panel_rva_gestor_2025/secureRoute';
import { RequireAuth, type Role } from './secure_panel_rva_gestor_2025/auth';

const PANEL_ROLES: Role[] = ['EDITOR', 'INTERNACIONAL'];

interface ShellProps {
  children: React.ReactNode;
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
}

/** Estructura común: cabecera, contenido, pie y reproductor persistente. */
function Shell({ children, isMenuOpen, setIsMenuOpen }: ShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-ink-950">
      <Header isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
      <main className="flex-1">{children}</main>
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
              <Hero />
              <FansChoiceBanner />
              <NewsSection />
              <SocialMedia />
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
        <Route
          path="/fans-choice-resultados"
          element={
            <Shell isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen}>
              <FansChoiceResultados />
            </Shell>
          }
        />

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
