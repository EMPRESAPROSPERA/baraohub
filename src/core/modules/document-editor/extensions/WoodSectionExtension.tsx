import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodSectionComponent } from '../components/WoodSectionComponent';

export const WoodSectionExtension = Node.create({
  name: 'woodSection',
  group: 'block',

  content: 'woodMultiColumnRow+', // Enforces that Sections only contain Rows

  draggable: true,

  addAttributes() {
    return {
      // Spacing
      paddingTop: { default: 54 },
      paddingBottom: { default: 54 },
      paddingLeft: { default: 20 },
      paddingRight: { default: 20 },
      marginTop: { default: 0 },
      marginBottom: { default: 0 },
      marginLeft: { default: 0 },
      marginRight: { default: 0 },
      
      // Sizing
      width: { default: 'auto' },
      maxWidth: { default: 'none' },
      minHeight: { default: 'auto' },
      maxHeight: { default: 'none' },
      height: { default: 'auto' },
      alignment: { default: 'center' },

      // Background
      backgroundColor: { default: '' },
      backgroundGradient: { default: '' },
      backgroundImage: { default: '' },
      backgroundSize: { default: 'cover' },
      backgroundPosition: { default: 'center' },
      backgroundRepeat: { default: 'no-repeat' },
      backgroundParallax: { default: 'off' },
      backgroundBlend: { default: 'normal' },
      
      // Borders
      radiusTopLeft: { default: 0 },
      radiusTopRight: { default: 0 },
      radiusBottomRight: { default: 0 },
      radiusBottomLeft: { default: 0 },
      borderWidthTop: { default: 0 },
      borderWidthRight: { default: 0 },
      borderWidthBottom: { default: 0 },
      borderWidthLeft: { default: 0 },
      borderColor: { default: '#333333' },
      borderStyle: { default: 'solid' },

      // Box Shadow
      boxShadowHorizontal: { default: 0 },
      boxShadowVertical: { default: 0 },
      boxShadowBlur: { default: 0 },
      boxShadowSpread: { default: 0 },
      boxShadowColor: { default: 'rgba(0,0,0,0.3)' },
      boxShadowPosition: { default: 'outer' },

      // Filters
      filterHueRotate: { default: 0 },
      filterSaturate: { default: 100 },
      filterBrightness: { default: 100 },
      filterContrast: { default: 100 },
      filterInvert: { default: 0 },
      filterSepia: { default: 0 },
      filterOpacity: { default: 100 },
      filterBlur: { default: 0 },
      filterBlendMode: { default: 'normal' },

      // Transform
      transformScaleX: { default: 1 },
      transformScaleY: { default: 1 },
      transformTranslateX: { default: 0 },
      transformTranslateY: { default: 0 },
      transformRotateX: { default: 0 },
      transformRotateY: { default: 0 },
      transformRotateZ: { default: 0 },
      transformSkewX: { default: 0 },
      transformSkewY: { default: 0 },
      transformOriginX: { default: '50%' },
      transformOriginY: { default: '50%' },

      // Misc
      overflow: { default: 'visible' },
      zIndex: { default: 'auto' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-section',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-section', mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodSectionComponent);
  },
});
