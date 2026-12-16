import { chooseFile } from './file-input';

type Options = { maxWidth: number; maxHeight: number; quality: number };
export async function launchImageLibrary({ maxWidth, maxHeight, quality }: Options) {
  const f = await chooseFile('image/*');
  if (!f) return { didCancel: true };
  try {
    const img = await createImageBitmap(f);
    const k = Math.min(1, maxWidth / img.width, maxHeight / img.height);
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return { assets: [{ type: 'image/jpeg', base64: c.toDataURL('image/jpeg', quality).split(',')[1] }] };
  } catch { return { errorCode: 'others' }; }
}
