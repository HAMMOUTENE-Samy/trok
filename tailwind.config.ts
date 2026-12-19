import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        trok: {
          50: "#eef9f4",
          100: "#d6f0e2",
          200: "#aee0c6",
          300: "#7bcba5",
          400: "#45ae81",
          500: "#279266",
          600: "#1a7452",
          700: "#175d43",
          800: "#154a37",
          900: "#123d2e",
          950: "#08221a"
        },
        ink: {
          50: "#f6f7f8",
          900: "#12161a"
        }
      },
      borderRadius: {
        xl2: "1.25rem"
      }
    }
  },
  plugins: []
};

export default config;
