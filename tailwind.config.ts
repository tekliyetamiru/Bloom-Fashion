import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0B0B0B", 2: "#171717", 3: "#222222" },
        gold: { DEFAULT: "#D4AF37", light: "#F5D76E", dark: "#A8871F" },
        muted: "#BDBDBD",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      boxShadow: { gold: "0 10px 40px -12px rgba(212,175,55,.35)" },
    },
  },
  plugins: [],
};
export default config;
