import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gebeta: {
          black: "#090A0D",
          charcoal: "#13151B",
          surface: "#1B1E27",
          border: "#2A2E3B",
          gold: "#D4AF37",
          "gold-light": "#F0D372",
          "gold-muted": "#9E7E1E",
          muted: "#9CA3AF",
        },
        ethiopia: {
          green: "#078930",
          yellow: "#FCDD09",
          red: "#DA121A",
        },
      },
      fontFamily: {
        sans: ["var(--font-oxanium)", "sans-serif"],
        display: ["var(--font-oxanium)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
