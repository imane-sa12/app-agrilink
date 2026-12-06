export const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
export const TAILLE_MAX = 5 * 1024 * 1024; // identique à la limite du Backend (5 Mo)

/** Réduit une photo (max 1600 px, JPEG 80 %) avant l'envoi — connexion rurale limitée (cahier §20). */
export async function compresser(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const ratio = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (ratio === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * ratio);
    canvas.height = Math.round(bmp.height * ratio);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

/** Retourne un message d'erreur en arabe si le fichier est invalide, sinon ''. */
export function verifierImage(f: File): string {
  if (!TYPES_IMAGE.includes(f.type)) return `«${f.name}» ليس بصيغة JPEG أو PNG أو WEBP.`;
  return '';
}
