import { API_URL } from '../config';
import { classNo } from './format';

/** Same names as the website's Components/DefaultCover.jsx: /cover-image/Physics__10th.png */
const ALIASES: Record<string, string[]> = {
  math: ['Maths', 'Mathematics'], maths: ['Maths', 'Mathematics'], mathematics: ['Maths', 'Mathematics'],
  bio: ['Biology'], cs: ['ComputerScience', 'Computer_Science'], computerscience: ['ComputerScience', 'Computer_Science'],
};

function ordinal(n: number) {
  const j = n % 10;
  const k = n % 100;
  return `${n}${j === 1 && k !== 11 ? 'st' : j === 2 && k !== 12 ? 'nd' : j === 3 && k !== 13 ? 'rd' : 'th'}`;
}

/** Addresses to try in turn. The spelling that worked before comes first, so a list asks for it only once. */
const found = new Map<string, string>();
export function coverUrls(subject: string, standard?: string | null) {
  const n = Number(classNo(standard).replace(/\D/g, ''));
  const key = subject.toLowerCase().replace(/[^a-z]/g, '');
  if (!n || !key) return { id: '', urls: [] as string[] };
  const id = `${key}-${n}`;
  const known = found.get(id);
  if (known) return { id, urls: [known] };
  const plain = subject.split(/[\s_-]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  const names = [...new Set([...(ALIASES[key] || []), plain])];
  return { id, urls: names.flatMap(name => ['__', '_'].flatMap(sep => ['png', 'jpg'].map(ext => `${API_URL}/cover-image/${encodeURIComponent(name)}${sep}${ordinal(n)}.${ext}`))) };
}
export const rememberCover = (id: string, url: string) => { if (id) found.set(id, url); };
