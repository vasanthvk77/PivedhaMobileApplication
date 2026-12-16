import AsyncStorage from '@react-native-async-storage/async-storage';

export type Answer = string | string[];
export type AnswerFile = { uri: string; name: string; size: number };
/** An unfinished test. Kept on the phone so a call, a crash or a dead battery doesn't lose answers; the clock keeps running. */
export type TestSession = {
  answers: Record<string, Answer>; marked: Record<string, boolean>; visited: Record<string, boolean>;
  index: number; endAt: number | null; file: AnswerFile | null;
};
const key = (id: string) => `test:${id}`;
export async function loadSession(id: string): Promise<TestSession | null> {
  try { const raw = await AsyncStorage.getItem(key(id)); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export const saveSession = (id: string, s: TestSession) => AsyncStorage.setItem(key(id), JSON.stringify(s)).catch(() => {});
export const clearSession = (id: string) => AsyncStorage.removeItem(key(id)).catch(() => {});

export type Question = { id: string; passage: string; text: string; type: string; options: string[]; mark: number };
export const questionsOf = (test: any): Question[] =>
  (test?.parts || []).flatMap((p: any) => (p?.questionSets || []).map((q: any) => ({
    id: String(q.questionId), passage: typeof p.passage === 'string' ? p.passage : '', text: q.questionText || '', type: q.questionType || '', options: q.options || [], mark: parseInt(q.mark || '1', 10) || 0,
  })));

export const hasAnswer = (a?: Answer) => (Array.isArray(a) ? a.length > 0 : !!a?.trim());
export const letter = (i: number) => String.fromCharCode(65 + i);

/** The server compares option letters: "B", or ["A","C"] for questions with several answers. */
export function answerLetters(q: Question, a?: Answer) {
  if (!hasAnswer(a)) return null;
  const one = (v: string) => { const i = q.options.indexOf(v); return i < 0 ? null : letter(i); };
  return Array.isArray(a) ? a.map(one).filter(Boolean) : one(a!);
}
