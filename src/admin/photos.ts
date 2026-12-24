import { api } from '../lib/api';
const MAX = 1600;
/** Resizes a phone photo in the browser (long edge 1600px, JPEG) before upload, keeping its orientation. */
export async function resize(file: File): Promise<Blob> {
  let bmp: ImageBitmap | HTMLImageElement;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    bmp = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
  }
  const w = bmp.width, h = bmp.height, k = Math.min(1, MAX / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('resize'))), 'image/jpeg', 0.85));
}
export async function upload(file: File) {
  const blob = await resize(file);
  return api<{ key: string; url: string }>('/api/admin/photos', { raw: blob, type: 'image/jpeg' });
}
