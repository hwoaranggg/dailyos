/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#0b0d10", 900: "#111419", 800: "#191d24" },
        brand: { 50: "#eefcf8", 100: "#d6f7ec", 400: "#34d399", 500: "#10b981", 600: "#059669", 700: "#047857" }
      },
      boxShadow: { card: "0 1px 2px rgba(16,24,40,.04), 0 8px 24px rgba(16,24,40,.04)" }
    }
  },
  plugins: []
};
