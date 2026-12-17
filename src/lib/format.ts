export const titleCase = (s?: string | null) =>
  (s || '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/(^|\s)\S/g, c => c.toUpperCase());

/** "class-10" / "Class 10" -> "10" */
export const classNo = (s?: string | null) => (s || '').replace(/class[\s-]*/i, '').trim();
export const classLabel = (s?: string | null) => (classNo(s) ? `Class ${classNo(s)}` : '');

/** The backend sends UTC times without a zone. */
export function parseDate(v?: string | null) {
  if (!v) return null;
  const s = String(v).trim();
  const zoned = /([Zz]|[+-]\d{2}:?\d{2})$/.test(s);
  const d = new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) && !zoned ? `${s}Z` : s);
  return isNaN(d.getTime()) ? null : d;
}
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function formatDate(v?: string | null, withTime = false) {
  const d = parseDate(v);
  if (!d) return '';
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  if (!withTime) return day;
  const h = d.getHours();
  return `${day}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
export function timeAgo(v?: string | null) {
  const d = parseDate(v);
  if (!d) return '';
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  if (m < 10080) return `${Math.floor(m / 1440)} d ago`;
  return formatDate(v);
}
export const rupees = (n?: number | null) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const p2 = (n: number) => String(n).padStart(2, '0');
export function clock(total: number) {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  return h ? `${h}:${p2(Math.floor((s % 3600) / 60))}:${p2(s % 60)}` : `${p2(Math.floor(s / 60))}:${p2(s % 60)}`;
}
export function hms(total: number) {
  const s = Math.max(0, Math.floor(total));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(p2).join(':');
}
export const uniq = (a: (string | null | undefined)[]) => [...new Set(a.filter(Boolean) as string[])];

const SYMBOLS: Record<string, string> = {
  theta: 'θ', lambda: 'λ', pi: 'π', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', omega: 'ω', mu: 'μ', sigma: 'σ',
  sin: 'sin', cos: 'cos', tan: 'tan', times: '×', cdot: '·', pm: '±', approx: '≈', neq: '≠', leq: '≤', geq: '≥', infty: '∞',
  rightarrow: '→', left: '', right: '',
};
/** Simple LaTeX in chat answers -> readable text (same rules as the website). */
export function plainMath(text: string) {
  return text
    .replace(/\\([a-zA-Z]+)/g, (m, c) => (c in SYMBOLS ? SYMBOLS[c] : m))
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, a, b) => {
      const w = (x: string) => (/^[\p{L}\p{N}]+$/u.test(x.trim()) ? x.trim() : `(${x.trim()})`);
      return `${w(a)}/${w(b)}`;
    })
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
    .replace(/\$([^$\n]+?)\$/g, '$1');
}
/** Question text: only touch it when it really contains LaTeX, so "$5" stays "$5". */
export const mathText = (t: string) => (/\\[a-zA-Z]/.test(t) ? plainMath(t) : t);
