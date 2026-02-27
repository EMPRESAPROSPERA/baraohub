
// Core Types for Responsive & Hover Support
export type ResponsiveValue<T> = {
    desktop: T;
    tablet?: T;
    phone?: T;
};

export type HoverValue<T> = {
    default: T;
    hover?: T;
};

// Generic Wrapper for any attribute
export type WoodAttribute<T> = {
    default: T | ResponsiveValue<T>; // Default can be a simple value OR responsive object
    hover?: T; // Hover value
    responsive?: boolean; // Flag to enable responsive UI
    hoverEnabled?: boolean; // Flag to enable hover UI
};

// Helper to create attributes
const attr = <T>(defaultValue: T, responsive: boolean = false, hover: boolean = false): { default: unknown } => {
    return {
        default: defaultValue, // Tiptap stores this as the raw JSON value
    };
};

export const defaultWoodModuleAttributes = {
      // Spacing - Responsive Required
      paddingTop: attr(10, true, true),
      paddingBottom: attr(10, true, true),
      paddingLeft: attr(10, true, true),
      paddingRight: attr(10, true, true),
      marginTop: attr(0, true, true),
      marginBottom: attr(10, true, true),
      marginLeft: attr(0, true, true),
      marginRight: attr(0, true, true),
      
      // Typography - Body
      bodyFont: attr('Open Sans'),
      bodyFontSize: attr('14px', true, true),
      bodyTextColor: attr('#666666', false, true),
      bodyLineHeight: attr('1.7em', true),
      bodyLetterSpacing: attr('0px', true),
      bodyFontWeight: attr('400'),
      bodyFontStyle: attr('normal'), // bold, italic, etc.
      bodyTextDecoration: attr('none'),
      textOrientation: attr('left', true), 

      // Typography - Headers
      headerFont: attr('Open Sans'),
      headerFontSize: attr('30px', true, true),
      headerTextColor: attr('#333333', false, true),
      headerLineHeight: attr('1em', true),
      headerLetterSpacing: attr('0px', true),
      headerFontWeight: attr('500'),
      headerFontStyle: attr('normal'),
      headerTextDecoration: attr('none'),
      headerLevel: attr('h1'),

      // Lists (UL/OL)
      ulType: attr('disc'),
      ulPosition: attr('outside'),
      ulItemIndent: attr('0px', true),
      olType: attr('decimal'),
      olPosition: attr('inside'),
      olItemIndent: attr('0px', true),

      // Layout & Sizing
      width: attr('auto', true),
      maxWidth: attr('100%', true),
      minHeight: attr('auto', true),
      maxHeight: attr('none', true),
      height: attr('auto', true),
      alignment: attr('left', true), // Module alignment
      
      // Row Specific
      gutterWidth: attr(3, true), // 1-4
      useCustomGutter: attr(false),
      makeEqual: attr(false),

      // Background - Advanced
      backgroundColor: attr('', false, true),
      backgroundGradient: attr('', false, true),
      backgroundImage: attr('', true), 
      backgroundSize: attr('cover'),
      backgroundPosition: attr('center'),
      backgroundRepeat: attr('no-repeat'),
      backgroundBlend: attr('normal'), // Maps to background-blend-mode
      backgroundVideoMp4: attr(''), // Start of Video support
      backgroundVideoWebm: attr(''),
      backgroundVideoWidth: attr(0),
      backgroundVideoHeight: attr(0),
      backgroundPattern: attr(''), // Pattern ID
      backgroundMask: attr(''), // Mask ID
      
      // Borders - Individual
      radiusTopLeft: attr(0, true),
      radiusTopRight: attr(0, true),
      radiusBottomRight: attr(0, true),
      radiusBottomLeft: attr(0, true),
      borderWidthTop: attr(0, true),
      borderWidthRight: attr(0, true),
      borderWidthBottom: attr(0, true),
      borderWidthLeft: attr(0, true),
      borderColor: attr('#333333', false, true),
      borderStyle: attr('solid'),

      // Box Shadow
      boxShadowStyle: attr('none'), // Preset
      boxShadowHorizontal: attr(0),
      boxShadowVertical: attr(0),
      boxShadowBlur: attr(0),
      boxShadowSpread: attr(0),
      boxShadowColor: attr('rgba(0,0,0,0.3)'),
      boxShadowPosition: attr('outer'),
      innerShadow: attr(false),

      // Filters
      filterHueRotate: attr(0),
      filterSaturate: attr(100),
      filterBrightness: attr(100),
      filterContrast: attr(100),
      filterInvert: attr(0),
      filterSepia: attr(0),
      filterOpacity: attr(100),
      filterBlur: attr(0),
      filterBlendMode: attr('normal'),

      // Transform
      transformScaleX: attr(100, true, true), // %
      transformScaleY: attr(100, true, true),
      transformTranslateX: attr(0, true, true),
      transformTranslateY: attr(0, true, true),
      transformRotateZ: attr(0, true, true),
      transformSkewX: attr(0, true, true),
      transformSkewY: attr(0, true, true),
      transformOriginX: attr('50%'),
      transformOriginY: attr('50%'),

      // Visibility & Misc
      disabledOn: attr([]), // ['phone', 'tablet', 'desktop']
      overflow: attr('visible'),
      zIndex: attr('auto'),
      position: attr('relative'), // static, relative, absolute, fixed
      
      // Dividers (Shape Dividers)
      dividerTopStyle: attr(''), // 'wave', 'slant', etc.
      dividerTopColor: attr('#ffffff'),
      dividerTopHeight: attr(100, true),
      dividerTopFlipH: attr(false),
      dividerTopFlipV: attr(false),
      dividerTopArrangement: attr('below'), // 'above' (over content) or 'below' (under content)

      dividerBottomStyle: attr(''),
      dividerBottomColor: attr('#ffffff'),
      dividerBottomHeight: attr(100, true),
      dividerBottomFlipH: attr(false),
      dividerBottomFlipV: attr(false),
      dividerBottomArrangement: attr('below'),

      // Text Shadow
      textShadowHorizontal: attr(0, true),
      textShadowVertical: attr(0, true),
      textShadowBlur: attr(0, true),
      textShadowColor: attr('rgba(0,0,0,0.3)'),

      // Link Styling
      linkColor: attr('#2563eb'),
      linkDecoration: attr('underline'),
      linkHoverColor: attr('#1d4ed8'),
      linkHoverDecoration: attr('underline'),
      
      // Attributes
      titleAttribute: attr(''),
      altAttribute: attr(''),

      // Advanced
      customCssMain: attr(''),
      customCssBefore: attr(''),
      customCssAfter: attr(''),
      customCss: attr(''), // Legacy/Fallback
      className: attr(''),
      cssId: attr(''),
      adminLabel: attr(''),
};
