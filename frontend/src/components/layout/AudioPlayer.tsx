import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PLAY_EVENT } from '../../lib/socials';
import { copyText } from '../../lib/format';
import Equalizer from '../ui/Equalizer';

interface AudioPlayerProps {
  onToggleVisibility?: () => void;
}

// Instancia global del audio para que persista entre componentes
let globalAudio: HTMLAudioElement | null = null;

const STREAM_URL = 'https://a13.asurahosting.com/listen/radio_conexi%C3%B3n_latam/radio.mp3';

export default function AudioPlayer({ onToggleVisibility }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'error'>('idle');
  const [volume, setVolume] = useState(0.7);
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentShow, setCurrentShow] = useState('Conexión Musical en Vivo');
  const [currentSong, setCurrentSong] = useState('Siempre conectados');
  const [shareCopied, setShareCopied] = useState(false);
  const [manualCollapsed, setManualCollapsed] = useState(false);

  const metadataUrl: string | null = null;

  const syncPlayingState = () => {
    if (globalAudio) {
      setIsPlaying(!globalAudio.paused && !globalAudio.ended);
    }
  };

  // Inicializar audio global
  useEffect(() => {
    if (!globalAudio) {
      globalAudio = new Audio();
      globalAudio.crossOrigin = 'anonymous';
      globalAudio.preload = 'none';
      globalAudio.src = STREAM_URL + `?nocache=${Date.now()}`;
      globalAudio.volume = volume;

      globalAudio.addEventListener('play', () => setIsPlaying(true));
      globalAudio.addEventListener('pause', () => setIsPlaying(false));
      globalAudio.addEventListener('ended', () => setIsPlaying(false));
      globalAudio.addEventListener('error', (e: Event) => {
        console.error('Audio error:', e);
        setIsPlaying(false);
      });
      globalAudio.addEventListener('loadstart', syncPlayingState);
      globalAudio.addEventListener('canplay', syncPlayingState);
    }
  }, []);

  // Padding inferior global según visibilidad efectiva
  useEffect(() => {
    const body = document.body;
    const visible = !manualCollapsed && !isExpanded;
    if (visible) {
      body.classList.add('player-visible');
    } else {
      body.classList.remove('player-visible');
    }
    return () => {
      body.classList.remove('player-visible');
    };
  }, [manualCollapsed, isExpanded]);

  useEffect(() => {
    syncPlayingState();
  }, []);

  useEffect(() => {
    if (globalAudio) {
      globalAudio.volume = volume;
      globalAudio.muted = isMuted;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    if (metadataUrl) {
      eventSource = new EventSource(metadataUrl);
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.streamTitle) setCurrentShow(String(data.streamTitle).replace(/_/g, ' ').trim());
          if (data.artist && data.title) setCurrentSong(`${data.artist} - ${data.title}`);
          else if (data.title) setCurrentSong(data.title);
        } catch (error) {
          console.log('Error parsing metadata:', error);
        }
      };
      eventSource.onerror = () => eventSource?.close();
    }
    return () => {
      eventSource?.close();
    };
  }, []);

  const togglePlay = async () => {
    if (!globalAudio) return;
    try {
      if (globalAudio.paused) {
        setStatus('connecting');
        globalAudio.load();
        await globalAudio.play();
        setIsPlaying(true);
        setStatus('idle');
      } else {
        globalAudio.pause();
        setIsPlaying(false);
        setStatus('idle');
      }
    } catch (error) {
      // Pausar mientras conecta cancela la petición: no es un fallo de la señal.
      if ((error as DOMException)?.name === 'AbortError') return;
      console.error('Error toggling audio:', error);
      setIsPlaying(false);
      setStatus('error');
    }
  };

  // Permite iniciar la reproducción desde el header, el hero o el footer.
  const togglePlayRef = useRef(togglePlay);
  togglePlayRef.current = togglePlay;
  useEffect(() => {
    const handlePlayRequest = () => {
      if (!globalAudio || globalAudio.paused) togglePlayRef.current();
    };
    window.addEventListener(PLAY_EVENT, handlePlayRequest);
    return () => window.removeEventListener(PLAY_EVENT, handlePlayRequest);
  }, []);

  // La onda del hero se agita mientras suena la radio.
  useEffect(() => {
    document.body.classList.toggle('rc-playing', isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpanded]);

  const statusText =
    status === 'error'
      ? 'Sin señal. Pulsa para reintentar'
      : status === 'connecting'
        ? 'Conectando…'
        : isPlaying
          ? currentSong
          : 'Listo para conectar';

  const toggleMute = () => setIsMuted((v) => !v);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(parseFloat(e.target.value));
  };

  const handleShare = async () => {
    const ok = await copyText('https://www.radioconexionlatam.net.pe/');
    if (ok) {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 3000);
    }
  };

  const collapsed = manualCollapsed;
  const closeExpanded = () => setIsExpanded(false);
  const openExpanded = () => setIsExpanded(true);
  const collapseBar = () => {
    setManualCollapsed(true);
    onToggleVisibility?.();
  };
  const restoreBar = () => {
    setManualCollapsed(false);
    onToggleVisibility?.();
  };

  return (
    <>
      {/* Barra inferior fija */}
      <div
        className={[
          'fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-gradient-to-r from-purple-950/95 via-fuchsia-900/90 to-pink-900/90 backdrop-blur-2xl transition-transform duration-500 ease-smooth',
          collapsed ? 'translate-y-full' : 'translate-y-0',
        ].join(' ')}
        style={{ bottom: 0 }}
      >
        <div className="absolute inset-x-0 -top-px h-px bg-brand-line" />

        <div className="player-bar mx-auto flex h-[76px] max-w-[1440px] items-center gap-3 px-3 sm:gap-5 sm:px-6 lg:px-8">
          {/* Ahora suena */}
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:max-w-[320px]">
            <div className="relative shrink-0">
              <img
                src="/logo.jpg"
                alt="Radio Conexión Latam"
                className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/20 sm:h-12 sm:w-12"
              />
              {isPlaying ? (
                <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-brand-500 ring-2 ring-ink-950">
                  <span className="absolute inset-0 animate-ping rounded-full bg-brand-500 opacity-70" />
                </span>
              ) : null}
            </div>

            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-white">Radio Conexión Latam</p>
              <p role="status" className="truncate text-[11px] text-white/60 sm:text-xs">{statusText}</p>
            </div>
          </div>

          {/* Controles */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden md:block">
              <Equalizer playing={isPlaying} bars={10} className={isPlaying ? '' : 'opacity-40'} />
            </div>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pausar radio' : 'Reproducir radio'}
              className="group relative flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-white shadow-[0_12px_30px_-10px_rgba(236,45,92,0.9)] transition-all duration-300 hover:scale-105 hover:bg-brand-400 sm:h-12 sm:w-12"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>

            <div className="hidden items-center gap-1 md:flex">
              <button
                type="button"
                onClick={openExpanded}
                title="Vista ampliada"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={collapseBar}
                title="Ocultar barra"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Volumen / estado */}
          <div className="flex flex-1 items-center justify-end gap-4">
            <span className="hidden items-center gap-2 text-[11px] font-semibold uppercase tracking-label text-white/55 lg:inline-flex">
              <span className={['h-1.5 w-1.5 rounded-full', isPlaying ? 'bg-brand-400 animate-pulse' : 'bg-white/25'].join(' ')} />
              {isPlaying ? 'En vivo' : 'En pausa'}
            </span>

            <div className="hidden items-center gap-2.5 lg:flex">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
                className="text-white/60 transition-colors hover:text-white"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <div className="relative w-24">
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-400 to-gold-300"
                    style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                  />
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={handleVolumeChange}
                  aria-label="Volumen"
                  className="range-slider absolute inset-0 h-full w-full !bg-transparent"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:text-white lg:hidden"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={collapseBar}
              title="Ocultar barra"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:text-white md:hidden"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Pestaña para recuperar la barra */}
      {collapsed ? (
        <button
          type="button"
          onClick={restoreBar}
          className="fixed bottom-0 right-4 z-50 flex items-center gap-2 rounded-t-2xl border border-b-0 border-white/10 bg-ink-900/95 px-4 py-2.5 text-xs font-semibold text-white/80 shadow-lg backdrop-blur-xl transition-colors hover:text-white sm:right-6"
        >
          <ChevronUp className="h-3.5 w-3.5" />
          Radio
          <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
        </button>
      ) : null}

      {/* Vista ampliada */}
      {isExpanded ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-950/85 backdrop-blur-md" onClick={closeExpanded} />

          <div className="relative w-full max-w-sm overflow-hidden rounded-[32px] border border-white/10 bg-ink-900 shadow-lift">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 glow-brand opacity-70 blur-2xl" />

            <div className="relative flex items-center justify-between px-6 pt-5">
              <span className="eyebrow text-white/55">Reproductor</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={closeExpanded}
                  title="Cerrar vista ampliada"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <Minimize2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeExpanded();
                    collapseBar();
                  }}
                  title="Ocultar barra"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative px-6 pb-7 pt-4">
              <div className="relative mx-auto mb-6 aspect-square w-full max-w-[220px]">
                <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-brand-500/40 via-brand-700/30 to-gold-500/20 blur-2xl" />
                <img
                  src="/logo.jpg"
                  alt="Radio Conexión Latam"
                  className="relative h-full w-full rounded-[28px] object-cover ring-1 ring-white/15"
                />
                {isPlaying ? (
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink-950/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-label text-white/85 backdrop-blur">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" /> En vivo
                  </span>
                ) : null}
              </div>

              <div className="text-center">
                <h3 className="font-display text-xl font-semibold text-white">{currentShow}</h3>
                <p className="mt-1 text-sm text-white/60">{currentSong}</p>
              </div>

              <div className="mt-5 flex justify-center">
                <Equalizer playing={isPlaying} bars={24} className={['h-9', isPlaying ? '' : 'opacity-40'].join(' ')} />
              </div>

              <div className="mt-6 flex items-center justify-center gap-5">
                <span className="w-8" />
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink-950 shadow-xl transition-transform duration-300 hover:scale-105"
                >
                  {isPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="ml-0.5 h-6 w-6 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  title="Copiar enlace del sitio"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 min-h-[16px] text-center text-[11px] text-white/60">
                {shareCopied ? 'Enlace copiado al portapapeles' : ''}
              </p>

              <div className="mt-5 flex items-center gap-3 border-t border-white/[0.07] pt-5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
                  className="text-white/60 transition-colors hover:text-white"
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <div className="relative flex-1">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-400 to-gold-300"
                      style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volume}
                    onChange={handleVolumeChange}
                    aria-label="Volumen"
                    className="range-slider absolute inset-0 h-full w-full !bg-transparent"
                  />
                </div>
                <span className="w-8 text-right text-[11px] tabular-nums text-white/55">
                  {Math.round(volume * 100)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
