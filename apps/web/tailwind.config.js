/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vantex: {
          white: "#FFFFFF",
          slate: "#F8FAFC",
          black: "#0F172A",
          muted: "#475569",
          border: "#E2E8F0",
          red: "#DC2626",
          redHover: "#B91C1C",
          green: "#16A34A"
        }
      }
    },
  },
  plugins: [],
}
