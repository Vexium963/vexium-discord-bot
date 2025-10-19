export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vexium: {
          primary: '#667eea',
          secondary: '#764ba2',
          success: '#10b981',
          warning: '#f59e0b',
          error: '#ef4444',
          dark: '#1f2937',
          light: '#f3f4f6'
        }
      }
    },
  },
  plugins: [],
}
