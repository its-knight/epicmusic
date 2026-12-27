export interface CoverPreset {
  id: string;
  labelEn: string;
  labelFa: string;
  gradient: string;
  accent: string;
}

export const PLAYLIST_COVER_PRESETS: CoverPreset[] = [
  {
    id: 'liquid-aurora',
    labelEn: 'Aurora Glass',
    labelFa: 'شفق شیشه‌ای',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 45%, #3b1d5e 100%)',
    accent: '#7dd3fc',
  },
  {
    id: 'sunset-amber',
    labelEn: 'Warm Sunset',
    labelFa: 'غروب گرم',
    gradient: 'linear-gradient(135deg, #1f1310 0%, #7c2d12 52%, #c26d1f 100%)',
    accent: '#fbbf24',
  },
  {
    id: 'matrix-pulse',
    labelEn: 'Matrix Code',
    labelFa: 'کد ماتریکس',
    gradient: 'linear-gradient(135deg, #020804 0%, #052e16 55%, #065f26 100%)',
    accent: '#00ff41',
  },
  {
    id: 'cyber-neon',
    labelEn: 'Cyber Pulse',
    labelFa: 'سایبرپانک',
    gradient: 'linear-gradient(135deg, #140524 0%, #3b0764 42%, #9d174d 78%, #0e7490 100%)',
    accent: '#00f0ff',
  },
  {
    id: 'deep-ocean',
    labelEn: 'Midnight Sea',
    labelFa: 'اقیانوس شب',
    gradient: 'linear-gradient(135deg, #071019 0%, #0c4a6e 60%, #155e75 100%)',
    accent: '#38bdf8',
  },
  {
    id: 'velvet-rose',
    labelEn: 'Velvet Rose',
    labelFa: 'رز مخملی',
    gradient: 'linear-gradient(135deg, #180b18 0%, #4a1433 55%, #881337 100%)',
    accent: '#f472b6',
  },
];

export function getCoverPreset(id?: string): CoverPreset | undefined {
  if (!id) return undefined;
  return PLAYLIST_COVER_PRESETS.find((p) => p.id === id);
}

/**
 * Compresses an uploaded image file to a 320x320 square JPEG Data URL
 * so custom playlist covers persist smoothly in localStorage without hitting quota.
 */
export function imageFileToDataUrl(file: File, maxSize = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('INVALID_IMAGE'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_UNAVAILABLE'));
          return;
        }
        // Center-crop to square
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
