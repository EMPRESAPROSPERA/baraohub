export const resolveStyle = (value: unknown, viewport: 'desktop' | 'tablet' | 'mobile', appendPx: boolean = false) => {
    let resolved = value;
    if (typeof value === 'object' && value !== null) {
        if (value[viewport]) resolved = value[viewport];
        else if (viewport === 'mobile' && value.tablet) resolved = value.tablet;
        else if (value.desktop) resolved = value.desktop;
    }
    
    if (appendPx && resolved !== undefined && resolved !== null && resolved !== '') {
        if (!isNaN(Number(resolved)) && typeof resolved !== 'boolean') {
            return `${resolved}px`;
        }
    }
    return resolved;
};

export const getBoxShadowStyle = (settings: unknown, viewport: 'desktop' | 'tablet' | 'mobile') => {
  const shadow = resolveStyle(settings.boxShadow, viewport);
  if (!shadow || shadow === 'none') return 'none';
  
  // Custom overrides
  const h = resolveStyle(settings.shadowHorizontal, viewport, true) || '0px';
  const v = resolveStyle(settings.shadowVertical, viewport, true) || '0px';
  const blur = resolveStyle(settings.shadowBlur, viewport, true) || '10px';
  const spread = resolveStyle(settings.shadowSpread, viewport, true) || '0px';
  const color = resolveStyle(settings.shadowColor, viewport) || 'rgba(0,0,0,0.1)';
  const inset = resolveStyle(settings.shadowInset, viewport) === 'inset' ? 'inset' : '';
  
  // If the user has any custom positional settings, we reconstruct the shadow string
  if (settings.shadowHorizontal || settings.shadowVertical || settings.shadowBlur || settings.shadowSpread || settings.shadowColor || settings.shadowInset) {
     return `${inset} ${h} ${v} ${blur} ${spread} ${color}`.trim();
  }

  return shadow;
};

export const resolveDesignStyles = (settings: unknown, viewport: 'desktop' | 'tablet' | 'mobile'): React.CSSProperties => {
    const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, viewport, appendPx);
    
    const styles: React.CSSProperties = {
        // Spacing
        marginTop: resolve(settings.margin_top, true),
        marginBottom: resolve(settings.margin_bottom, true),
        marginLeft: resolve(settings.margin_left, true),
        marginRight: resolve(settings.margin_right, true),
        paddingTop: resolve(settings.padding_top, true),
        paddingBottom: resolve(settings.padding_bottom, true),
        paddingLeft: resolve(settings.padding_left, true),
        paddingRight: resolve(settings.padding_right, true),
        
        // Borders
        borderWidth: resolve(settings.borderWidth, true),
        borderColor: resolve(settings.borderColor),
        borderStyle: resolve(settings.borderStyle),
        borderRadius: resolve(settings.borderRadius, true),

        // Sizing
        maxWidth: resolve(settings.maxWidth, true),
        
        // Shadow
        boxShadow: getBoxShadowStyle(settings, viewport),
    };

    // Alignment logic for modules/rows
    if (settings.alignment === 'center') {
        styles.marginLeft = 'auto';
        styles.marginRight = 'auto';
    } else if (settings.alignment === 'right') {
        styles.marginLeft = 'auto';
        styles.marginRight = '0';
    }

    return styles;
};
