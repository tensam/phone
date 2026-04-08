import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f7f7f6",
          100: "#ececea",
          200: "#d5d5d1",
          300: "#b0b0aa",
          400: "#83837c",
          500: "#5c5c57",
          600: "#47474380",
          700: "#323230",
          800: "#1f1f1e",
          900: "#0f0f0e",
        },
        accent: {
          DEFAULT: "#ff5a1f",
          soft: "#ffe8dc",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "'SF Pro Text'",
          "'Segoe UI'",
          "sans-serif",
        ],
        display: [
          "'SF Pro Display'",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "'SF Mono'",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,15,14,0.04), 0 8px 24px rgba(15,15,14,0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
