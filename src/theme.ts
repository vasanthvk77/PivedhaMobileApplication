import { Platform, ViewStyle } from 'react-native';

/** Brand colours come from the website's app/theme.js so both products stay in step. */
export const colors = {
  primary: '#1A237E',
  primaryDark: '#0D1B5E',
  primarySoft: '#E9EBF8',
  amber: '#E07F00',
  amberSoft: '#FFF1DC',
  sky: '#D1EEFA',
  skyStrong: '#7EC8E3',
  bg: '#F5F6FB',
  card: '#FFFFFF',
  ink: '#090D2A',
  muted: '#5C607F',
  faint: '#8D90A8',
  border: '#E3E5EF',
  track: '#E7E8EF',
  success: '#147A4B',
  successSoft: '#E2F5EB',
  danger: '#C62F2F',
  dangerSoft: '#FDEAEA',
  white: '#FFFFFF',
};

export const font = {
  regular: 'GoogleSans-Regular',
  medium: 'GoogleSans-Medium',
  semibold: 'GoogleSans-SemiBold',
  bold: 'GoogleSans-Bold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const shadow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: '#0D1B5E', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  web: { boxShadow: '0 1px 3px rgba(13,27,94,0.10)' },
  default: { elevation: 1 },
})!;

/** Every subject keeps one colour across covers, charts and tests. */
const SUBJECT_COLORS: [RegExp, string][] = [
  [/math/i, '#2B4ACB'],
  [/physic/i, '#6B3FA0'],
  [/chem/i, '#B4470F'],
  [/bio|botany|zoology/i, '#1C7C4A'],
  [/social|history|civic|geograph/i, '#8A5A12'],
  [/science/i, '#0F7285'],
  [/english/i, '#B02A5B'],
  [/hindi|tamil|telugu|sanskrit|kannada|malayalam/i, '#A3361F'],
  [/computer|informatic/i, '#34495E'],
  [/account|commerce|econom|business/i, '#4C6A16'],
];
const FALLBACK = ['#2B4ACB', '#0F7285', '#B4470F', '#6B3FA0', '#1C7C4A', '#B02A5B'];

export function subjectColor(subject?: string | null) {
  const s = subject || '';
  const hit = SUBJECT_COLORS.find(([re]) => re.test(s));
  if (hit) return hit[1];
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return FALLBACK[h % FALLBACK.length];
}
