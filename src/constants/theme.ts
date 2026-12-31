/** Colores de la app. Cada uno tiene su versión clara y oscura, con contraste suficiente para leer texto. */
export const Colors = {
  light: {
    text: '#12201E',
    textSecondary: '#566563',
    background: '#F2F6F5',
    /** Tarjetas y campos. */
    backgroundElement: '#FFFFFF',
    /** Botones secundarios, etiquetas sin elegir y fondo de las barras. */
    backgroundSelected: '#E2EAE8',
    border: '#D8E1DF',
    primary: '#0B6B63',
    danger: '#B42318',
    success: '#17713A',
    warning: '#96540A',
    /** Texto sobre primary o danger. */
    onAccent: '#FFFFFF',
    /** Tarjeta destacada con el monto principal. */
    hero: '#0B4F4A',
    onHero: '#FFFFFF',
    onHeroMuted: '#C3DEDA',
  },
  dark: {
    text: '#EDF3F1',
    textSecondary: '#A3B2AF',
    background: '#0C1211',
    backgroundElement: '#161F1D',
    backgroundSelected: '#263330',
    border: '#2A3835',
    primary: '#55C7B9',
    danger: '#FF8F80',
    success: '#6FD28E',
    warning: '#F2B457',
    onAccent: '#06201D',
    hero: '#113F3A',
    onHero: '#FFFFFF',
    onHeroMuted: '#B4D3CE',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
