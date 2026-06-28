/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          bg: '#050816',
          deep: '#0F172A',
          blue: '#00E5FF',
          green: '#00FFB2',
          pink: '#FF4FD8',
          orange: '#FF9F43',
          glow: '#80FFEA',
          white: '#FFFFFF',
          gray: '#1E293B',
          muted: '#94A3B8',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Outfit', 'sans-serif'],
      },
      backgroundImage: {
        'galaxy': 'radial-gradient(ellipse at center, #0F172A 0%, #050816 70%)',
        'nebula': 'radial-gradient(ellipse at 20% 50%, rgba(0,229,255,0.07) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(255,79,216,0.07) 0%, transparent 50%)',
        'glow-blue': 'radial-gradient(circle, rgba(0,229,255,0.2) 0%, transparent 70%)',
        'glow-pink': 'radial-gradient(circle, rgba(255,79,216,0.2) 0%, transparent 70%)',
        'glow-green': 'radial-gradient(circle, rgba(0,255,178,0.2) 0%, transparent 70%)',
        'card-glass': 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
      },
      boxShadow: {
        'neon-blue': '0 0 20px rgba(0,229,255,0.4), 0 0 60px rgba(0,229,255,0.1)',
        'neon-pink': '0 0 20px rgba(255,79,216,0.4), 0 0 60px rgba(255,79,216,0.1)',
        'neon-green': '0 0 20px rgba(0,255,178,0.4), 0 0 60px rgba(0,255,178,0.1)',
        'neon-orange': '0 0 20px rgba(255,159,67,0.4), 0 0 60px rgba(255,159,67,0.1)',
        'glass': '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
        'glass-hover': '0 16px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.15)',
        'panel': '0 0 0 1px rgba(0,229,255,0.2), 0 20px 60px rgba(0,0,0,0.6)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'spin-slow': 'spin 20s linear infinite',
        'orbit': 'orbit 8s linear infinite',
        'shimmer': 'shimmer 3s linear infinite',
        'slide-up': 'slideUp 0.5s ease-out',
        'slide-in': 'slideIn 0.4s ease-out',
        'fade-in': 'fadeIn 0.6s ease-out',
        'twinkle': 'twinkle 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        orbit: {
          '0%': { transform: 'rotate(0deg) translateX(60px) rotate(0deg)' },
          '100%': { transform: 'rotate(360deg) translateX(60px) rotate(-360deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '1' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}
