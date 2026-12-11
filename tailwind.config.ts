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
        background: "#0f0f0f",
        card: "#1a1a1a",
        primary: {
          DEFAULT: "#a855f7",
          hover: "#9333ea",
          light: "#c084fc",
        },
        secondary: "#27272a",
        muted: "#a1a1aa",
        border: "#3f3f46",
      },
    },
  },
  plugins: [],
};
export default config;
