const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['var(--font-crimson)', 'Crimson Pro', 'serif'],
      },
      colors: {
        // Folk Illustration Palette - screen-printed poster vibe
        ink: '#121313',      // charcoal/near-black background
        paper: '#F4F0E6',    // warm cream surface
        olive: '#6F7A3A',    // deep olive green
        rust: '#B24A34',     // burnt orange/muted
        gold: '#D6A63B',     // golden yellow
        clay: '#C97B5A',     // warm clay
        espresso: '#2A1E1B', // deep brown
        sageFlat: '#A9B07A', // soft sage (for bingo cells)
        
        // A24 Cinematic Color Palette (keeping for other pages)
        stone: {
          50: '#fefdfb',
          100: '#fdf9f1',
          150: '#faf5ea',  // off-white with warmth
          200: '#f5f0e6',  // sand light
          300: '#ede4d3',  // sand
          400: '#d6c7ac',  // sand medium
          500: '#b8a082',  // sand dark
          600: '#9a8066',
          700: '#7c6650',
          800: '#5e4d3a',
          900: '#3f3324',
          950: '#2a1f17',
        },
        sage: {
          50: '#f6f7f6',
          100: '#e8ebe8',  // desaturated green light
          200: '#d3d9d3',  // desaturated green
          300: '#b5c1b5',  // desaturated green medium
          400: '#8f9f8f',
          500: '#6b7b6b',  // desaturated green dark
          600: '#556555',
          700: '#454f45',
          800: '#363a36',
          900: '#272927',
          950: '#181a18',
        },
        // Shadcn/UI compatible tokens with cinematic palette
        border: "rgb(var(--border))",
        input: "rgb(var(--input))",
        ring: "rgb(var(--ring))",
        background: "rgb(var(--background))",
        foreground: "rgb(var(--foreground))",
        primary: {
          DEFAULT: "rgb(var(--primary))",
          foreground: "rgb(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary))",
          foreground: "rgb(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "rgb(var(--destructive))",
          foreground: "rgb(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "rgb(var(--muted))",
          foreground: "rgb(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "rgb(var(--accent))",
          foreground: "rgb(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "rgb(var(--popover))",
          foreground: "rgb(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "rgb(var(--card))",
          foreground: "rgb(var(--card-foreground))",
        },
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '26': '6.5rem',
        '30': '7.5rem',
      },
      boxShadow: {
        'folk-card': '6px 6px 0 rgba(18, 19, 19, 0.5)',
        'folk-modal': '6px 6px 0 rgba(18, 19, 19, 0.5)',
        'folk-cell': '2px 3px 0 rgba(18, 19, 19, 0.3)',
        'folk-button': '4px 4px 0 rgba(18, 19, 19, 0.8)',
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-out": {
          "0%": { opacity: "1", transform: "translateY(0)" },
          "100%": { opacity: "0", transform: "translateY(-8px)" },
        },
        "slide-in": {
          "0%": { opacity: "0", transform: "translateX(-12px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)",
        "fade-out": "fade-out 0.4s cubic-bezier(0.25, 0.1, 0.25, 1)",
        "slide-in": "slide-in 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)",
      },
      transitionTimingFunction: {
        'cinematic': 'cubic-bezier(0.25, 0.1, 0.25, 1)',
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
} satisfies Config

import type { Config } from "tailwindcss"

export default config
