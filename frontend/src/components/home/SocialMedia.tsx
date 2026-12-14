import { ExternalLink, Facebook, Instagram, Music2, Play } from 'lucide-react';
import DeviceFrame from './DeviceFrame';
import SectionHeading from '../ui/SectionHeading';
import { SOCIAL_LINKS } from '../../lib/socials';

const FB_URL = 'https://www.facebook.com/radioconexionLATAM';
const IG_URL = 'https://www.instagram.com/radioconexion_latam/';
const SPOTIFY_SHOW = '2QIEylnlbAahByrVqbwjhx';

const fbPluginSrc =
  `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(FB_URL)}` +
  `&tabs=timeline&width=330&height=520&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=true`;

const spotifyEmbed = (import.meta as any).env?.VITE_SPOTIFY_EMBED || `https://open.spotify.com/embed/show/${SPOTIFY_SHOW}`;

const REDES = [
  { name: 'YouTube', url: SOCIAL_LINKS[0].url },
  { name: 'TikTok', url: SOCIAL_LINKS[1].url },
  { name: 'Facebook', url: SOCIAL_LINKS[3].url },
  { name: 'Instagram', url: SOCIAL_LINKS[4].url },
  { name: 'X', url: SOCIAL_LINKS[5].url },
];

function PhoneHeader({
  icon,
  name,
  handle,
  url,
}: {
  icon: React.ReactNode;
  name: string;
  handle: string;
  url: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-white/70">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-white">{name}</p>
          <p className="truncate text-[10px] text-white/35">{handle}</p>
        </div>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Abrir ${name}`}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

export default function SocialMedia() {
  return (
    <section id="redes" className="relative scroll-mt-header overflow-hidden border-t border-white/[0.06] bg-ink-950 py-20 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[700px] -translate-x-1/2 glow-brand opacity-25 blur-3xl" />

      <div className="container-page relative">
        <SectionHeading
          align="center"
          eyebrow="Comunidad"
          title={
            <>
              Síguenos <span className="text-gradient-brand italic">donde estés</span>
            </>
          }
          description="Contenido exclusivo, detrás de cámaras y nuestra programación en todas tus plataformas."
        />

        <div className="mt-14 grid gap-10 sm:gap-8 lg:grid-cols-3">
          {/* Facebook */}
          <div className="animate-fade-up">
            <DeviceFrame>
              <PhoneHeader
                icon={<Facebook className="h-4 w-4" />}
                name="Facebook"
                handle="@radioconexionLATAM"
                url={FB_URL}
              />
              <div className="px-3 pb-4 pt-3">
                <div className="overflow-hidden rounded-2xl bg-white/[0.02] ring-1 ring-white/[0.06]">
                  <iframe
                    title="Facebook de Radio Conexión Latam"
                    src={fbPluginSrc}
                    width="100%"
                    height="470"
                    style={{ border: 'none', overflow: 'hidden' }}
                    scrolling="no"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    loading="lazy"
                    className="block w-full"
                  />
                </div>
                <p className="mt-3 px-1 text-[10px] leading-relaxed text-white/30">
                  Noticias y transmisiones en directo desde nuestra página oficial.
                </p>
              </div>
            </DeviceFrame>
          </div>

          {/* Instagram */}
          <div className="animate-fade-up [animation-delay:100ms]">
            <DeviceFrame>
              <PhoneHeader
                icon={<Instagram className="h-4 w-4" />}
                name="Instagram"
                handle="@radioconexion_latam"
                url={IG_URL}
              />
              <div className="px-4 pb-5 pt-5">
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-gradient-to-tr from-gold-500 via-brand-500 to-brand-400 p-[2px]">
                    <img
                      src="/logo.jpg"
                      alt="Radio Conexión Latam en Instagram"
                      className="h-16 w-16 rounded-full border-2 border-ink-950 object-cover"
                    />
                  </div>
                  <dl className="grid flex-1 grid-cols-3 text-center">
                    {[
                      { k: 'Posts', v: '248' },
                      { k: 'Seguidores', v: '32.8K' },
                      { k: 'Seguidos', v: '312' },
                    ].map((s) => (
                      <div key={s.k}>
                        <dt className="text-[9px] uppercase tracking-wide text-white/30">{s.k}</dt>
                        <dd className="text-[13px] font-semibold text-white">{s.v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-4">
                  <p className="text-[12px] font-semibold text-white">Radio Conexión Latam</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                    Cultura pop, música y comunidad. Historias que conectan a toda Latinoamérica. 🎙️
                  </p>
                </div>

                <a
                  href={IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-500 to-brand-400 py-2.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Instagram className="h-3.5 w-3.5" /> Seguir en Instagram
                </a>

                <div className="mt-4 grid grid-cols-3 gap-1.5">
                  {[
                    'from-brand-500/70 to-brand-700/40',
                    'from-gold-400/60 to-gold-700/30',
                    'from-ink-600/70 to-ink-800/40',
                    'from-brand-400/40 to-gold-500/30',
                    'from-gold-300/50 to-brand-600/30',
                    'from-ink-500/60 to-brand-800/30',
                    'from-brand-600/50 to-ink-800/40',
                    'from-gold-500/40 to-ink-700/40',
                    'from-ink-600/60 to-gold-700/30',
                  ].map((tone, i) => (
                    <a
                      key={i}
                      href={IG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Ver publicación en Instagram"
                      className={`group relative flex aspect-square items-center justify-center overflow-hidden rounded-md bg-gradient-to-br ${tone}`}
                    >
                      <Music2 className="h-4 w-4 text-white/50 transition-transform duration-300 group-hover:scale-110" />
                      <span className="absolute inset-0 bg-ink-950/0 transition-colors group-hover:bg-ink-950/20" />
                    </a>
                  ))}
                </div>
              </div>
            </DeviceFrame>
          </div>

          {/* Spotify */}
          <div className="animate-fade-up [animation-delay:200ms]">
            <DeviceFrame>
              <PhoneHeader
                icon={<Music2 className="h-4 w-4" />}
                name="Spotify"
                handle="Radio Conexión Latam"
                url={`https://open.spotify.com/show/${SPOTIFY_SHOW}`}
              />
              <div className="px-3 pb-5 pt-3">
                <div className="overflow-hidden rounded-2xl ring-1 ring-white/[0.06]">
                  <iframe
                    title="Podcast de Radio Conexión Latam en Spotify"
                    src={spotifyEmbed}
                    width="100%"
                    height="352"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="block w-full"
                  />
                </div>
                <div className="mt-3 space-y-2">
                  {['Conexión Musical', 'Historias de la escena', 'Entrevistas'].map((label) => (
                    <a
                      key={label}
                      href={`https://open.spotify.com/show/${SPOTIFY_SHOW}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 transition-colors hover:border-white/15 hover:bg-white/[0.05]"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500/15 text-brand-300">
                        <Play className="h-3 w-3 fill-current" />
                      </span>
                      <span className="flex-1 truncate text-[11px] text-white/60 group-hover:text-white">
                        {label}
                      </span>
                      <ExternalLink className="h-3 w-3 text-white/25" />
                    </a>
                  ))}
                </div>
              </div>
            </DeviceFrame>
          </div>
        </div>

        {/* Otras redes */}
        <div className="mt-14 flex flex-wrap items-center justify-center gap-2">
          {REDES.map((r) => (
            <a
              key={r.name}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-[11px] font-medium text-white/45 transition-all duration-300 hover:border-white/25 hover:text-white"
            >
              {r.name}
              <ExternalLink className="h-2.5 w-2.5 opacity-0 transition-opacity group-hover:opacity-60" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
