/**
 * Design tokens for the V3 Care consumer app.
 *
 * These mirror the brand palette the marketing site ships in its Tailwind
 * theme (src/index.css) so the app, the website and the printed collateral
 * read as one brand. Do not hard-code colours in screens — add a token here.
 */

export const palette = {
  // Brand red. 500 is the canonical brand colour.
  brand50: '#FDF2F2',
  brand100: '#FBE1E1',
  brand200: '#F5BEBE',
  brand300: '#E88A8A',
  brand400: '#D65252',
  brand500: '#B30000',
  brand600: '#970000',
  brand700: '#8B0000',
  brand800: '#5C0000',
  brand900: '#3D0000',

  // Neutrals. Warm-tinted greys sit better next to the red than pure greys.
  ink: '#111111',
  ink700: '#2E2E2E',
  ink500: '#5C5C5C',
  ink400: '#7A7A7A',
  ink300: '#9E9E9E',
  ink200: '#C7C7C7',
  line: '#E5E7EB',
  lineSoft: '#EFF0F2',
  canvas: '#F8F9FA',
  surface: '#FFFFFF',

  // Status colours, aligned with the website's badge styling.
  success: '#15803D',
  successBg: '#ECFDF3',
  warning: '#B45309',
  warningBg: '#FFFBEB',
  danger: '#B91C1C',
  dangerBg: '#FEF2F2',
  info: '#1D4ED8',
  infoBg: '#EFF4FF',

  white: '#FFFFFF',
  black: '#000000',
} as const;

export const colors = {
  primary: palette.brand500,
  primaryDark: palette.brand700,
  primaryPressed: palette.brand600,
  primarySoft: palette.brand50,
  primaryBorder: palette.brand100,

  text: palette.ink,
  textSecondary: palette.ink500,
  textMuted: palette.ink400,
  textDisabled: palette.ink300,
  textInverse: palette.white,

  surface: palette.surface,
  canvas: palette.canvas,
  border: palette.line,
  borderSoft: palette.lineSoft,

  success: palette.success,
  successSoft: palette.successBg,
  warning: palette.warning,
  warningSoft: palette.warningBg,
  danger: palette.danger,
  dangerSoft: palette.dangerBg,
  info: palette.info,
  infoSoft: palette.infoBg,

  overlay: 'rgba(17, 17, 17, 0.45)',
  skeleton: '#ECEDEF',
  skeletonHighlight: '#F6F7F8',
} as const;

/** 4pt spacing scale. Use these instead of loose numbers. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 56,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const fonts = {
  display: 'Poppins_600SemiBold',
  displayBold: 'Poppins_700Bold',
  displayMedium: 'Poppins_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

/**
 * Type scale. `lineHeight` is baked in because Android and iOS disagree on
 * default leading, which showed up as clipped descenders in the price rows.
 */
export const type = {
  hero: { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
  h1: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
  h3: { fontFamily: fonts.display, fontSize: 17, lineHeight: 24 },
  h4: { fontFamily: fonts.displayMedium, fontSize: 15, lineHeight: 22 },
  bodyLg: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21 },
  bodySemi: { fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 21 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  captionMedium: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18 },
  captionSemi: { fontFamily: fonts.bodySemi, fontSize: 12, lineHeight: 18 },
  overline: { fontFamily: fonts.bodySemi, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
  price: { fontFamily: fonts.displayBold, fontSize: 18, lineHeight: 24 },
  priceLg: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 28 },
  button: { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 20 },
} as const;

/**
 * Elevation. iOS gets a real shadow, Android gets `elevation` — passing both in
 * one object is what RN expects, and keeping them together here stops screens
 * from inventing their own inconsistent shadows.
 */
export const shadow = {
  none: {},
  soft: {
    shadowColor: palette.ink,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  card: {
    shadowColor: palette.ink,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  lifted: {
    shadowColor: palette.ink,
    shadowOpacity: 0.12,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  /** For bars pinned to the bottom of the screen, so the shadow points up. */
  bar: {
    shadowColor: palette.ink,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
} as const;

export const layout = {
  screenPadding: spacing.base,
  tabBarHeight: 60,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
} as const;

export const theme = { colors, palette, spacing, radius, type, fonts, shadow, layout } as const;

export type Theme = typeof theme;
