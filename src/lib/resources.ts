import { apiGet, apiPost } from './api';
import { classNo, titleCase } from './format';

export type Kind = 'notes' | 'ebooks' | 'syllabus' | 'reference' | 'qp' | 'ak';

type KindInfo = { label: string; one: string; list: string; field: string; get: string; topics?: string; webPath: string; pdfPath: string };

export const KINDS: Record<Kind, KindInfo> = {
  notes: { label: 'Notes', one: 'Notes', list: '/api/notesApi/get', field: 'notesDtoList', get: '/api/notesApi/getByIdentifier', topics: 'notes', webPath: '/Notes', pdfPath: '/pdf/Notes' },
  ebooks: { label: 'E-books', one: 'E-book', list: '/api/eBooksApi/get', field: 'eBooksDtoList', get: '/api/eBooksApi/getByIdentifier', topics: 'ebooks', webPath: '/e-books', pdfPath: '/pdf/e-books' },
  syllabus: { label: 'Syllabus', one: 'Syllabus', list: '/api/syllabusApi/get', field: 'syllabusDtoList', get: '/api/syllabusApi/getByIdentifier', topics: 'syllabus', webPath: '/Syllabus', pdfPath: '/pdf/Syllabus' },
  reference: { label: 'Reference books', one: 'Reference book', list: '/api/ReferenceBookApi/get', field: 'referenceBookDtos', get: '/api/ReferenceBookApi/getByIdentifier', webPath: '/ReferenceBook', pdfPath: '/pdf/ReferenceBook' },
  qp: { label: 'Question papers', one: 'Question paper', list: '/api/questionPapersApi/get', field: 'questionPapersDtoList', get: '/api/questionPapersApi/getByIdentifier', topics: 'questionpapers', webPath: '/QuestionPapers', pdfPath: '/pdf/QuestionPapers' },
  ak: { label: 'Answer keys', one: 'Answer key', list: '/api/answerKeyApi/get', field: 'answerKeyDtos', get: '/api/answerKeyApi/getByIdentifier', topics: 'answerkeys', webPath: '/AnswerKeys', pdfPath: '/pdf/AnswerKeys' },
};

export type Resource = {
  id: string; title: string; subject: string; standard: string; chapter: string; chapterName: string; year: string;
  description: string; author: string; pages: number; enabled: boolean;
  /** "Paid now": chapter-test papers. Free papers sit under Previous year. */
  locked: boolean;
  pdf: string | null;
  /** e-books and reference books have their own cover */
  image: string | null;
};

export function toResource(d: any): Resource {
  return {
    id: d.identifier,
    title: d.title || titleCase(d.subject) || 'Untitled',
    subject: d.subject || '',
    standard: d.standard || '',
    chapter: d.chapter || '',
    chapterName: d.chapterDescription || d.chapterName || chapterText(d),
    year: d.year ? String(d.year) : '',
    description: d.shortDescription || d.description || '',
    author: d.author || '',
    pages: Number(d.pages) || 0,
    enabled: d.isEnabled === true,
    locked: d.isLocked === true,
    pdf: d.addFiles || null,
    image: d.image || null,
  };
}

/** "class-10-maths-chapter-1" -> "Chapter 1" */
function chapterText(d: any) {
  let c = String(d.chapter || '');
  for (const p of [d.standard, d.subject]) {
    if (p && c.toLowerCase().startsWith(`${String(p).toLowerCase()}-`)) c = c.slice(String(p).length + 1);
  }
  return titleCase(c);
}

export async function listResources(kind: Kind): Promise<Resource[]> {
  const res = await apiGet(KINDS[kind].list);
  return (res?.[KINDS[kind].field] || []).filter((d: any) => d?.identifier).map(toResource);
}

export type Topic = { identifier: string; parentIdentifier?: string | null; level: number; title: string; tracked: boolean; completed: boolean };
export type TopicList = { topics: Topic[]; isEnabled: boolean; message?: string };

export async function listTopics(kind: Kind, id: string): Promise<TopicList | null> {
  const type = KINDS[kind].topics;
  if (!type) return null;
  const r = await apiPost('/api/contentTopicApi/list', { resourceType: type, resourceIdentifier: id });
  return r?.success && r.hasTopics ? { topics: r.topics || [], isEnabled: !!r.isEnabled, message: r.message } : null;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export async function getResource(kind: Kind, id: string) {
  const other: Kind | null = kind === 'qp' ? 'ak' : kind === 'ak' ? 'qp' : null;
  const [main, topics, others] = await Promise.all([
    apiPost(KINDS[kind].get, { identifier: id }),
    listTopics(kind, id).catch(() => null),
    other ? listResources(other).catch(() => []) : Promise.resolve([]),
  ]);
  if (!main?.identifier || main.success === false) throw new Error(main?.message || 'This item is no longer available.');
  const item = toResource(main);
  // the matching answer key / question paper: same class, subject, year, chapter and paid state
  const pairs = others.filter(o =>
    same(classNo(o.standard), classNo(item.standard)) && same(o.subject, item.subject) && same(o.year, item.year) &&
    same(o.chapter, item.chapter) && o.locked === item.locked);
  return { item, topics, pairs, pairKind: other };
}

export function topicNumbers(topics: Topic[]) {
  const counters: number[] = [];
  return new Map(topics.map(t => {
    const l = t.level || 0;
    counters.length = l + 1;
    counters[l] = (counters[l] || 0) + 1;
    return [t.identifier, Array.from(counters, n => n || 1).join('.')] as const;
  }));
}

/** Tracked sub topics of a topic: it counts as done through them. */
export function groupProgress(topics: Topic[], i: number) {
  let done = 0;
  let total = 0;
  for (let j = i + 1; j < topics.length && (topics[j].level || 0) > (topics[i].level || 0); j++) {
    if (!topics[j].tracked) continue;
    total++;
    if (topics[j].completed) done++;
  }
  return total ? { done, total } : null;
}
export function trackedProgress(topics: Topic[]) {
  const t = topics.filter(x => x.tracked);
  const done = t.filter(x => x.completed).length;
  return { done, total: t.length, percent: t.length ? Math.round((done / t.length) * 100) : 0 };
}
