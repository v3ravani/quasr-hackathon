import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "Geist",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
      },
      colors: {
        background: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        subtle: "var(--bg-subtle)",
        ink: {
          DEFAULT: "var(--text-primary)",
          secondary: "var(--text-secondary)",
        },
        muted: "var(--text-muted)",
        border: "var(--border-default)",
        accent: {
          DEFAULT: "var(--accent-primary)",
          hover: "var(--accent-hover)",
          soft: "var(--accent-soft)",
        },
        v2: {
          chalk: "var(--v2-chalk)",
          sheet: "var(--v2-sheet)",
          muted: "var(--v2-sheet-muted)",
          ink: "var(--v2-ink)",
          "ink-secondary": "var(--v2-ink-secondary)",
          viridian: "var(--v2-viridian)",
          "viridian-hover": "var(--v2-viridian-hover)",
          "viridian-tint": "var(--v2-viridian-tint)",
          ochre: "var(--v2-ochre)",
          "ochre-tint": "var(--v2-ochre-tint)",
          stamp: "var(--v2-stamp)",
          "stamp-tint": "var(--v2-stamp-tint)",
          fog: "var(--v2-fog)",
          "fog-light": "var(--v2-fog-light)",
          border: "var(--v2-border)",
          "border-strong": "var(--v2-border-strong)",
        },
      },
    },
  },
  plugins: [],
};

export default config;
