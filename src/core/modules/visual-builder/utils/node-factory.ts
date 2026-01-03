import { BuilderNode, NodeType } from '../types';

export const generateNode = (type: NodeType, moduleType?: string): BuilderNode => {
  const safeId = () => {
    try {
      return crypto.randomUUID().split('-')[0];
    } catch (e) {
      return Math.random().toString(36).substring(2, 9);
    }
  };
  const id = `${type}_${safeId()}`;
  
  if (type === 'section') {
    // Section needs a default Row -> Column structure usually, or just empty
    return {
      id,
      type: 'section',
      settings: {},
      children: [
        generateNode('row')
      ]
    };
  }

  if (type === 'row') {
     // Default 2-column row
     return {
       id,
       type: 'row',
       settings: {},
       children: [
         generateNode('column'),
         generateNode('column')
       ]
     };
  }

  if (type === 'column') {
     return {
        id,
        type: 'column',
        settings: {},
        children: []
     };
  }

  // Module
  return {
    id,
    type: 'module',
    moduleType: moduleType || 'divi/text',
    settings: {
       text: moduleType === 'divi/button' ? 'New Button' : 'New Text Module',
       textColor: '#000000',
       // Blurb defaults
       title: moduleType === 'divi/blurb' ? 'Your Title Goes Here' : undefined,
       content: moduleType === 'divi/blurb' ? 'Your content goes here. Edit or remove this text inline or in the module Content settings.' : undefined,
       useIcon: moduleType === 'divi/blurb' ? true : undefined,
       icon: moduleType === 'divi/blurb' ? 'image' : undefined, 
       iconColor: moduleType === 'divi/blurb' ? '#2ea3f2' : undefined,
       placement: moduleType === 'divi/blurb' ? 'top' : undefined,
        // Divider defaults
        color: moduleType === 'divi/divider' ? '#2ea3f2' : undefined,
        height: moduleType === 'divi/divider' ? '1px' : undefined,
        showDivider: moduleType === 'divi/divider' ? true : undefined,
        // Testimonial defaults
        author: moduleType === 'divi/testimonial' ? 'Author Name' : undefined,
        job_title: moduleType === 'divi/testimonial' ? 'Job Title' : undefined,
        company: moduleType === 'divi/testimonial' ? 'Company' : undefined,
        url: moduleType === 'divi/testimonial' ? '' : undefined,
        portrait_url: moduleType === 'divi/testimonial' ? 'https://via.placeholder.com/150' : undefined,
        body: moduleType === 'divi/testimonial' ? 'This is a testimonial. You can edit this text in the module settings.' : undefined,
        quote_icon: moduleType === 'divi/testimonial' ? true : undefined,
        quote_icon_color: moduleType === 'divi/testimonial' ? '#2ea3f2' : undefined,
        quote_icon_background_color: moduleType === 'divi/testimonial' ? 'rgba(46,163,242,0.1)' : undefined,
     },
     children: []
   };
 };
