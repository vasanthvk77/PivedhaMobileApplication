import { Platform, ViewStyle } from 'react-native';

/**
 * The only place for colours and sizes. Screens use these names and never type their own numbers.
 * Colours are the website dashboard's. `primary` (dark blue) is only for selected things and main buttons;
 * everything else takes its colour from `tones`.
 */
export const colors = {
  primary: '#1A237E',
  primaryDark: '#0D1B5E',
  primarySoft: '#EEF2FF',
  amber: '#E07F00',
  amberSoft: '#FFF1DC',
  sky: '#E0E7FF',
  skyStrong: '#A5B4FC',
  bg: '#F8FAFC',
  /** grey fill inside white surfaces: chat box, pressed rows, code */
  fill: '#F1F5F9',
  card: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  faint: '#94A3B8',
  border: '#E2E8F0',
  track: '#E2E8F0',
  
  success: '#147A4B',
  successSoft: '#E2F5EB',
  danger: '#C62F2F',
  dangerSoft: '#FDEAEA',
  /** text and outlines on the soft amber and red cards */
  amberText: '#8A4E00',
  amberBorder: '#F6D9AE',
  dangerBorder: '#F3C9C9',
  primaryMid: '#A5B4FC',
  flame: '#F59E0B',
  /** on dark surfaces */
  successOnDark: '#7FE0B0',
  dangerOnDark: '#FFA9A9',
  onPrimaryTrack: 'rgba(255,255,255,0.16)',
  onPrimaryBorder: 'rgba(255,255,255,0.3)',
  scrim: 'rgba(15,23,42,0.5)',
  coverSpine: 'rgba(0,0,0,0.22)',
  white: '#FFFFFF',
};

/** The website dashboard's colour set. bg: soft tile, fg: icon or text on it, solid and light: bars and filled tiles. */
export const tones = {
  indigo: { bg: '#EEF2FF', fg: '#4F46E5', solid: '#6366F1', light: '#A5B4FC' },
  teal: { bg: '#F0FDFA', fg: '#0D9488', solid: '#14B8A6', light: '#5EEAD4' },
  amber: { bg: '#FFFBEB', fg: '#D97706', solid: '#F59E0B', light: '#FCD34D' },
  purple: { bg: '#F5F3FF', fg: '#7C3AED', solid: '#8B5CF6', light: '#C4B5FD' },
  rose: { bg: '#FFF1F2', fg: '#E11D48', solid: '#F43F5E', light: '#FDA4AF' },
  blue: { bg: '#EFF6FF', fg: '#2563EB', solid: '#3B82F6', light: '#93C5FD' },
  emerald: { bg: '#ECFDF5', fg: '#059669', solid: '#10B981', light: '#6EE7B7' },
  slate: { bg: '#F1F5F9', fg: '#475569', solid: '#64748B', light: '#CBD5E1' },
} as const;
export type Tone = keyof typeof tones;

/** The website's pricing cards (Components/PricingCards.jsx). */
export const plan = {
  button: '#0B0B0F', ink: '#202124', body: '#3C4043', muted: '#5F6368', faint: '#9AA0A6', pill: '#F1F3F4', border: '#E3E6EA', card: '#FFFFFF',
  green: '#188038', greenSoft: '#E6F4EA', greenBorder: '#B7DFC3',
  accents: {
    subject: { tagBg: '#E8F0FE', tagText: '#1A56C4', tint: '#F4F8FF' },
    combo: { tagBg: '#0B0B0F', tagText: '#FFFFFF', tint: '#F1F5FF' },
    plain: { tagBg: '#F1F3F4', tagText: '#3C4043', tint: '#FAFAFA' },
    active: { tagBg: '#E6F4EA', tagText: '#137333', tint: '#F5FBF7' },
    ending: { tagBg: '#FEF7E0', tagText: '#B06000', tint: '#FFFCF2' },
    pending: { tagBg: '#E8F0FE', tagText: '#1A56C4', tint: '#F4F8FF' },
    expired: { tagBg: '#FCE8E6', tagText: '#C5221F', tint: '#FFFAFA' },
    lifetime: { tagBg: '#0B0B0F', tagText: '#FFFFFF', tint: '#F5F6FA' },
  },
} as const;

export const font = {
  regular: 'GoogleSans-Regular',
  medium: 'GoogleSans-Medium',
  semibold: 'GoogleSans-SemiBold',
  bold: 'GoogleSans-Bold',
};

/** Gaps and padding. lg: screen sides and inside cards. md: between cards. xl: between sections. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
/** md: inputs and buttons. lg: cards. xxl: bottom sheets. pill: circles and chips. Same steps as the website. */
export const radius = { sm: 4, md: 8, lg: 12, xl: 16, xxl: 24, pill: 999 };
/** Font sizes. Use them through <Txt v="...">. */
export const text = { display: 24, title: 18, body: 16, label: 14, small: 12, planPrice: 20 };
/** Heights and widths. */
export const size = {
  control: 48, controlSmall: 40, chip: 32, touch: 48, row: 56, tabBar: 64, tabRaise: 20, tile: 56,
  iconSm: 16, iconMd: 20, iconLg: 24,
  marker: 32, avatar: 40, avatarLg: 64, avatarXl: 96,
};

export const shadow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: '#0F172A', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  web: { boxShadow: '0 1px 3px rgba(15,23,42,0.08)' },
  default: { elevation: 1 },
})!;

/** Every subject keeps one colour across covers, charts and tests. Dark enough for white text. */
const SUBJECT_COLORS: [RegExp, string][] = [
  [/math/i, '#0F766E'],
  [/physic/i, '#7C3AED'],
  [/chem/i, '#B45309'],
  [/bio|botany|zoology/i, '#047857'],
  [/social|history|civic|geograph/i, '#BE123C'],
  [/science/i, '#2563EB'],
  [/english/i, '#DB2777'],
  [/hindi|tamil|telugu|sanskrit|kannada|malayalam/i, '#C2410C'],
  [/computer|informatic/i, '#4F46E5'],
  [/account|commerce|econom|business/i, '#0E7490'],
];
const FALLBACK = ['#4F46E5', '#0F766E', '#B45309', '#7C3AED', '#047857', '#DB2777'];

export function subjectColor(subject?: string | null) {
  const s = subject || '';
  const hit = SUBJECT_COLORS.find(([re]) => re.test(s));
  if (hit) return hit[1];
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return FALLBACK[h % FALLBACK.length];
}

/** The dancing shortcuts: move for `moveMs`, rest for `restMs`, again and again (1000 = 1 second). */
export const dance = {
  moveMs: 2000,
  restMs: 1000,
  /** how many times it leans left and right in one dance */
  swings: 4,
  /** how far it leans, and how high it hops */
  degrees: 15,
  hop: 5,
};

/** How smoothly screens and popups open and close (1000 = 1 second). */
export const motion = {
  /** browser: a screen's slide, and how far it travels. Phones use their own slide. */
  screenMs: 300,
  screenShift: 80,
  /** bottom popups, such as the calendar */
  popupMs: 300,
};
