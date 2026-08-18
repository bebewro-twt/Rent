import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f6f7f9",
          100: "#eceef2",
          200: "#d5dae3",
          300: "#b0b9c9",
          400: "#8593ab",
          500: "#657590",
          600: "#505d77",
          700: "#424c61",
          800: "#3a4152",
          900: "#343947",
          950: "#23262f",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
