/**
 * Compact Styles - Design Tokens
 * Classes CSS combinadas para layout compacto e otimizado
 */

import { ICON_SIZES, TYPOGRAPHY } from './typography-system';
import { SPACING } from './spacing-system';
import { GRADIENT_CLASSES } from './modern-gradients';

export const COMPACT_STYLES = {
  // Page Components
  page: {
    container: `h-[calc(100vh-6rem)] ${GRADIENT_CLASSES.modernPage} ${SPACING.compact.margin.page} rounded-2xl overflow-hidden flex flex-col`,
    header: `flex-shrink-0 ${SPACING.compact.padding.header} border-b border-slate-200/60 bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50`,
    content: `flex-1 min-h-0 bg-white/50 ${SPACING.compact.padding.page}`,
    title: `${TYPOGRAPHY.compact.pageTitle} font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent`,
    subtitle: `${TYPOGRAPHY.compact.body} text-slate-600`,
  },
  
  // Kanban Components
  kanban: {
    header: `relative overflow-hidden bg-gradient-to-r from-blue-50/80 via-white to-purple-50/80 rounded-xl shadow-lg border border-slate-200/60 backdrop-blur-sm`,
    headerInner: `relative z-10 ${SPACING.compact.padding.section}`,
    headerGap: SPACING.compact.gap.header,
    
    label: `flex items-center ${SPACING.compact.gap.sm} px-2 py-1 bg-white/90 rounded-lg border border-slate-200/60 shadow-sm`,
    labelText: `${TYPOGRAPHY.compact.label} font-semibold text-slate-700`,
    labelDot: 'w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full',
    
    select: `h-8 ${TYPOGRAPHY.compact.small} bg-white/95 border-slate-200/60 shadow-sm hover:shadow-md transition-all duration-200 rounded-lg`,
    
    button: `h-7 px-3 rounded-lg border-slate-200/60 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 bg-white/90 ${TYPOGRAPHY.compact.small} font-medium`,
    buttonIcon: ICON_SIZES.compact.sm,
    
    columnCard: GRADIENT_CLASSES.modernCard,
    columnHeader: `${SPACING.compact.padding.cardHeader} border-b border-slate-200/60 bg-gradient-to-r from-slate-50/50 to-white`,
    columnTitle: `${TYPOGRAPHY.compact.cardTitle} font-semibold text-slate-800`,
    columnBadge: `${TYPOGRAPHY.compact.badge} ${GRADIENT_CLASSES.modernBadge} px-1.5 py-0.5`,
    columnContent: `${SPACING.compact.padding.card} flex-1 overflow-hidden flex flex-col`,
    columnScrollArea: `${SPACING.compact.spaceY.md} flex-1 overflow-y-auto transition-colors duration-200 kanban-column-scroll`,
    columnMaxHeight: 'calc(100% - 40px)',
    
    addButton: `w-full h-7 ${TYPOGRAPHY.compact.tiny} text-slate-500 hover:text-slate-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 border border-dashed border-slate-300 hover:border-slate-400 transition-all duration-200 rounded-lg`,
    addButtonIcon: ICON_SIZES.compact.xs,
    
    container: `kanban-scroll-container flex ${SPACING.compact.gap.lg} overflow-x-auto overflow-y-hidden h-full pb-3 px-3`,
    headerMargin: SPACING.compact.margin.section,
    
    dragHover: 'bg-gradient-to-br from-blue-50/80 to-purple-50/80 ring-2 ring-blue-300',
  },
  
  // Card Components
  card: {
    container: GRADIENT_CLASSES.modernCard,
    header: `${SPACING.compact.padding.cardHeader} border-b border-slate-200/60 bg-gradient-to-r from-slate-50/50 to-white`,
    title: `${TYPOGRAPHY.compact.cardTitle} font-semibold text-slate-800`,
    content: SPACING.compact.padding.card,
    badge: `${TYPOGRAPHY.compact.badge} ${GRADIENT_CLASSES.modernBadge} px-1.5 py-0.5`,
  },
  
  // Tab Components
  tab: {
    list: `grid w-full grid-cols-2 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 ${SPACING.compact.margin.tabsList} h-9 rounded-xl`,
    trigger: `data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 ${TYPOGRAPHY.compact.small}`,
    content: GRADIENT_CLASSES.modernCard,
  },
  
  // Button Components
  button: {
    xs: `h-7 px-2 ${TYPOGRAPHY.compact.small}`,
    sm: `h-8 px-3 ${TYPOGRAPHY.compact.small}`,
    md: `h-9 px-4 ${TYPOGRAPHY.compact.body}`,
    lg: `h-10 px-6 ${TYPOGRAPHY.compact.body}`,
    
    modern: GRADIENT_CLASSES.modernButton,
    icon: ICON_SIZES.compact.sm,
  },
  
  // Decorative Elements
  decorative: {
    circleSmall: 'absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-green-400/15 to-blue-600/15 rounded-full translate-y-10 -translate-x-10',
    circleMedium: 'absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-400/15 to-purple-600/15 rounded-full -translate-y-12 translate-x-12',
  },
  
  // Heights
  heights: {
    page: 'h-[calc(100vh-6rem)]',
    kanbanColumn: 'min-h-[calc(100vh-14rem)]',
    button: {
      xs: 'h-7',
      sm: 'h-8',
      md: 'h-9',
      lg: 'h-10',
    }
  }
} as const;

// Helper para obter estilos compactos
export const getCompactStyles = () => COMPACT_STYLES;

export default COMPACT_STYLES;

