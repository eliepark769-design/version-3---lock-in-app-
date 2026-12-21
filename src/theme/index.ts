/**
 * Design system: "minimal and mysterious".
 * Paper and ink, an italic serif voice, a mono for data. One dark "night"
 * surface for the reveal, where lines get a soft glow.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  paper: '#f4f2ee',
  paperDeep: '#e9e6df',
  ink: '#111111',
  inkSoft: '#2c2a26',
  muted: '#4a4740', // body-safe on paper (≈8:1)
  line: '#d3cfc6', // hairlines only, never text
  night: '#111111',
  nightText: '#f4f2ee',
  nightMuted: '#a9a59c', // body-safe on night (≈7.5:1)
  nightLine: '#3a3833',
  ember: '#b5543c', // rare highlight (≈4.8:1 on paper)
} as const;

export const fonts = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const type = {
  label: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, color: colors.muted } as TextStyle,
  body: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.inkSoft } as TextStyle,
  question: { fontFamily: fonts.serifItalic, fontSize: 36, lineHeight: 40, color: colors.ink } as TextStyle,
  display: { fontFamily: fonts.serif, fontSize: 54, lineHeight: 56, color: colors.ink } as TextStyle,
  number: { fontFamily: fonts.serif, fontSize: 96, lineHeight: 96, color: colors.ink } as TextStyle,
};

/**
 * Glow styles for the dark reveal surface. Shadows render on iOS; on Android
 * the padlock fakes its glow with a wide, faint duplicate stroke instead.
 */
export const glow = {
  soft: Platform.select<ViewStyle>({
    ios: { shadowColor: colors.nightText, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
    default: {},
  }),
  strong: Platform.select<ViewStyle>({
    ios: { shadowColor: colors.nightText, shadowOpacity: 0.6, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
    default: {},
  }),
  text: { textShadowColor: 'rgba(244,242,238,0.45)', textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } } as TextStyle,
};

export type Surface = 'paper' | 'night';

export const surfaceColors = (s: Surface) =>
  s === 'night'
    ? { bg: colors.night, fg: colors.nightText, muted: colors.nightMuted, line: colors.nightLine }
    : { bg: colors.paper, fg: colors.ink, muted: colors.muted, line: colors.line };
