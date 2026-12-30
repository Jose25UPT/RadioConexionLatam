import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { PANEL_BASE, PANEL_LOGIN } from '../../secure_panel_rva_gestor_2025/secureRoute';
import { clearAuth, getToken } from '../../secure_panel_rva_gestor_2025/auth';
import { PLAY_EVENT, SOCIAL_LINKS } from '../../lib/socials';
import LiveDot from '../ui/LiveDot';

interface HeaderProps {
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
}

interface NavItem {
  label: string;
  to: string;
  match?: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Inicio', to: '/', match: (p) => p === '/' },
  { label: 'Noticias', to: '/noticias', match: (p) => p.startsWith('/noticias') || p.startsWith('/noticia/') },
  { label: 'Notas', to: '/notas', match: (p) => p.startsWith('/notas') },
  { label: 'Salón de la Fama', to: '/salon-de-la-fama', match: (p) => p.startsWith('/salon-de-la-fama') },
  { label: 'Redes', to: '/#redes' },
];

export default function Header({ isMenuOpen, setIsMenuOpen }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  const isAuth = Boolean(getToken());
  const role = (localStorage.getItem('user_role') || '').toUpperCase();
  const isAdmin = role === 'ADMIN';

  // Easter egg: 5 clics en el logo abren el login del panel.
  const clickCount = useRef(0);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleLogoClick = () => {
    clickCount.current += 1;
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => {
      clickCount.current = 0;
    }, 1500);
    if (clickCount.current >= 5) {
      clickCount.current = 0;
      if (clickTimer.current) clearTimeout(clickTimer.current);
      navigate(PANEL_LOGIN);
    } else {
      navigate('/');
    }
  };

  const handleLogout = () => {
    clearAuth();
    setIsMenuOpen(false);
    navigate('/');
  };

  const listenLive = () => {
    window.dispatchEvent(new CustomEvent(PLAY_EVENT));
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Bloquea el scroll del body con el menú móvil abierto.
  useEffect(() => {
    if (!isMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isMenuOpen, setIsMenuOpen]);

  useEffect(() => {
    setIsMenuOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const isActive = (item: NavItem) => (item.match ? item.match(location.pathname) : false);

  return (
    <header className="sticky top-0 z-50">
      {/* Barra superior de emisora */}
      <div className="topbar relative z-50 hidden border-b border-white/[0.06] bg-[#150826]/95 backdrop-blur-xl md:block">
        <div className="container-page flex h-9 items-center justify-between">
          <div className="flex items-center gap-4">
            <LiveDot label="En vivo" size="sm" />
            <span className="h-3 w-px bg-white/10" />
            <span className="text-[11px] font-medium tracking-wide text-white/60">Siempre conectados · Señal 24/7</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="text-[11px] font-semibold uppercase tracking-label text-white/55">Síguenos</span>
            <div className="flex items-center">
              {SOCIAL_LINKS.map(({ name, url, Icon }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  className="p-1.5 text-white/55 transition-colors duration-200 hover:text-white"
                >
                  <Icon className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Barra principal */}
      <div
        className={[
          'relative z-50 border-b bg-ink-950/95 backdrop-blur-xl transition-all duration-500 ease-smooth',
          scrolled ? 'border-white/10 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.95)]' : 'border-white/[0.05]',
        ].join(' ')}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-brand-line" />
        <div className="container-page flex items-center justify-between gap-4 xl:gap-6">
          <div className={['flex items-center gap-3 transition-all duration-500', scrolled ? 'py-2.5' : 'py-4'].join(' ')}>
            <button
              type="button"
              onClick={handleLogoClick}
              aria-label="Ir al inicio"
              className="group relative shrink-0 rounded-2xl focus-visible:ring-offset-0"
            >
              <img
                src="/logo.jpg"
                alt="Radio Conexión Latam"
                className={[
                  'rounded-2xl object-cover ring-1 ring-white/15 transition-all duration-500 group-hover:ring-brand-400/50',
                  scrolled ? 'h-10 w-10' : 'h-12 w-12',
                ].join(' ')}
              />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-brand-500 ring-2 ring-ink-950" />
            </button>

            <Link to="/" className="group flex flex-col whitespace-nowrap leading-none">
              <span className="font-display text-[17px] font-semibold tracking-tight text-white transition-colors group-hover:text-white sm:text-lg">
                Radio Conexión
              </span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.34em] text-brand-300/90">
                Latam
              </span>
            </Link>
          </div>

          {/* Navegación escritorio */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={[
                    'relative whitespace-nowrap rounded-full px-2.5 py-2 xl:px-3.5 text-[13px] font-medium transition-all duration-200',
                    active
                      ? 'bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'text-white/55 hover:bg-white/[0.04] hover:text-white',
                  ].join(' ')}
                >
                  {item.label}
                  <span
                    className={[
                      'absolute inset-x-3.5 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-brand-400 to-transparent transition-opacity duration-300',
                      active ? 'opacity-100' : 'opacity-0',
                    ].join(' ')}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Acciones */}
          <div className="flex items-center gap-2">
            <button type="button" onClick={listenLive} className="btn btn-primary btn-md hidden whitespace-nowrap sm:inline-flex">
              <Play className="h-3.5 w-3.5 fill-current" />
              Escuchar en vivo
            </button>

            {isAuth ? (
              <div className="hidden items-center gap-1.5 lg:flex">
                {isAdmin ? (
                  <Link
                    to={`${PANEL_BASE}/admin`}
                    title="Panel administrador"
                    className="btn btn-ghost btn-md !px-3"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span className="hidden text-[13px] xl:inline">Admin</span>
                  </Link>
                ) : null}
                <Link to={PANEL_BASE} title="Panel editorial" className="btn btn-outline btn-md">
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden text-[13px] xl:inline">Panel</span>
                </Link>
                <button type="button" onClick={handleLogout} title="Cerrar sesión" className="btn btn-ghost btn-md !px-2.5">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/80 transition-colors hover:border-white/25 hover:text-white lg:hidden"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil */}
      <div
        className={[
          'fixed inset-0 z-40 transition-[visibility] duration-500 lg:hidden',
          isMenuOpen ? 'visible' : 'pointer-events-none invisible',
        ].join(' ')}
        aria-hidden={!isMenuOpen}
      >
        <div
          onClick={() => setIsMenuOpen(false)}
          className={[
            'absolute inset-0 bg-ink-950/80 backdrop-blur-sm transition-opacity duration-300',
            isMenuOpen ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />
        <div
          className={[
            'absolute inset-x-0 top-0 max-h-[100dvh] overflow-y-auto border-b border-white/10 bg-ink-950 px-5 pb-8 pt-24 md:pt-36 transition-transform duration-500 ease-smooth',
            isMenuOpen ? 'translate-y-0' : '-translate-y-6 opacity-0',
          ].join(' ')}
        >
          <div className="mb-6 flex items-center gap-3">
            <LiveDot label="En vivo" size="sm" />
            <span className="text-[11px] text-white/55">Siempre conectados</span>
          </div>

          <nav className="flex flex-col divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {NAV_ITEMS.map((item, index) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between py-4 font-display text-2xl text-white/90 transition-colors hover:text-brand-300"
              >
                {item.label}
                <span className="text-[11px] font-sans font-semibold tracking-label text-white/55">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </Link>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              listenLive();
              setIsMenuOpen(false);
            }}
            className="btn btn-primary btn-lg mt-6 w-full"
          >
            <Play className="h-4 w-4 fill-current" />
            Escuchar en vivo
          </button>

          {isAuth ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to={PANEL_BASE} onClick={() => setIsMenuOpen(false)} className="btn btn-outline btn-md">
                <LayoutDashboard className="h-4 w-4" /> Panel
              </Link>
              {isAdmin ? (
                <Link to={`${PANEL_BASE}/admin`} onClick={() => setIsMenuOpen(false)} className="btn btn-outline btn-md">
                  <ShieldCheck className="h-4 w-4" /> Admin
                </Link>
              ) : (
                <button type="button" onClick={handleLogout} className="btn btn-outline btn-md">
                  <LogOut className="h-4 w-4" /> Salir
                </button>
              )}
              <button type="button" onClick={handleLogout} className="btn btn-ghost btn-md col-span-2">
                <LogOut className="h-4 w-4" /> Cerrar sesión
              </button>
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between border-t border-white/[0.06] pt-5">
            <span className="text-[11px] font-semibold uppercase tracking-label text-white/55">Redes oficiales</span>
            <div className="flex items-center gap-4">
              {SOCIAL_LINKS.map(({ name, url, Icon }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  className="text-white/60 transition-colors hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <p className="mt-6 flex items-center gap-1.5 text-[11px] text-white/55">
            <Sparkles className="h-3 w-3" /> Radio Conexión Latam · Cultura pop desde Latinoamérica
          </p>
        </div>
      </div>
    </header>
  );
}
