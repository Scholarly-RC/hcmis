/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      backgroundImage: {
        "custom-scholarly-gradient":
          "linear-gradient(to right, #3b82f6, #8b5cf6, #1e40af)",
      },
      dropShadow: {
        "custom-scholarly": "0 4px 8px rgba(59, 130, 246, 0.3)",
      },
    },
  },
  plugins: [],
};
