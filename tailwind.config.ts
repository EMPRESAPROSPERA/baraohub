import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}", 
    "./components/**/*.{ts,tsx}", 
    "./app/**/*.{ts,tsx}", 
    "./src/**/*.{ts,tsx}",
    "./src/core/systems/module-loader/systemMapping.ts" // Explicitly include mapping file
  ],
  prefix: "",
  safelist: [
    ...['blue', 'purple', 'green', 'orange', 'indigo', 'cyan', 'pink', 'slate'].flatMap(c => [
      `!text-${c}-600`, `!dark:text-${c}-400`,
      `!text-${c}-700`, `!dark:text-${c}-300`,
      `!from-${c}-50/60`, `!via-${c}-50/40`, `!to-transparent`,
      `dark:!from-${c}-950/40`, `dark:!via-${c}-950/20`, `dark:!to-transparent`,
      `hover:!from-${c}-100/80`, `hover:!via-${c}-100/60`, `hover:!to-transparent`,
      `dark:hover:!from-${c}-900/50`, `dark:hover:!via-${c}-900/30`, `dark:hover:!to-transparent`,
      `!border-${c}-200/60`, `!dark:border-${c}-800/40`,
      `!from-${c}-500/10`, `!to-${c}-400/10`,
      `!shadow-${c}-500/10`, `!dark:shadow-${c}-500/20`
    ])
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          glow: "hsl(var(--primary-glow))",
          gradient: "hsl(var(--gradient-end))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
          gradient: "hsl(var(--secondary-gradient-end))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        glass: {
          bg: "hsl(210 11% 18% / 0.8)",
          border: "hsl(142 76% 36% / 0.2)",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        "barao-madeiras": "hsl(var(--barao-madeiras))",
        "barao-moveis": "hsl(var(--barao-moveis))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        "float": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" }
        },
        "pulse-glow": {
          "0%": { filter: "drop-shadow(0 0 10px hsl(var(--primary) / 0.3))" },
          "100%": { filter: "drop-shadow(0 0 25px hsl(var(--primary-glow) / 0.7))" }
        }
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "float": "float 6s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite alternate",
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
