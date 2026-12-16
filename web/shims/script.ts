const loading: Record<string, Promise<void> | undefined> = {};
export const loadScript = (src: string) => (loading[src] ??= new Promise<void>((resolve, reject) => {
  const el = document.createElement('script');
  el.src = src;
  el.onload = () => resolve();
  el.onerror = () => { loading[src] = undefined; el.remove(); reject(new Error('Could not load. Check your internet connection and try again.')); };
  document.head.append(el);
}));
