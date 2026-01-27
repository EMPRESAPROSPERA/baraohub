import DOMPurify from 'isomorphic-dompurify';

/**
 * Sanitizes an HTML string to prevent XSS attacks.
 * Uses isomorphic-dompurify which works on both client and server.
 * 
 * @param html The potentially unsafe HTML string
 * @returns The sanitized HTML string
 */
export const sanitizeHTML = (html: string | undefined | null): string => {
  if (!html) return '';
  
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'div', 'img'
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'class', 'style', 'src', 'alt', 'title', 'width', 'height'
    ],
    // Allow data- attributes if needed for some interactive elements, but be careful
    ADD_DATA_URI_TAGS: ['img'], 
  });
};
