/** Tailwind build config. Rebuild after changing classes in any page: npm run build:css */
module.exports = {
  content: ['./index.html'],
  theme: {
    extend: {
      colors: {
        night: { 950: '#030b17', 900: '#061427', 800: '#0a1e38', 700: '#10294a', 600: '#1a3760' },
        navy: '#022848',
        water: { 300: '#7fcdf3', 400: '#38b2ec', 500: '#0092d9', 600: '#0078c8', 700: '#005fa3' },
        maple: '#da141f',
        paper: { DEFAULT: '#f2f5f8', 2: '#e8eef4', 3: '#dbe4ed' },
        ink: { DEFAULT: '#0b1628', soft: '#3d4c62', mute: '#66768c' },
        fog: '#a3b2c7'
      },
      fontFamily: {
        display: ['Onest', 'system-ui', 'sans-serif'],
        sans: ['"Golos Text"', 'system-ui', 'sans-serif'],
        serif: ['Literata', 'Georgia', 'serif']
      },
      maxWidth: { site: '1200px' }
    }
  }
};
