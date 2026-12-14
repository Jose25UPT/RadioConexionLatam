import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PANEL_BASE } from './secureRoute';
import { API_BASE } from '../lib/api';
import { decodeJwt } from './auth';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get('expired') === '1';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('username', username.trim());
      form.append('password', password);
      const res = await fetch(`${API_BASE}/api/auth/login`, { method: 'POST', body: form });
      if (!res.ok) throw new Error('Credenciales inválidas');
      const data = await res.json();
      localStorage.setItem('auth_token', data.access_token);

      let role: string | null =
        data.role ||
        data.rol ||
        data.user?.role ||
        data.user?.rol ||
        (Array.isArray(data.roles) ? data.roles[0] : null) ||
        (Array.isArray(data.scopes) ? data.scopes[0] : null) ||
        null;

      if (!role && data.access_token) {
        const payload = decodeJwt(data.access_token) || {};
        role =
          payload.role ||
          payload.rol ||
          (Array.isArray(payload.roles) ? payload.roles[0] : null) ||
          (payload.is_admin ? 'ADMIN' : null);
      }
      if (!role) {
        try {
          const meRes = await fetch(`${API_BASE}/api/auth/me`, {
            headers: { Authorization: `Bearer ${data.access_token}` },
          });
          if (meRes.ok) {
            const me = await meRes.json();
            role = me.role || me.rol || me.user?.role || me.user?.rol || null;
          }
        } catch {
          /* no-op */
        }
      }
      if (!role && username.toLowerCase() === 'admin') role = 'ADMIN';
      if (role) {
        try {
          localStorage.setItem('user_role', String(role).toUpperCase());
        } catch {
          /* no-op */
        }
      }

      navigate(PANEL_BASE);
    } catch (err: any) {
      setError(err.message || 'Error de autenticación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ink-950 lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca */}
      <div className="relative hidden overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 -z-10">
          <img src="/portada1.png" alt="" aria-hidden="true" className="h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-br from-ink-950/95 via-ink-950/85 to-ink-950/95" />
          <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_20%_15%,rgba(236,45,92,0.22),transparent_60%)]" />
          <div className="grain absolute inset-0" />
        </div>

        <Link to="/" className="inline-flex items-center gap-3">
          <img src="/logo.jpg" alt="Radio Conexión Latam" className="h-11 w-11 rounded-2xl object-cover ring-1 ring-white/15" />
          <div className="leading-none">
            <p className="font-display text-lg font-semibold text-white">Radio Conexión</p>
            <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.34em] text-brand-300">Latam</p>
          </div>
        </Link>

        <div className="max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-gold-300" />
            <span className="text-[10px] font-semibold uppercase tracking-label text-white/55">Área restringida</span>
          </span>
          <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.1] text-white">
            El control de la señal, <span className="text-gradient-brand italic">en tus manos.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/45">
            Publica noticias, gestiona notas y administra el contenido que conecta a toda Latinoamérica.
          </p>
        </div>

        <p className="text-[11px] text-white/25">
          © {new Date().getFullYear()} Radio Conexión Latam · Uso interno
        </p>
      </div>

      {/* Formulario */}
      <div className="relative flex items-center justify-center px-5 py-14">
        <div className="pointer-events-none absolute left-1/2 top-1/4 h-80 w-80 -translate-x-1/2 glow-brand opacity-30 blur-3xl" />

        <div className="relative w-full max-w-sm">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-[12px] font-medium text-white/40 transition-colors hover:text-white lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al sitio
          </Link>

          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-brand-300">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-white">Acceso al panel</h1>
            <p className="mt-2 text-[13px] text-white/40">Ingresa con tus credenciales editoriales.</p>
          </div>

          {sessionExpired ? (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-gold-300/25 bg-gold-500/[0.08] p-4 text-[12px] leading-relaxed text-gold-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              <span>Tu sesión ha expirado. Inicia sesión nuevamente para continuar.</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="usuario" className="mb-2 block text-[11px] font-semibold uppercase tracking-label text-white/40">
                Usuario o email
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" />
                <input
                  id="usuario"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="tu_usuario"
                  className="field pl-11"
                />
              </div>
            </div>

            <div>
              <label htmlFor="clave" className="mb-2 block text-[11px] font-semibold uppercase tracking-label text-white/40">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" />
                <input
                  id="clave"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="field pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-white/30 transition-colors hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <div className="rounded-2xl border border-brand-400/30 bg-brand-500/10 p-3.5 text-[12px] text-brand-200">
                {error}
              </div>
            ) : null}

            <button disabled={loading} type="submit" className="btn btn-primary btn-lg w-full">
              <LogIn className="h-4 w-4" />
              {loading ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>

          <p className="mt-8 text-center text-[11px] text-white/25">
            Acceso monitoreado · Radio Conexión Latam
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
