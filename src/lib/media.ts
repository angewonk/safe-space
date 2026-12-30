import heroCozyMorning from '../assets/images/hero_cozy_morning_1798623525441.jpg';
import authScrapbookFlatlay from '../assets/images/auth_scrapbook_flatlay_1798623526807.jpg';
import memoryCafeDate from '../assets/images/memory_cafe_date_1798623526510.jpg';
import memorySunsetPicnic from '../assets/images/memory_sunset_picnic_1798623527818.jpg';
import type { CustomImageSource, MemoryImageSource } from '../types';

export const ASSETS = {
  heroCozyMorning,
  authScrapbookFlatlay,
  memoryCafeDate,
  memorySunsetPicnic,
};

export const MEMORY_PRESETS: {
  id: Extract<MemoryImageSource, 'cafe_preset' | 'picnic_preset' | 'morning_preset'>;
  label: string;
  src: string;
}[] = [
  { id: 'morning_preset', label: 'Morning coffee', src: heroCozyMorning },
  { id: 'cafe_preset', label: 'Café date', src: memoryCafeDate },
  { id: 'picnic_preset', label: 'Sunset picnic', src: memorySunsetPicnic },
];

export function resolveMemoryImage(imageSource: MemoryImageSource, imageUrl: string): string {
  if (imageSource === 'cafe_preset') return memoryCafeDate;
  if (imageSource === 'picnic_preset') return memorySunsetPicnic;
  if (imageSource === 'morning_preset') return heroCozyMorning;
  return imageUrl;
}

export function resolveCustomImage(
  imageSource: CustomImageSource | undefined,
  imageUrl: string | undefined,
  fallback: string
): string {
  if (!imageSource || imageSource === 'default') return fallback;
  if (imageSource === 'cafe_preset') return memoryCafeDate;
  if (imageSource === 'picnic_preset') return memorySunsetPicnic;
  if (imageSource === 'morning_preset') return heroCozyMorning;
  return imageUrl || fallback;
}

export async function compressImageToDataUrl(file: File, maxDim = 720): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image. Please try another photo.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image compression is not available in this browser.');

    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.72;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 290000 && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 315000) {
      throw new Error('This photo is still too large after compression. Try a smaller image.');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
