module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        grafana: {
          'bg-primary': '#0b0f1a',
          'bg-secondary': '#161b2e',
          'bg-tertiary': '#1e2536',
          'bg-card': '#1e2536',
          'border-primary': '#2e3440',
          'border-secondary': '#3d4451',
          primary: '#f8fafc',
          secondary: '#c7d0d9',
          tertiary: '#9fa7b3',
          disabled: '#6c7784',
          blue: '#33a2e5',
          'blue-light': '#4dabf7',
          green: '#73bf69',
          orange: '#ff9830',
          red: '#f2495c',
          purple: '#8c56d1',
          yellow: '#f2cc0c',
          pink: '#ff6b9d',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['SF Mono', 'Menlo', 'Monaco', 'Consolas', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
