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
    <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-600">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-stone-900">{name}</p>
          <p className="truncate text-[10px] text-stone-400">{handle}</p>
        </div>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Abrir ${name}`}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-stone-100 hover:text-stone-700"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

export default function SocialMedia() {
  return (
    <section id="redes" className="relative scroll-mt-header overflow-hidden bg-white py-20 sm:py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-[700px] -translate-x-1/2 rounded-full bg-fuchsia-200/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-amber-200/25 blur-3xl" />

      <div className="container-page relative">
        <SectionHeading
          align="center"
          eyebrow="Comunidad"
          title={
            <>
              Síguenos{' '}
              <span className="bg-gradient-to-r from-fuchsia-600 via-purple-600 to-amber-500 bg-clip-text italic text-transparent">
                donde estés
              </span>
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
                <div className="overflow-hidden rounded-2xl bg-stone-50 ring-1 ring-stone-200">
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
                <p className="mt-3 px-1 text-[10px] leading-relaxed text-stone-400">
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
                  <div className="rounded-full bg-gradient-to-tr from-amber-400 via-fuchsia-500 to-purple-600 p-[2px]">
                    <img
                      src="/logo.jpg"
                      alt="Radio Conexión Latam en Instagram"
                      className="h-16 w-16 rounded-full border-2 border-white object-cover"
                    />
                  </div>
                  <dl className="grid flex-1 grid-cols-3 text-center">
                    {[
                      { k: 'Posts', v: '248' },
                      { k: 'Seguidores', v: '32.8K' },
                      { k: 'Seguidos', v: '312' },
                    ].map((s) => (
                      <div key={s.k}>
                        <dt className="text-[9px] uppercase tracking-wide text-stone-400">{s.k}</dt>
                        <dd className="text-[13px] font-semibold text-stone-900">{s.v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-4">
                  <p className="text-[12px] font-semibold text-stone-900">Radio Conexión Latam</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
                    Cultura pop, música y comunidad. Historias que conectan a toda Latinoamérica. 🎙️
                  </p>
                </div>

                <a
                  href={IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 py-2.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Instagram className="h-3.5 w-3.5" /> Seguir en Instagram
                </a>

                <div className="mt-4 grid grid-cols-3 gap-1.5">
                  {[
                    'from-fuchsia-500/80 to-pink-500/50',
                    'from-amber-400/80 to-orange-500/40',
                    'from-purple-600/70 to-fuchsia-700/40',
                    'from-pink-400/60 to-amber-400/40',
                    'from-amber-300/70 to-fuchsia-500/40',
                    'from-fuchsia-600/60 to-purple-800/40',
                    'from-purple-500/60 to-pink-600/40',
                    'from-amber-500/50 to-orange-700/40',
                    'from-fuchsia-700/50 to-amber-600/30',
                  ].map((tone, i) => (
                    <a
                      key={i}
                      href={IG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Ver publicación en Instagram"
                      className={`group relative flex aspect-square items-center justify-center overflow-hidden rounded-md bg-gradient-to-br ${tone}`}
                    >
                      <Music2 className="h-4 w-4 text-white/70 transition-transform duration-300 group-hover:scale-110" />
                      <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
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
                <div className="overflow-hidden rounded-2xl ring-1 ring-stone-200">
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
                      className="group flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5 transition-colors hover:border-amber-200 hover:bg-amber-50/60"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-fuchsia-50 text-fuchsia-600">
                        <Play className="h-3 w-3 fill-current" />
                      </span>
                      <span className="flex-1 truncate text-[11px] text-stone-600 group-hover:text-stone-900">
                        {label}
                      </span>
                      <ExternalLink className="h-3 w-3 text-stone-300" />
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
              className="group inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-4 py-2 text-[11px] font-medium text-stone-500 transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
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
