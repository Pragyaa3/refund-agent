/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'JetBrains Mono'", "'Fira Code'", "monospace"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#0a0a0f",
        surface: "#111118",
        panel: "#16161f",
        border: "#1e1e2e",
        muted: "#2a2a3d",
        ghost: "#3d3d55",
        dim: "#6b6b8a",
        soft: "#9898b8",
        text: "#e2e2f0",
        bright: "#ffffff",
        emerald: "#00d68f",
        amber: "#f59e0b",
        rose: "#f43f5e",
        violet: "#7c3aed",
        sky: "#38bdf8",
      },
      animation: {
        "pulse-dot": "pulse 1.4s ease-in-out infinite",
        "slide-in": "slideIn 0.2s ease-out",
        "fade-up": "fadeUp 0.3s ease-out",
      },
      keyframes: {
        slideIn: { from: { opacity: 0, transform: "translateX(8px)" }, to: { opacity: 1, transform: "translateX(0)" } },
        fadeUp: { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "translateY(0)" } },
      },
    },
  },
  plugins: [],
};
