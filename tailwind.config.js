/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        retro: {
          yellow: 'hsl(var(--retro-yellow))',
          black: 'hsl(var(--retro-black))',
          white: 'hsl(var(--retro-white))',
          gray: 'hsl(var(--retro-gray))',
          'gray-light': 'hsl(var(--retro-gray-light))',
          'gray-dark': 'hsl(var(--retro-gray-dark))',
          blue: 'hsl(var(--retro-blue))',
          green: 'hsl(var(--retro-green))',
          red: 'hsl(var(--retro-red))',
          purple: 'hsl(var(--retro-purple))',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        border: 'hsl(var(--border))',
        muted: 'hsl(var(--muted))',
        'muted-foreground': 'hsl(var(--muted-foreground))',
      },
      fontFamily: {
        pixel: ['Bungee', 'sans-serif'],
        retro: ['VT323', 'monospace'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        pixel: '4px 4px 0px hsl(var(--retro-black))',
        'pixel-large': '6px 6px 0px hsl(var(--retro-black))',
        'pixel-small': '2px 2px 0px hsl(var(--retro-black))',
      },
    },
  },
  plugins: [],
}
