/* The person's own photos: made smaller, kept only on this phone, apart from the data and out of the copy. The page
   shows them through two variables of the style sheet, so a redraw never carries the picture itself. */
import { render, toast } from './core.ts';

export type Frame = 'cover' | 'card';
export const isFrame = (v: unknown): v is Frame => v === 'cover' || v === 'card';
const key = (f: Frame) => `cadran:photo:${f}`;

export function photo(f: Frame): string | null {
  try { const v = localStorage.getItem(key(f)); return v?.startsWith('data:image/') ? v : null; } catch { return null; }
}
/** Puts the photos where the style sheet finds them. */
export function hang(): void {
  for (const f of ['cover', 'card'] as const) {
    const v = photo(f);
    if (v) document.documentElement.style.setProperty(`--${f}`, `url("${v}")`); else document.documentElement.style.removeProperty(`--${f}`);
    document.documentElement.classList.toggle(`has-${f}`, v !== null);
  }
}

function load(file: File): Promise<HTMLImageElement> {
  return new Promise((done, failed) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); done(img); };
    img.onerror = () => { URL.revokeObjectURL(url); failed(new Error('image')); };
    img.src = url;
  });
}
/** At most 1600 pixels on the long side: enough for a phone held either way, small enough for the room a page has. */
export async function setPhoto(f: Frame, file: File): Promise<void> {
  try {
    const img = await load(file), scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('canvas');
    pen.drawImage(img, 0, 0, canvas.width, canvas.height);
    localStorage.setItem(key(f), canvas.toDataURL('image/jpeg', 0.82));
    hang(); render(); toast('Poza e pusă.');
  } catch { toast('Poza nu a putut fi pusă. Încearcă alta sau una mai mică.'); }
}
export function dropPhoto(f: Frame): void {
  try { localStorage.removeItem(key(f)); } catch { /* it was never there */ }
  hang(); render();
}
export const photoActs: Record<string, (d: DOMStringMap) => void> = {
  'photo-drop'(d) { const f = d['frame']; if (isFrame(f)) { dropPhoto(f); toast('Poza e scoasă.'); } },
};
export const photoFiles: Record<string, (file: File) => Promise<void>> = {
  'photo-cover': (file) => setPhoto('cover', file),
  'photo-card': (file) => setPhoto('card', file),
};
