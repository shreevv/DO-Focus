/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: "#6B9AC4",
          hover: "#7DABD4",
          foreground: "#0C0E13",
          muted: "#203042",
        },
        success: {
          DEFAULT: "#68A883",
          foreground: "#0C1812",
          muted: "#13221A",
        },
        warning: {
          DEFAULT: "#C99A5B",
          foreground: "#1E1608",
          muted: "#261E13",
        },
        error: {
          DEFAULT: "#EE7D77",
          foreground: "#490106",
          muted: "#2A1617",
        },
        surface: {
          DEFAULT: "#0C0E13",
          low: "#10131A",
          card: "#161A22",
          high: "#1A202B",
          highest: "#1F2633",
        },
        ink: {
          DEFAULT: "#DFE5F7",
          variant: "#A5ABBC",
          muted: "#7D8496",
        },
        line: {
          DEFAULT: "#2B3240",
          subtle: "#1E2430",
          strong: "#6F7585",
        },
      },
      fontFamily: {
        headline: ["Archivo", "Segoe UI", "system-ui", "sans-serif"],
        body: ["Commissioner", "Segoe UI", "system-ui", "sans-serif"],
        mono: ["Spline Sans Mono", "Cascadia Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "8px",
        lg: "10px",
      },
      spacing: {
        sidebar: "216px",
      },
      transitionDuration: {
        state: "120ms",
      },
    },
  },
  plugins: [],
};
