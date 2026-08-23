export default {
  theme: {
    extend: {
      colors: {
        'brand-pink': '#ee9f9f',
        // Darker variant for text/icons on white and for white text on a
        // pink background — #ee9f9f only has a ~2.1:1 contrast ratio
        // against white, well under the 4.5:1 WCAG AA requires for text.
        // Same warm hue family as brand-pink (not shifted toward magenta),
        // just darker/more saturated. Passes at ~7:1.
        'brand-pink-dark': '#a8243a',
      },
    },
  },
}