/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F8F8F6',
        ink: '#111111',
        muted: '#666666',
      },
      fontFamily: {
        pixel: ['"Silkscreen"', 'monospace'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        sans: ['"Space Grotesk"', '"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
