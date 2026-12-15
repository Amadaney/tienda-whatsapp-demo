import type { ImageMetadata } from 'astro';

// Carga todas las fotos de src/assets/photos para que Astro las optimice
// (las convierte a WebP y genera tamaños distintos al hacer el build).
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.jpg', {
  eager: true,
});

export function photo(name: string): ImageMetadata {
  const file = files[`../assets/photos/${name}.jpg`];
  if (!file) throw new Error(`No existe la foto "${name}" en src/assets/photos`);
  return file.default;
}
