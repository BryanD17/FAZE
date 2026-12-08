/**
 * FAZE design tokens (visual overhaul, docs/overhaul/SPEC.md §4.1).
 *
 * Dark charcoal surfaces, hairline borders and one violet accent. Depth comes
 * from surface steps, not shadows. Inter for everything; Space Grotesk 700 is
 * reserved for the FAZE wordmark (`font-brand`).
 *
 * Measured contrast (WCAG 2.1 relative luminance, computed, not eyeballed):
 *
 *   text token               surface  sunken  raised  overlay
 *   content.primary #ECEDF1   16.38   17.01   15.03   13.45
 *   content.muted   #A3A8B3    8.04    8.35    7.38    6.60
 *   content.faint   #868C98    5.68    5.89    5.21    4.66
 *   accent text     #A794FF    7.60    7.89    6.97    6.23
 *   score.game      #8B74FF    5.51    5.72    5.06    4.52
 *   success         #3DD68C   10.22   10.61    9.38    8.39
 *   warn / tier.s   #F5B93F   10.86   11.27    9.96    8.91
 *   danger          #FF6B6B    6.91    7.17    6.34    5.67
 *   tier.a / region #3FD0C9   10.11   10.50    9.28    8.30
 *   tier.b          #5B9DFF    7.04    7.31    6.46    5.78
 *   tier.c          #9AA1AD    7.37    7.65    6.76    6.05
 *   tier.d          #C98A93    6.88    7.15    6.31    5.65
 *
 *   On accent fills (button text is content.on-accent #FFFFFF):
 *     #FFFFFF on accent #6D4AFF        5.15
 *     #FFFFFF on accent.hover #7350FF  4.86  (spec said #7C5CFF = 4.35, fails;
 *                                             adjusted a few points darker)
 *   Danger button: surface.sunken text on danger fill          7.17
 *   Tier badge letters: surface.sunken on each tier fill       >= 7.15
 *
 *   15% tier tints over surface.raised (rows / tinted cards):
 *     content.primary >= 11.0, content.muted >= 5.41, content.faint 3.82-4.13.
 *     => On tinted rows use content.muted for secondary text, never faint.
 *   accent.soft (15% #6D4AFF) over raised: primary 13.25, muted 6.50, faint 4.59.
 *
 *   UI shapes (3:1, WCAG 1.4.11):
 *     strong #5C6476 (input borders) vs sunken 3.35, surface 3.23, raised 2.96.
 *       Spec said #3A4150 (1.72-1.94 : 1); raised so input edges are visible.
 *     accent fill #6D4AFF vs surface 3.72, raised 3.41.
 *     focus ring = accent text #A794FF: 7.60 on surface.
 *   subtle #262B36 is a decorative hairline only (1.24-1.40 : 1); never the
 *   sole boundary of an interactive control.
 *
 * Accent split (unchanged idea from the first design): `bg-accent` is the
 * violet fill #6D4AFF; `text-accent`, `border-accent`, `ring-accent`,
 * `outline-accent`, `stroke-accent` use the lighter #A794FF so thin lines and
 * text stay readable. `accent-hover` follows the same split.
 *
 * Type scale (SPEC: 12 / 13 / 14 / 16 / 20 / 24 / 32 / 44) mapped onto
 * Tailwind's names: xs 12, sm 13, base 14 (dense UI body), lg 16, xl 20,
 * 2xl 24, 3xl 32, 4xl 44. 5xl and up keep Tailwind defaults.
 *
 * Radius: rounded-sm 6 (controls), rounded 8 (cards), rounded-lg 12 (dialogs,
 * hero cards), rounded-xs 4 (pips, tiny marks).
 *
 * Feature code uses these semantic names only: a raw hex value in a .tsx file
 * is a review rejection.
 */

const ACCENT_TEXT = { DEFAULT: '#A794FF', hover: '#C4B8FF' };

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#0D0F14', // page background
          sunken: '#08090D', // top bar, wells, inputs, chat log
          raised: '#161920', // cards, menus, dialogs
          overlay: '#1F232C', // hover / pressed on raised
          highlight: '#292E39', // hover on overlay (secondary button hover)
        },
        subtle: '#262B36', // hairline borders and dividers
        strong: '#5C6476', // input borders, emphasised dividers
        content: {
          primary: '#ECEDF1',
          muted: '#A3A8B3',
          faint: '#868C98', // hints, timestamps
          'on-accent': '#FFFFFF', // text on accent fills and generated tiles
        },
        accent: {
          DEFAULT: '#6D4AFF', // fill: primary button, selected fills
          hover: '#7350FF',
          soft: 'rgb(109 74 255 / 0.15)', // selected chip, active nav background
        },
        success: '#3DD68C',
        warn: '#F5B93F',
        danger: '#FF6B6B',
        tier: {
          s: '#F5B93F', // gold
          a: '#3FD0C9', // teal
          b: '#5B9DFF', // blue
          c: '#9AA1AD', // slate
          d: '#C98A93', // dusty rose
        },
        score: {
          game: '#8B74FF', // violet
          region: '#3FD0C9', // teal
          time: '#F5B93F', // gold
        },
      },
      // Lighter violet wherever the accent is text or a thin line.
      textColor: { accent: ACCENT_TEXT },
      borderColor: { accent: ACCENT_TEXT },
      ringColor: { accent: ACCENT_TEXT },
      outlineColor: { accent: ACCENT_TEXT },
      stroke: { accent: ACCENT_TEXT },
      borderRadius: {
        xs: '4px',
        sm: '6px', // controls
        DEFAULT: '8px', // cards
        md: '8px',
        lg: '12px', // dialogs, hero cards
        xl: '16px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        // Legacy alias: pages used `font-display` for headings. Headings are Inter now.
        display: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        // The FAZE wordmark only.
        brand: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['13px', { lineHeight: '18px' }],
        base: ['14px', { lineHeight: '20px' }],
        lg: ['16px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['24px', { lineHeight: '32px', letterSpacing: '-0.01em' }],
        '3xl': ['32px', { lineHeight: '40px', letterSpacing: '-0.02em' }],
        '4xl': ['44px', { lineHeight: '52px', letterSpacing: '-0.02em' }],
      },
      boxShadow: {
        // Menus and dialogs only; everything else is flat.
        raised: '0 8px 24px rgba(0, 0, 0, 0.5)',
        overlay: '0 16px 48px rgba(0, 0, 0, 0.6)',
      },
      spacing: {
        0.5: '2px',
        1.5: '6px',
        2.5: '10px',
        3.5: '14px',
        18: '72px',
      },
      maxWidth: {
        content: '1152px',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0, 0, 0.2, 1)', // ease-out
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'dialog-in': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'menu-in': {
          '0%': { opacity: '0', transform: 'translateY(-4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        spin: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        'dialog-in': 'dialog-in 160ms cubic-bezier(0, 0, 0.2, 1)',
        'fade-in': 'fade-in 160ms cubic-bezier(0, 0, 0.2, 1)',
        'menu-in': 'menu-in 120ms cubic-bezier(0, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
