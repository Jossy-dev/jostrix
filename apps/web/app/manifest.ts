import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'JoStrix',
    short_name: 'JoStrix',
    start_url: '/',
    display: 'browser',
    background_color: '#101113',
    theme_color: '#101113',
    icons: [192, 512].map((size) => ({
      src: '/mark-' + size + '.png',
      sizes: size + 'x' + size,
      type: 'image/png',
    })),
  };
}
