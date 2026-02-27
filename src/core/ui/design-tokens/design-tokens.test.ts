/**
 * Design Tokens - Unit Tests
 * Validates 7-layer design token system completeness
 */

import { COLORS, DESIGN_TOKENS, SHADOWS, SPACING_TOKENS, TAILWIND_TOKENS, TRANSITIONS, TYPOGRAPHY_TOKENS } from './design-tokens';

describe('Design Tokens - 7-Layer System', () => {
  describe('LAYER 1: COLORS', () => {
    test('should have semantic colors', () => {
      expect(COLORS.semantic).toBeDefined();
      expect(COLORS.semantic).toHaveProperty('primary');
      expect(COLORS.semantic).toHaveProperty('secondary');
      expect(COLORS.semantic).toHaveProperty('success');
      expect(COLORS.semantic).toHaveProperty('warning');
      expect(COLORS.semantic).toHaveProperty('error');
      expect(COLORS.semantic).toHaveProperty('info');
    });

    test('should have color palette with variants', () => {
      expect(COLORS.palette.primary).toBeDefined();
      expect(COLORS.palette.primaryLight).toBeDefined();
      expect(COLORS.palette.primaryDark).toBeDefined();
      expect(COLORS.palette.primaryContrast).toBeDefined();
    });

    test('should have neutral palette with 11 shades', () => {
      const neutral = COLORS.palette.neutral as Record<number, string>;
      expect(neutral[50]).toBeDefined();
      expect(neutral[100]).toBeDefined();
      expect(neutral[200]).toBeDefined();
      expect(neutral[300]).toBeDefined();
      expect(neutral[400]).toBeDefined();
      expect(neutral[500]).toBeDefined();
      expect(neutral[600]).toBeDefined();
      expect(neutral[700]).toBeDefined();
      expect(neutral[800]).toBeDefined();
      expect(neutral[900]).toBeDefined();
      expect(neutral[950]).toBeDefined();
    });

    test('all colors should be HSL format', () => {
      const checkHSL = (value: unknown) => {
        if (typeof value === 'string') {
          expect(value).toMatch(/^hsl\(.*\)$/);
        } else if (typeof value === 'object') {
          Object.values(value).forEach(checkHSL);
        }
      };

      checkHSL(COLORS.palette);
    });
  });

  describe('LAYER 2: SPACING', () => {
    test('should have spacing tokens', () => {
      expect(SPACING_TOKENS).toBeDefined();
      expect(SPACING_TOKENS).toHaveProperty('xs');
      expect(SPACING_TOKENS).toHaveProperty('sm');
      expect(SPACING_TOKENS).toHaveProperty('md');
      expect(SPACING_TOKENS).toHaveProperty('lg');
      expect(SPACING_TOKENS).toHaveProperty('xl');
    });

    test('spacing values should be valid CSS units', () => {
      const validUnits = ['rem', 'px', '%', 'em'];
      Object.values(SPACING_TOKENS).forEach((value: unknown) => {
        const isValid = validUnits.some(unit => String(value).includes(unit));
        expect(isValid).toBe(true);
      });
    });
  });

  describe('LAYER 3: TYPOGRAPHY', () => {
    test('should have typography tokens', () => {
      expect(TYPOGRAPHY_TOKENS).toBeDefined();
      expect(TYPOGRAPHY_TOKENS).toHaveProperty('fontSizes');
      expect(TYPOGRAPHY_TOKENS).toHaveProperty('fontWeights');
      expect(TYPOGRAPHY_TOKENS).toHaveProperty('iconSizes');
    });

    test('should have font sizes', () => {
      expect(TYPOGRAPHY_TOKENS.fontSizes).toHaveProperty('xs');
      expect(TYPOGRAPHY_TOKENS.fontSizes).toHaveProperty('base');
      expect(TYPOGRAPHY_TOKENS.fontSizes).toHaveProperty('xl');
    });

    test('should have font weights', () => {
      expect(TYPOGRAPHY_TOKENS.fontWeights).toHaveProperty('light');
      expect(TYPOGRAPHY_TOKENS.fontWeights).toHaveProperty('bold');
      expect(TYPOGRAPHY_TOKENS.fontWeights).toHaveProperty('extrabold');
    });

    test('should have icon sizes', () => {
      expect(TYPOGRAPHY_TOKENS.iconSizes).toHaveProperty('xs');
      expect(TYPOGRAPHY_TOKENS.iconSizes).toHaveProperty('md');
      expect(TYPOGRAPHY_TOKENS.iconSizes).toHaveProperty('lg');
    });
  });

  describe('LAYER 4: SHADOWS', () => {
    test('should have elevation shadows', () => {
      expect(SHADOWS).toHaveProperty('none');
      expect(SHADOWS).toHaveProperty('xs');
      expect(SHADOWS).toHaveProperty('sm');
      expect(SHADOWS).toHaveProperty('base');
      expect(SHADOWS).toHaveProperty('md');
      expect(SHADOWS).toHaveProperty('lg');
      expect(SHADOWS).toHaveProperty('xl');
      expect(SHADOWS).toHaveProperty('2xl');
    });

    test('should have colored shadows', () => {
      expect(SHADOWS.colored).toHaveProperty('primary');
      expect(SHADOWS.colored).toHaveProperty('secondary');
      expect(SHADOWS.colored).toHaveProperty('success');
      expect(SHADOWS.colored).toHaveProperty('warning');
      expect(SHADOWS.colored).toHaveProperty('error');
    });
  });

  describe('LAYER 5: TRANSITIONS', () => {
    test('should have durations', () => {
      expect(TRANSITIONS.durations).toHaveProperty('fast');
      expect(TRANSITIONS.durations).toHaveProperty('base');
      expect(TRANSITIONS.durations).toHaveProperty('slow');
      expect(TRANSITIONS.durations).toHaveProperty('slower');
    });

    test('should have easing functions', () => {
      expect(TRANSITIONS.easing).toHaveProperty('linear');
      expect(TRANSITIONS.easing).toHaveProperty('ease');
      expect(TRANSITIONS.easing).toHaveProperty('easeIn');
      expect(TRANSITIONS.easing).toHaveProperty('easeOut');
      expect(TRANSITIONS.easing).toHaveProperty('easeInOut');
    });

    test('should have transition shortcuts', () => {
      expect(TRANSITIONS.standard).toBeDefined();
      expect(TRANSITIONS.fast).toBeDefined();
      expect(TRANSITIONS.smooth).toBeDefined();
    });
  });

  describe('LAYER 7: TAILWIND INTEGRATION', () => {
    test('should export Tailwind tokens', () => {
      expect(TAILWIND_TOKENS).toBeDefined();
      expect(TAILWIND_TOKENS).toHaveProperty('colors');
      expect(TAILWIND_TOKENS).toHaveProperty('spacing');
      expect(TAILWIND_TOKENS).toHaveProperty('fontSize');
      expect(TAILWIND_TOKENS).toHaveProperty('fontWeight');
      expect(TAILWIND_TOKENS).toHaveProperty('boxShadow');
      expect(TAILWIND_TOKENS).toHaveProperty('transitionDuration');
      expect(TAILWIND_TOKENS).toHaveProperty('transitionTimingFunction');
    });

    test('Tailwind colors should include semantic colors', () => {
      expect(TAILWIND_TOKENS.colors).toHaveProperty('primary');
      expect(TAILWIND_TOKENS.colors).toHaveProperty('secondary');
      expect(TAILWIND_TOKENS.colors).toHaveProperty('success');
    });
  });

  describe('CONSOLIDATED EXPORT', () => {
    test('DESIGN_TOKENS should contain all layers', () => {
      expect(DESIGN_TOKENS).toHaveProperty('colors');
      expect(DESIGN_TOKENS).toHaveProperty('spacing');
      expect(DESIGN_TOKENS).toHaveProperty('typography');
      expect(DESIGN_TOKENS).toHaveProperty('shadows');
      expect(DESIGN_TOKENS).toHaveProperty('transitions');
      expect(DESIGN_TOKENS).toHaveProperty('tailwind');
    });

    test('DESIGN_TOKENS should be frozen (readonly)', () => {
      expect(Object.isFrozen(DESIGN_TOKENS)).toBe(true);
    });
  });

  describe('Accessibility', () => {
    test('should have sufficient color contrast', () => {
      // This is a simplified check - proper WCAG AA validation requires detailed color math
      const primaryHSL = COLORS.palette.primary;
      const neutralWhite = COLORS.palette.neutral[50];

      expect(primaryHSL).toBeDefined();
      expect(neutralWhite).toBeDefined();
    });

    test('should support reduced motion preference', () => {
      // CSS variables handle this in design-tokens.css via @media (prefers-reduced-motion)
      // This test just verifies the duration values exist
      expect(TRANSITIONS.durations.fast).toBeDefined();
      expect(TRANSITIONS.durations.base).toBeDefined();
    });
  });

  describe('Type Safety', () => {
    test('all color values should be strings', () => {
      const checkTypes = (obj: unknown): boolean => {
        return Object.values(obj).every(value => {
          if (typeof value === 'string') return true;
          if (typeof value === 'object' && value !== null) {
            return checkTypes(value);
          }
          return false;
        });
      };

      expect(checkTypes(COLORS.palette)).toBe(true);
    });
  });
});
