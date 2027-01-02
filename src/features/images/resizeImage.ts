const MAX_SIDE = 640;

/**
 * Rimpicciolisce l'immagine e la ricrea da zero: occupa poco spazio
 * e non conserva i dati nascosti della foto, come il luogo dello scatto.
 */
export async function resizeImage(file: File, maxSide = MAX_SIDE): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Questo file non è un'immagine leggibile. Usa JPG, PNG o WebP.");
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const webp = canvas.toDataURL("image/webp", 0.85);
  // Safari non crea WebP e risponderebbe con un PNG molto più pesante.
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85);
}
