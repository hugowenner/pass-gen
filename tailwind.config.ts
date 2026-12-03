import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      colors: {
        // Tokens de identidade RamoOps (dark mode)
        ramo: {
          bg: "var(--bg)",
          surface: "var(--surface)",
          raised: "var(--surface-raised)",
          border: "var(--border)",
          "border-strong": "var(--border-strong)",
          fg: "var(--text)",
          muted: "var(--text-muted)",
          faint: "var(--text-faint)",
          lime: "var(--brand-lime)",
          "lime-hover": "var(--brand-lime-hover)",
          ink: "var(--brand-ink)",
          success: "var(--success)",
          warning: "var(--warning)",
          critical: "var(--critical)",
          "critical-text": "var(--critical-text)",
        },
      },
      boxShadow: {
        "ramo-raised": "var(--shadow-raised-value)",
        "ramo-overlay": "var(--shadow-overlay-value)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.22s cubic-bezier(0.23, 1, 0.32, 1)",
        "fade-up": "fade-up 0.24s cubic-bezier(0.23, 1, 0.32, 1) both",
        "scale-in": "scale-in 0.18s cubic-bezier(0.23, 1, 0.32, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
