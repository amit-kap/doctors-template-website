/**
 * Photos: the full-size originals live in src/assets/photos/ and are named in site.config.ts → images.
 * The build makes the WebP sizes each screen needs; the originals themselves are never served.
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { site } from './site.config';

const files = import.meta.glob<ImageMetadata>('./assets/photos/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });

/** Widths a phone, tablet or desktop screen can ask for; a photo is never made larger than its original. */
const WIDTHS = [192, 360, 480, 640, 800, 960, 1280];

/** The original behind a name in site.config.ts → images. */
export function photo(name: string): ImageMetadata | undefined {
  const file = site.images[name];
  if (!file) return undefined;
  const found = files[`./assets/photos/${file}`];
  if (!found) throw new Error(`site.config.ts images.${name}: src/assets/photos/${file} does not exist`);
  return found;
}

/** WebP sizes of a photo. A small original gets light compression: screens already stretch it. */
export function webp(src: ImageMetadata) {
  const max = Math.min(src.width, 1280);
  const widths = [...WIDTHS.filter((w) => w < max), max];
  return getImage({ src, width: max, widths, format: 'webp', quality: src.width < 600 ? 92 : 80 });
}

/** One JPEG, for link previews: not every app shows WebP. */
export const jpeg = (src: ImageMetadata) => getImage({ src, width: Math.min(src.width, 1200), format: 'jpeg', quality: 85 });
