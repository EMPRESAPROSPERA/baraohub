/**
 * Modern Gradients - Design Tokens
 * Sistema de gradientes modernos azul-roxo-verde
 */

export const GRADIENTS = {
  // Background Gradients
  background: {
    page: 'bg-gradient-to-br from-slate-50 via-white to-slate-50',
    card: 'bg-gradient-to-br from-white to-slate-50/50',
    header: 'bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50',
    content: 'bg-white/50',
    kanbanHeader: 'bg-gradient-to-r from-blue-50/80 via-white to-purple-50/80',
    cardHeader: 'bg-gradient-to-r from-slate-50/50 to-white',
  },
  
  // Text Gradients
  text: {
    title: 'bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent',
    success: 'bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent',
    warning: 'bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent',
    danger: 'bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent',
  },
  
  // Component Gradients
  component: {
    badge: 'bg-gradient-to-r from-blue-50 to-purple-50',
    tabActive: 'bg-gradient-to-r from-blue-500 to-purple-600',
    button: 'bg-gradient-to-r from-blue-500 to-purple-600',
    buttonHover: 'hover:from-blue-600 hover:to-purple-700',
    dragHover: 'bg-gradient-to-br from-blue-50/80 to-purple-50/80',
  },
  
  // Decorative Gradients
  decorative: {
    subtle: 'bg-gradient-to-r from-blue-500/8 via-purple-500/8 to-pink-500/8',
    circle1: 'bg-gradient-to-br from-blue-400/15 to-purple-600/15',
    circle2: 'bg-gradient-to-tr from-green-400/15 to-blue-600/15',
  },
  
  // Tabs Gradients
  tabs: {
    list: 'bg-gradient-to-r from-slate-100 to-slate-200',
    content: 'bg-gradient-to-br from-slate-50/50 to-white',
  }
} as const;

// Helper para obter gradiente
export const getGradient = (category: keyof typeof GRADIENTS, variant: string) => {
  const cat = GRADIENTS[category] as Record<string, string>;
  return cat[variant] || '';
};

// Classes combinadas comuns
export const GRADIENT_CLASSES = {
  // Card moderno
  modernCard: 'bg-gradient-to-br from-white to-slate-50/50 shadow-md border border-slate-200/60 hover:shadow-lg transition-all duration-200',
  
  // Header moderno
  modernHeader: 'bg-gradient-to-r from-blue-50/80 via-white to-purple-50/80 rounded-xl shadow-lg border border-slate-200/60',
  
  // Badge moderno
  modernBadge: 'bg-gradient-to-r from-blue-50 to-purple-50 text-slate-700 border border-slate-200/60',
  
  // Botão moderno
  modernButton: 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200',
  
  // Tab ativa
  activeTab: 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md',
  
  // Page container
  modernPage: 'bg-gradient-to-br from-slate-50 via-white to-slate-50 shadow-lg border border-slate-200/60',
} as const;

export default GRADIENTS;

