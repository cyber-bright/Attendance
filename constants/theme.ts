// GymConnect design tokens
// Signature: "membership card" motif + a hazard-stripe accent bar, echoing
// gym signage and ID/access cards rather than a generic SaaS look.

export const colors = {
  ink: '#14171A',       // near-black, primary text & dark surfaces
  concrete: '#EEF0F1',  // app background — cool grey, not warm cream
  surface: '#FFFFFF',   // cards
  steel: '#6B7280',     // secondary text
  steelLight: '#C7CBD1',// borders/dividers
  signal: '#FF4433',    // primary accent — alarm-red, calls to action
  signalDark: '#DA3220',
  volt: '#C6FF3D',      // secondary accent — success / highlight chips
  voltInk: '#22331A',   // text on volt
  danger: '#E5484D',
  overlay: 'rgba(20,23,26,0.55)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  pill: 999,
};

// Display font (Bebas Neue) reads like gym signage — condensed, bold,
// used sparingly for headers only. Inter carries the body/UI text.
export const fonts = {
  display: 'BebasNeue_400Regular',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
};

export const type = {
  hero: { fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: 0.5 },
  h1: { fontFamily: fonts.display, fontSize: 32, lineHeight: 34, letterSpacing: 0.5 },
  h2: { fontFamily: fonts.display, fontSize: 24, lineHeight: 26, letterSpacing: 0.5 },
  eyebrow: { fontFamily: fonts.bodySemiBold, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase' as const },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16 },
  button: { fontFamily: fonts.bodySemiBold, fontSize: 15, letterSpacing: 0.3 },
};

export const shadow = {
  card: {
    shadowColor: '#14171A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
};
