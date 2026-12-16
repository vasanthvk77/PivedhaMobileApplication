/** Opens the browser's file chooser. Null = closed without choosing. */
export const chooseFile = (accept: string) => new Promise<File | null>(resolve => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.onchange = () => resolve(input.files?.[0] || null);
  input.oncancel = () => resolve(null);
  input.click();
});
export const dataUrl = (b: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result));
  r.onerror = () => reject(new Error('The file could not be read. Please choose it again.'));
  r.readAsDataURL(b);
});
