import { useCallback } from 'react';
import { NativeModules, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { Kind } from './lib/resources';

/** Every section that can be protected. */
export type Section = 'notes' | 'ebooks' | 'chapter' | 'previous' | 'test' | 'syllabus' | 'reference' | 'exams';

/**
 * THE LIST: inside these sections text can't be selected. Android blocks screenshots and screen recording;
 * iPhone turns the screen white while recording, but can't block screenshots.
 * Add a name from `Section` above to protect it, or remove one to allow it again.
 */
export const PROTECTED: Section[] = [
  'notes',
  'ebooks',
  'chapter', // chapter tests: question papers and answer keys
  'previous', // previous year question papers and answer keys
  'test', // taking a test and its answers
  // 'syllabus',
  // 'reference',
  // 'exams',
];

export const isProtected = (section?: Section) => !!section && PROTECTED.includes(section);

/** Papers and answer keys belong to "chapter" when paid (locked), otherwise to "previous". */
export const sectionOf = (kind: Kind, locked?: boolean): Section => (kind === 'qp' || kind === 'ak' ? (locked ? 'chapter' : 'previous') : kind);

let open = 0;
function guard(change: 1 | -1) {
  open += change;
  const on = open > 0;
  if (Platform.OS === 'web') {
    // a browser can't block screenshots: web/style.css stops selecting and printing, web/main.tsx stops copying
    (globalThis as any).document?.body.toggleAttribute('data-protected', on);
  } else NativeModules.ScreenGuard?.set(on);
}

/** Protects the screen while it is the one on show. */
export function useProtect(section?: Section) {
  const on = isProtected(section);
  useFocusEffect(useCallback(() => {
    if (!on) return;
    guard(1);
    return () => guard(-1);
  }, [on]));
}
