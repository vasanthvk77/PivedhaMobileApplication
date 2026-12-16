const P = 'pivedha:';
export const read = (k: string) => localStorage.getItem(P + k);
export const write = (k: string, v: string) => localStorage.setItem(P + k, v);
export const drop = (k: string) => localStorage.removeItem(P + k);
export const dropAll = () => Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => localStorage.removeItem(k));
