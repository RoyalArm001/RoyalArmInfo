/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./features/**/*.{js,jsx,ts,tsx}",
    "./index.html",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#111111",
        text: "#ffffff",
        accent: "#ff004f",
      },
      fontFamily: {
        poppins: ["Poppins", "sans-serif"],
        gloria: ["Gloria Hallelujah", "cursive"],
        tangerine: ["Tangerine", "cursive"],
      },
    },
  },
  plugins: [],
};
