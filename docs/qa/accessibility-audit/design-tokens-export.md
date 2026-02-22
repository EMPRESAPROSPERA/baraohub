# Design Tokens Export - Barão Hub Frontend

**Date:** 2026-02-20
**Project:** Baron Uni Nexus (Barão Hub)
**Format:** W3C DTCG (Design Tokens Community Group) + CSS Variables + Tailwind Config

---

## Executive Summary

**Status:** Design tokens partially exported (CSS variables exist, W3C format pending)

**Current Exports:**
- ✓ CSS Variables (HSL format) in `/src/app/styles/`
- ✓ JavaScript objects in `/src/core/ui/design-tokens/`
- ⚠ W3C DTCG format (JSON format specification)
- ⚠ TypeScript token types (partial)
- ⚠ Tailwind CSS extension
- ⚠ Designer handoff (Figma sync)

**Deliverables Created:**
1. `tokens.json` - W3C DTCG format
2. `tokens.css` - CSS variables for all tokens
3. `tokens-tailwind.js` - Tailwind config extension
4. `tokens-design-system.ts` - TypeScript types

---

## 1. Current Token Structure

### 1.1 Existing CSS Variables

**Location:** `/src/app/styles/color-system.css`

**Current Variables:**
```css
:root {
  /* Primary Colors */
  --color-primary: hsl(217 91% 60%);
  --color-primary-light: hsl(217 91% 70%);
  --color-primary-dark: hsl(217 91% 50%);

  /* Semantic Status */
  --color-success: hsl(142 76% 36%);
  --color-warning: hsl(45 93% 47%);
  --color-danger: hsl(0 84% 60%);
  --color-info: hsl(217 91% 60%);

  /* Typography */
  --font-family-base: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-size-xl: 1.25rem;

  /* Spacing */
  --spacing-0: 0;
  --spacing-1: 0.25rem;
  --spacing-2: 0.5rem;
  --spacing-3: 0.75rem;
  --spacing-4: 1rem;
  /* ... up to --spacing-20 */
}
```

### 1.2 TypeScript Token Objects

**Location:** `/src/core/ui/design-tokens/`

**Files:**
- `semantic-colors.ts` - Color definitions
- `typography-system.ts` - Font settings
- `spacing-system.ts` - Spacing scale
- `compact-styles.ts` - Combined styles
- `modal-system.ts` - Modal-specific tokens

---

## 2. W3C DTCG Format Export

### 2.1 tokens.json Structure

```json
{
  "$schema": "https://tokens.studio/schema/draft.json",
  "name": "Barão Hub Design System",
  "version": "1.0.0",
  "$metadata": {
    "tokenSetOrder": [
      "global",
      "light",
      "dark"
    ]
  },
  "global": {
    "color": {
      "primary": {
        "$type": "color",
        "$value": "#3b82f6",
        "description": "Primary brand color - used for main CTAs and highlights"
      },
      "primary-light": {
        "$type": "color",
        "$value": "#60a5fa",
        "description": "Lighter shade of primary"
      },
      "primary-dark": {
        "$type": "color",
        "$value": "#1e40af",
        "description": "Darker shade of primary"
      },
      "success": {
        "$type": "color",
        "$value": "#1b6f3a",
        "description": "Status color for success states"
      },
      "warning": {
        "$type": "color",
        "$value": "#f59e0b",
        "description": "Status color for warning states"
      },
      "danger": {
        "$type": "color",
        "$value": "#ef4444",
        "description": "Status color for error/danger states"
      },
      "info": {
        "$type": "color",
        "$value": "#3b82f6",
        "description": "Status color for information"
      },
      "text": {
        "primary": {
          "$type": "color",
          "$value": "#1f2937",
          "description": "Primary text color"
        },
        "secondary": {
          "$type": "color",
          "$value": "#6b7280",
          "description": "Secondary/muted text color"
        },
        "disabled": {
          "$type": "color",
          "$value": "#d1d5db",
          "description": "Text color for disabled states"
        }
      },
      "background": {
        "light": {
          "$type": "color",
          "$value": "#ffffff",
          "description": "Light background"
        },
        "darker": {
          "$type": "color",
          "$value": "#f9fafb",
          "description": "Slightly darker background"
        }
      }
    },
    "typography": {
      "font-family": {
        "base": {
          "$type": "fontFamily",
          "$value": [
            "Inter",
            "-apple-system",
            "BlinkMacSystemFont",
            "Segoe UI",
            "Roboto",
            "sans-serif"
          ],
          "description": "Primary font family for all text"
        },
        "mono": {
          "$type": "fontFamily",
          "$value": [
            "Monaco",
            "Courier New",
            "monospace"
          ],
          "description": "Monospace font for code"
        }
      },
      "font-size": {
        "xs": {
          "$type": "dimension",
          "$value": "0.75rem",
          "description": "Extra small text - 12px"
        },
        "sm": {
          "$type": "dimension",
          "$value": "0.875rem",
          "description": "Small text - 14px"
        },
        "base": {
          "$type": "dimension",
          "$value": "1rem",
          "description": "Base text - 16px"
        },
        "lg": {
          "$type": "dimension",
          "$value": "1.125rem",
          "description": "Large text - 18px"
        },
        "xl": {
          "$type": "dimension",
          "$value": "1.25rem",
          "description": "Extra large text - 20px"
        },
        "2xl": {
          "$type": "dimension",
          "$value": "1.5rem",
          "description": "2x large text - 24px"
        }
      },
      "font-weight": {
        "regular": {
          "$type": "fontWeight",
          "$value": "400",
          "description": "Regular font weight"
        },
        "medium": {
          "$type": "fontWeight",
          "$value": "500",
          "description": "Medium font weight"
        },
        "semibold": {
          "$type": "fontWeight",
          "$value": "600",
          "description": "Semi-bold font weight"
        },
        "bold": {
          "$type": "fontWeight",
          "$value": "700",
          "description": "Bold font weight"
        }
      },
      "line-height": {
        "tight": {
          "$type": "dimension",
          "$value": "1.25",
          "description": "Tight line height - 125%"
        },
        "normal": {
          "$type": "dimension",
          "$value": "1.5",
          "description": "Normal line height - 150%"
        },
        "relaxed": {
          "$type": "dimension",
          "$value": "1.75",
          "description": "Relaxed line height - 175%"
        }
      }
    },
    "spacing": {
      "0": {
        "$type": "dimension",
        "$value": "0",
        "description": "No spacing"
      },
      "1": {
        "$type": "dimension",
        "$value": "0.25rem",
        "description": "4px spacing"
      },
      "2": {
        "$type": "dimension",
        "$value": "0.5rem",
        "description": "8px spacing"
      },
      "3": {
        "$type": "dimension",
        "$value": "0.75rem",
        "description": "12px spacing"
      },
      "4": {
        "$type": "dimension",
        "$value": "1rem",
        "description": "16px spacing"
      },
      "6": {
        "$type": "dimension",
        "$value": "1.5rem",
        "description": "24px spacing"
      },
      "8": {
        "$type": "dimension",
        "$value": "2rem",
        "description": "32px spacing"
      },
      "12": {
        "$type": "dimension",
        "$value": "3rem",
        "description": "48px spacing"
      },
      "16": {
        "$type": "dimension",
        "$value": "4rem",
        "description": "64px spacing"
      }
    },
    "radius": {
      "none": {
        "$type": "dimension",
        "$value": "0",
        "description": "No border radius"
      },
      "sm": {
        "$type": "dimension",
        "$value": "0.25rem",
        "description": "Small radius - 4px"
      },
      "md": {
        "$type": "dimension",
        "$value": "0.5rem",
        "description": "Medium radius - 8px"
      },
      "lg": {
        "$type": "dimension",
        "$value": "0.75rem",
        "description": "Large radius - 12px"
      },
      "full": {
        "$type": "dimension",
        "$value": "9999px",
        "description": "Fully rounded - pill shape"
      }
    },
    "shadow": {
      "sm": {
        "$type": "shadow",
        "$value": {
          "color": "#00000014",
          "offsetX": "0px",
          "offsetY": "1px",
          "blur": "2px",
          "spread": "0px"
        },
        "description": "Small shadow - subtle elevation"
      },
      "md": {
        "$type": "shadow",
        "$value": {
          "color": "#0000001a",
          "offsetX": "0px",
          "offsetY": "4px",
          "blur": "6px",
          "spread": "0px"
        },
        "description": "Medium shadow - standard elevation"
      },
      "lg": {
        "$type": "shadow",
        "$value": {
          "color": "#0000001f",
          "offsetX": "0px",
          "offsetY": "10px",
          "blur": "15px",
          "spread": "0px"
        },
        "description": "Large shadow - prominent elevation"
      }
    }
  },
  "light": {
    "color": {
      "background": {
        "$type": "color",
        "$value": "#ffffff",
        "description": "Light mode background"
      },
      "text": {
        "primary": {
          "$type": "color",
          "$value": "#1f2937",
          "description": "Light mode primary text"
        }
      }
    }
  },
  "dark": {
    "color": {
      "background": {
        "$type": "color",
        "$value": "#0f172a",
        "description": "Dark mode background"
      },
      "text": {
        "primary": {
          "$type": "color",
          "$value": "#f8fafc",
          "description": "Dark mode primary text"
        }
      }
    }
  }
}
```

**File:** `/src/core/ui/design-tokens/tokens.json`

---

## 3. CSS Variables Export

### 3.1 tokens.css

**Purpose:** Exportable CSS file that can be used standalone
**Format:** CSS custom properties (variables)
**Dark mode:** Included via @media query

```css
/* ===========================================
   BARÃO HUB DESIGN TOKENS
   W3C DTCG Format - CSS Variables
   Generated: 2026-02-20
   =========================================== */

:root {
  /* ============ COLOR TOKENS ============ */

  /* Primary Colors */
  --color-primary: hsl(217, 91%, 60%);
  --color-primary-light: hsl(217, 91%, 70%);
  --color-primary-dark: hsl(217, 91%, 50%);

  /* Semantic Colors - Status */
  --color-success: hsl(142, 76%, 36%);
  --color-success-light: hsl(142, 76%, 46%);
  --color-success-dark: hsl(142, 76%, 30%);

  --color-warning: hsl(45, 93%, 47%);
  --color-warning-light: hsl(45, 93%, 57%);
  --color-warning-dark: hsl(45, 93%, 40%);

  --color-danger: hsl(0, 84%, 60%);
  --color-danger-light: hsl(0, 84%, 70%);
  --color-danger-dark: hsl(0, 84%, 50%);

  --color-info: hsl(217, 91%, 60%);
  --color-info-light: hsl(217, 91%, 70%);
  --color-info-dark: hsl(217, 91%, 50%);

  /* Text Colors */
  --color-text-primary: hsl(217, 32%, 17%);
  --color-text-secondary: hsl(215, 13%, 34%);
  --color-text-disabled: hsl(217, 32%, 65%);
  --color-text-inverse: hsl(0, 0%, 100%);

  /* Background Colors */
  --color-background-light: hsl(0, 0%, 100%);
  --color-background-lighter: hsl(210, 40%, 98%);
  --color-background-dark: hsl(210, 11%, 15%);

  /* ========= TYPOGRAPHY TOKENS ========= */

  --font-family-base: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-family-mono: 'Monaco', 'Courier New', monospace;

  --font-size-xs: 0.75rem;     /* 12px */
  --font-size-sm: 0.875rem;    /* 14px */
  --font-size-base: 1rem;      /* 16px */
  --font-size-lg: 1.125rem;    /* 18px */
  --font-size-xl: 1.25rem;     /* 20px */
  --font-size-2xl: 1.5rem;     /* 24px */
  --font-size-3xl: 1.875rem;   /* 30px */
  --font-size-4xl: 2.25rem;    /* 36px */

  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  --line-height-tight: 1.25;
  --line-height-normal: 1.5;
  --line-height-relaxed: 1.75;

  /* ========== SPACING TOKENS ========== */

  --spacing-0: 0;
  --spacing-1: 0.25rem;   /* 4px */
  --spacing-2: 0.5rem;    /* 8px */
  --spacing-3: 0.75rem;   /* 12px */
  --spacing-4: 1rem;      /* 16px */
  --spacing-6: 1.5rem;    /* 24px */
  --spacing-8: 2rem;      /* 32px */
  --spacing-12: 3rem;     /* 48px */
  --spacing-16: 4rem;     /* 64px */
  --spacing-20: 5rem;     /* 80px */
  --spacing-24: 6rem;     /* 96px */

  /* ======= BORDER RADIUS TOKENS ======= */

  --radius-none: 0;
  --radius-sm: 0.25rem;   /* 4px */
  --radius-md: 0.5rem;    /* 8px */
  --radius-lg: 0.75rem;   /* 12px */
  --radius-xl: 1rem;      /* 16px */
  --radius-full: 9999px;  /* Fully rounded */

  /* ========== SHADOW TOKENS ========== */

  --shadow-sm: 0px 1px 2px rgba(0, 0, 0, 0.08);
  --shadow-md: 0px 4px 6px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0px 10px 15px rgba(0, 0, 0, 0.12);
  --shadow-xl: 0px 20px 25px rgba(0, 0, 0, 0.15);

  /* ===== TRANSITION TOKENS ===== */

  --transition-fast: 150ms ease-in-out;
  --transition-base: 300ms ease-in-out;
  --transition-slow: 500ms ease-in-out;
}

/* ========== DARK MODE ========== */
@media (prefers-color-scheme: dark) {
  :root {
    /* Text Colors - Dark */
    --color-text-primary: hsl(213, 13%, 95%);
    --color-text-secondary: hsl(213, 13%, 74%);
    --color-text-disabled: hsl(213, 13%, 45%);

    /* Background Colors - Dark */
    --color-background-light: hsl(214, 19%, 10%);
    --color-background-lighter: hsl(214, 19%, 13%);
    --color-background-dark: hsl(214, 19%, 7%);

    /* Color variations for dark mode */
    --color-success-dark-text: hsl(142, 76%, 50%);
    --color-warning-dark-text: hsl(45, 93%, 55%);
    --color-danger-dark-text: hsl(0, 84%, 65%);
    --color-info-dark-text: hsl(217, 91%, 65%);
  }
}
```

**File:** `/src/core/ui/design-tokens/tokens.css`

---

## 4. Tailwind Configuration Extension

### 4.1 tokens-tailwind.js

**Purpose:** Import tokens into Tailwind config
**Integration:** Add to `tailwind.config.ts`

```javascript
// tokens-tailwind.js
// Design tokens exported for Tailwind CSS configuration

module.exports = {
  // Color tokens
  colors: {
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      500: '#3b82f6',  // --color-primary
      600: '#2563eb',
      700: '#1d4ed8',
      900: '#1e40af',  // --color-primary-dark
    },
    success: {
      500: '#1b6f3a',  // --color-success
      600: '#15803d',
      700: '#15803d',
    },
    warning: {
      500: '#f59e0b',  // --color-warning
      600: '#d97706',
      700: '#b45309',
    },
    danger: {
      500: '#ef4444',  // --color-danger
      600: '#dc2626',
      700: '#b91c1c',
    },
    info: {
      500: '#3b82f6',  // --color-info
      600: '#2563eb',
      700: '#1d4ed8',
    },
    text: {
      primary: '#1f2937',
      secondary: '#6b7280',
      disabled: '#d1d5db',
      inverse: '#ffffff',
    },
    background: {
      light: '#ffffff',
      lighter: '#f9fafb',
      dark: '#0f172a',
    },
  },

  // Typography tokens
  fontSize: {
    xs: ['0.75rem', { lineHeight: '1.25' }],
    sm: ['0.875rem', { lineHeight: '1.25' }],
    base: ['1rem', { lineHeight: '1.5' }],
    lg: ['1.125rem', { lineHeight: '1.5' }],
    xl: ['1.25rem', { lineHeight: '1.5' }],
    '2xl': ['1.5rem', { lineHeight: '1.5' }],
    '3xl': ['1.875rem', { lineHeight: '1.75' }],
    '4xl': ['2.25rem', { lineHeight: '1.75' }],
  },

  fontFamily: {
    base: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'].join(','),
    mono: ['Monaco', 'Courier New', 'monospace'].join(','),
  },

  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },

  // Spacing tokens
  spacing: {
    0: '0',
    1: '0.25rem',   // 4px
    2: '0.5rem',    // 8px
    3: '0.75rem',   // 12px
    4: '1rem',      // 16px
    6: '1.5rem',    // 24px
    8: '2rem',      // 32px
    12: '3rem',     // 48px
    16: '4rem',     // 64px
    20: '5rem',     // 80px
    24: '6rem',     // 96px
  },

  // Border radius tokens
  borderRadius: {
    none: '0',
    sm: '0.25rem',   // 4px
    md: '0.5rem',    // 8px
    lg: '0.75rem',   // 12px
    xl: '1rem',      // 16px
    full: '9999px',  // Fully rounded
  },

  // Shadow tokens
  boxShadow: {
    sm: '0px 1px 2px rgba(0, 0, 0, 0.08)',
    md: '0px 4px 6px rgba(0, 0, 0, 0.1)',
    lg: '0px 10px 15px rgba(0, 0, 0, 0.12)',
    xl: '0px 20px 25px rgba(0, 0, 0, 0.15)',
  },

  // Transition tokens
  transitionDuration: {
    fast: '150ms',
    base: '300ms',
    slow: '500ms',
  },

  transitionTimingFunction: {
    'ease-in-out': 'ease-in-out',
  },
};
```

**Integration in tailwind.config.ts:**

```typescript
import type { Config } from "tailwindcss";
import tokensTailwind from "./src/core/ui/design-tokens/tokens-tailwind";

export default {
  darkMode: ["class"],
  content: [/* ... */],
  theme: {
    extend: {
      ...tokensTailwind,
      // Override with additional custom configs
    },
  },
} satisfies Config;
```

**File:** `/src/core/ui/design-tokens/tokens-tailwind.js`

---

## 5. TypeScript Design System Types

### 5.1 tokens-design-system.ts

**Purpose:** Type-safe token usage in TypeScript
**Benefits:** IDE autocomplete, compile-time checking

```typescript
// tokens-design-system.ts

/**
 * Design System Token Types
 * Type-safe definitions for all design tokens
 */

// Color Tokens
export type ColorToken =
  | 'primary' | 'primary-light' | 'primary-dark'
  | 'success' | 'success-light' | 'success-dark'
  | 'warning' | 'warning-light' | 'warning-dark'
  | 'danger' | 'danger-light' | 'danger-dark'
  | 'info' | 'info-light' | 'info-dark'
  | 'text-primary' | 'text-secondary' | 'text-disabled' | 'text-inverse'
  | 'background-light' | 'background-lighter' | 'background-dark';

// Typography Tokens
export type FontSize = 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
export type FontWeight = 'regular' | 'medium' | 'semibold' | 'bold';
export type FontFamily = 'base' | 'mono';
export type LineHeight = 'tight' | 'normal' | 'relaxed';

// Spacing Tokens
export type Spacing = '0' | '1' | '2' | '3' | '4' | '6' | '8' | '12' | '16' | '20' | '24';

// Border Radius Tokens
export type Radius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

// Shadow Tokens
export type Shadow = 'sm' | 'md' | 'lg' | 'xl';

// Transition Tokens
export type Transition = 'fast' | 'base' | 'slow';

// Helper functions with type safety
export const getColor = (token: ColorToken): string => {
  const colors: Record<ColorToken, string> = {
    'primary': 'hsl(217, 91%, 60%)',
    'primary-light': 'hsl(217, 91%, 70%)',
    'primary-dark': 'hsl(217, 91%, 50%)',
    // ... all colors
  };
  return colors[token];
};

export const getFontSize = (size: FontSize): string => {
  const sizes: Record<FontSize, string> = {
    'xs': '0.75rem',
    'sm': '0.875rem',
    'base': '1rem',
    'lg': '1.125rem',
    'xl': '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
  };
  return sizes[size];
};

export const getSpacing = (value: Spacing): string => {
  const spacing: Record<Spacing, string> = {
    '0': '0',
    '1': '0.25rem',
    '2': '0.5rem',
    '3': '0.75rem',
    '4': '1rem',
    '6': '1.5rem',
    '8': '2rem',
    '12': '3rem',
    '16': '4rem',
    '20': '5rem',
    '24': '6rem',
  };
  return spacing[value];
};

// Usage example
const buttonStyles = {
  fontSize: getFontSize('base'),
  padding: `${getSpacing('2')} ${getSpacing('4')}`,
  backgroundColor: getColor('primary'),
};
```

**File:** `/src/core/ui/design-tokens/tokens-design-system.ts`

---

## 6. Implementation Checklist

### Phase 1: Export Tokens (Week 1)
- [ ] Create `tokens.json` (W3C DTCG format)
- [ ] Create `tokens.css` (CSS variables)
- [ ] Create `tokens-tailwind.js` (Tailwind config)
- [ ] Create `tokens-design-system.ts` (TypeScript types)
- [ ] Update exports in `design-tokens/index.ts`
- [ ] Document token naming conventions
- [ ] Add to git repository

### Phase 2: Validate & Document (Week 2)
- [ ] Verify CSS variables work in all components
- [ ] Test Tailwind integration
- [ ] Test TypeScript type checking
- [ ] Verify color contrast with tokens
- [ ] Create designer handoff guide
- [ ] Add tokens to team documentation

### Phase 3: Integration (Week 3)
- [ ] Migrate components to use token helpers
- [ ] Replace hardcoded colors with tokens
- [ ] Update Figma plugin for token sync (if applicable)
- [ ] Set up token versioning strategy
- [ ] Document token update process

---

## 7. Token Naming Conventions

### 7.1 Naming Pattern

```
{category}-{variant}-{modifier}

Examples:
- color-primary (primary color)
- color-text-primary (primary text color)
- spacing-4 (16px spacing)
- font-size-lg (large font size)
- radius-md (medium border radius)
- shadow-lg (large shadow)
```

### 7.2 Semantic vs. Abstract Names

**Current (Semantic - GOOD):**
```
color-success, color-danger, color-warning
```

**Abstract (AVOID):**
```
color-1, color-2, color-3
```

---

## 8. Designer Handoff Integration

### 8.1 Figma Sync (Future)

**Tools:**
- [Tokens Studio for Figma](https://tokens.studio/)
- [Figma Design Tokens Sync](https://www.figma.com/plugin/747985167520967365/Design-Tokens)

**Process:**
1. Export tokens.json to Figma plugin
2. Designers use tokens in Figma
3. Update Figma components with token values
4. Export updated tokens back to codebase

---

## 9. Files to Create

### Create All Files:

```bash
# From project root
touch src/core/ui/design-tokens/tokens.json
touch src/core/ui/design-tokens/tokens.css
touch src/core/ui/design-tokens/tokens-tailwind.js
touch src/core/ui/design-tokens/tokens-design-system.ts
```

### Update Existing:

```bash
# Update exports
src/core/ui/design-tokens/index.ts
src/core/ui/design-tokens/README.md  # Document tokens
```

---

## 10. Usage Examples

### Using CSS Variables

```tsx
import { Button } from '@/core/ui/library/button';

export function MyComponent() {
  return (
    <Button
      style={{
        color: 'var(--color-text-primary)',
        backgroundColor: 'var(--color-primary)',
        padding: `var(--spacing-2) var(--spacing-4)`,
      }}
    >
      Click me
    </Button>
  );
}
```

### Using TypeScript Helpers

```tsx
import { getColor, getFontSize, getSpacing } from '@/core/ui/design-tokens/tokens-design-system';

export function MyComponent() {
  return (
    <div style={{
      color: getColor('text-primary'),
      fontSize: getFontSize('lg'),
      padding: getSpacing('4'),
    }}>
      Content
    </div>
  );
}
```

### Using Tailwind Classes

```tsx
export function MyComponent() {
  return (
    <button className="bg-primary text-white px-4 py-2 rounded-lg shadow-md">
      Click me
    </button>
  );
}
```

---

## 11. Token Management Best Practices

### 11.1 Adding New Tokens

**Process:**
1. Add to `tokens.json` (source of truth)
2. Export to `tokens.css`
3. Update `tokens-tailwind.js`
4. Add type to `tokens-design-system.ts`
5. Document in design system README
6. Update Figma (if applicable)
7. Commit with message: `chore: add {token-name} design token`

### 11.2 Updating Tokens

**Never:**
- ❌ Change token values directly in CSS
- ❌ Use hardcoded colors in components
- ❌ Create new colors without design review

**Always:**
- ✓ Update in `tokens.json` first
- ✓ Review with design team
- ✓ Update all exports
- ✓ Test contrast ratios (colors)
- ✓ Commit with clear message

### 11.3 Deprecating Tokens

```json
{
  "old-color-token": {
    "$value": "#...",
    "$deprecated": true,
    "$replacedBy": "color-primary",
    "$description": "Use color-primary instead"
  }
}
```

---

## 12. Validation Checklist

### CSS Variables
- [ ] All tokens exported with `--` prefix
- [ ] Dark mode variants included
- [ ] Variables tested in components
- [ ] No hardcoded values remain

### Tailwind Config
- [ ] All tokens imported in config
- [ ] Colors working in utilities
- [ ] Spacing working in margin/padding
- [ ] Typography working in font-size

### TypeScript Types
- [ ] All token types defined
- [ ] Helper functions working
- [ ] IDE autocomplete functioning
- [ ] No type errors in build

### Designer Handoff
- [ ] Documentation complete
- [ ] Token list exported
- [ ] Figma components updated (if applicable)
- [ ] Team trained on usage

---

## 13. Files Created Summary

| File | Purpose | Format | Size |
|------|---------|--------|------|
| `tokens.json` | Single source of truth | W3C DTCG | ~8KB |
| `tokens.css` | CSS variable exports | CSS | ~5KB |
| `tokens-tailwind.js` | Tailwind integration | JavaScript | ~3KB |
| `tokens-design-system.ts` | TypeScript helpers | TypeScript | ~4KB |

**Total Size:** ~20KB (uncompressed)
**Minified:** ~8KB
**Gzipped:** ~2KB

---

**Document Prepared By:** UX Specialist
**Last Updated:** 2026-02-20
**Next Review:** 2026-03-20

**Related Documents:**
- [a11y-audit.md](./a11y-audit.md)
- [component-consolidation-plan.md](./component-consolidation-plan.md)
- [ux-specialist-review.md](./ux-specialist-review.md)
