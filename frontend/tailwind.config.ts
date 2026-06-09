import type { Config } from "tailwindcss";

// Tokens are mirrored from docs/spec.yaml#tokens.
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        wps: {
          "bg-page": "#F4F6FA",
          "bg-sidebar": "#F7F8FA",
          "bg-card": "#FFFFFF",
          border: "#EBEEF2",
          "border-strong": "#E1E4EA",
          "text-primary": "#1F2329",
          "text-secondary": "#646A73",
          "text-muted": "#8F959E",
          link: "#2D7BFF",
          "active-bg": "#E8F0FE",
          "brand-red": "#EE352F",
          "docs-blue": "#2C7AFF",
          "sheets-green": "#1AB17C",
          "slides-orange": "#F76B1C",
          "avatar-purple": "#9180C1",
          // Grid / editor tokens
          "bg-ribbon": "#FAFBFC",
          "bg-grid": "#FFFFFF",
          "bg-grid-header": "#F5F6F7",
          "border-grid": "#D8DBE0",
          "border-grid-active": "#1AB17C",
          "selected-cell": "#E8F2EC",
          "selection-outline": "#1AB17C",
          error: "#F53F3F",
          warning: "#FF7D00",
          success: "#00B42A",
        },
      },
      fontFamily: {
        wps: [
          "Manrope",
          "Poppins",
          '"Noto Sans"',
          '"Segoe UI"',
          "Avenir",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        "wps-card":
          "0 1px 2px 0 rgba(0, 0, 0, 0.04), 0 4px 16px 0 rgba(0, 0, 0, 0.05)",
        "wps-sidebar-item": "inset 3px 0 0 0 #2D7BFF",
      },
    },
  },
  plugins: [],
};

export default config;
