import { clock, formatDate, mathText, parseDate, plainMath } from '../src/lib/format';
import { Topic, topicNumbers, trackedProgress } from '../src/lib/resources';
import { topicPage } from '../src/lib/topicHtml';

jest.mock('../src/lib/api', () => ({ apiGet: jest.fn(), apiPost: jest.fn() }));

const topic = (identifier: string, parentIdentifier: string | null, tracked: boolean, completed = false): Topic =>
  ({ identifier, parentIdentifier, level: parentIdentifier ? 1 : 0, title: identifier, tracked, completed });

test('backend times without a zone are read as UTC', () => {
  expect(parseDate('2026-12-16T10:00:00')?.toISOString()).toBe('2026-12-16T10:00:00.000Z');
  expect(formatDate('not a date')).toBe('');
});

test('the test clock shows hours only when needed', () => {
  expect(clock(59)).toBe('00:59');
  expect(clock(3725)).toBe('1:02:05');
  expect(clock(-5)).toBe('00:00');
});

test('LaTeX becomes readable text, and prices are left alone', () => {
  expect(plainMath('$E = \\frac{hc}{\\lambda}$')).toBe('E = hc/λ');
  expect(plainMath('\\frac{a + b}{2}')).toBe('(a + b)/2');
  expect(mathText('It costs $5 or $6')).toBe('It costs $5 or $6');
});

test('topics are numbered by group and only tracked topics count', () => {
  const list = [topic('a', null, true, true), topic('b', null, false), topic('b1', 'b', true), topic('b2', 'b', true)];
  expect([...topicNumbers(list).values()]).toEqual(['1', '2', '2.1', '2.2']);
  expect(trackedProgress(list)).toMatchObject({ done: 1, total: 3 });
});

test('notes render formulas and block scripts', () => {
  const html = topicPage('<p><span data-type="inline-math" data-latex="x^2"></span></p>');
  expect(html).toContain('<math');
  expect(html).toContain('Content-Security-Policy');
});
