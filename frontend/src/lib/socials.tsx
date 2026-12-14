import type { ComponentType } from 'react';
import { FaFacebookF, FaInstagram, FaSpotify, FaYoutube } from 'react-icons/fa';
import { FaTiktok, FaXTwitter } from 'react-icons/fa6';

export interface SocialLink {
  name: string;
  url: string;
  Icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
}

/** Redes oficiales de la emisora (fuente única de verdad). */
export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'YouTube',
    url: 'https://www.youtube.com/channel/UCCVlwnb2MW6nnhGVYr7vHVg',
    Icon: FaYoutube,
    color: '#FF0000',
  },
  {
    name: 'TikTok',
    url: 'https://www.tiktok.com/@radioconexion_latam',
    Icon: FaTiktok,
    color: '#FFFFFF',
  },
  {
    name: 'Spotify',
    url: 'https://open.spotify.com/show/2QIEylnlbAahByrVqbwjhx',
    Icon: FaSpotify,
    color: '#1DB954',
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/radioconexionLATAM',
    Icon: FaFacebookF,
    color: '#1877F2',
  },
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/radioconexion_latam/',
    Icon: FaInstagram,
    color: '#E1306C',
  },
  {
    name: 'X',
    url: 'https://x.com/RConexion_LATAM',
    Icon: FaXTwitter,
    color: '#FFFFFF',
  },
];

/** Evento global para pedir reproducción desde cualquier parte del sitio. */
export const PLAY_EVENT = 'rc:play';

export function requestPlay() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PLAY_EVENT));
  }
}
