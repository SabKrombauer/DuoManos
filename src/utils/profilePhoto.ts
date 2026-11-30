const PROFILE_PHOTO_RE =
  /^(https:\/\/[^\s]+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

export const MAX_PROFILE_PHOTO_LENGTH = 65536;

export function sanitizeProfilePhoto(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > MAX_PROFILE_PHOTO_LENGTH) return undefined;
  if (!PROFILE_PHOTO_RE.test(trimmed)) return undefined;
  return trimmed;
}

function drawSquareAvatar(img: HTMLImageElement, size: number, quality: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D indisponível neste navegador.');
  }

  const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - minSide) / 2));
  const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - minSide) / 2));

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  return canvas.toDataURL('image/jpeg', quality);
}

export async function resizeImageFileToAvatarDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('A imagem deve ter no máximo 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível abrir a imagem selecionada.'));
      el.src = objectUrl;
    });

    let dataUrl = drawSquareAvatar(img, 160, 0.82);
    if (dataUrl.length > MAX_PROFILE_PHOTO_LENGTH) {
      dataUrl = drawSquareAvatar(img, 128, 0.65);
    }
    const clean = sanitizeProfilePhoto(dataUrl);
    if (!clean) {
      throw new Error('Não foi possível processar esta imagem. Tente outra foto menor.');
    }
    return clean;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
