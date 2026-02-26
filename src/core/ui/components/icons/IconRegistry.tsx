/**
 * Unified Icon Registry
 *
 * Consolidates all icon usage across the application into a single source of truth.
 * Uses lucide-react as the primary icon library with custom wrappers for domain-specific needs.
 *
 * Replaces: 3-4 separate icon implementations → 1 unified registry
 * Benefits:
 * - Single library (lucide-react) reduces bundle size
 * - Custom wrappers enable domain-specific icons (e.g., MaterialIcon)
 * - Easy to swap icon libraries in the future (only 1 place to change)
 * - Consistent icon props and sizing across the app
 */

import React from 'react';
import {
  // Common Navigation & UI
  Menu, X, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  MoreVertical, MoreHorizontal, Home, Settings, HelpCircle,

  // Actions
  Plus, Minus, Edit, Trash2, Copy, Download, Upload, Send, Save,
  Eye, EyeOff, Lock, Unlock, Share2, ExternalLink,

  // Forms & Input
  Search, Filter, Calendar, Clock, Check, AlertCircle, Info,

  // Status & Feedback
  CheckCircle, CheckCircle2, AlertTriangle, AlertOctagon,
  Info as InfoIcon, AlertCircle as ErrorIcon, CheckCircle as SuccessIcon,

  // Dashboard & Charts
  BarChart3, LineChart, TrendingUp, TrendingDown, PieChart,

  // Document & File
  FileText, File, Folder, Archive, Trash,

  // Communication
  MessageSquare, MessageCircle, Phone, Mail, Bell,

  // User & Teams
  Users, User, UserPlus, LogOut, LogIn,

  // Business
  DollarSign, ShoppingCart, CreditCard, Briefcase,

  // Status Indicators
  Circle, Square, Triangle,

  // Others
  LinkIcon, ExternalLinkIcon, type LucideIcon
} from 'lucide-react';

/**
 * Icon type - all icons must be lucide-react LucideIcon or return LucideIcon
 */
export type Icon = LucideIcon;

/**
 * Domain-specific material icons (consolidates MaterialIcon wrapper)
 */
export type MaterialType = 'wood' | 'board' | 'metal' | 'glass' | 'fabric' | 'finish' | 'chemical' | 'other';

/**
 * Registry of all available icons
 * Groups icons by category for easy discovery and autocomplete
 */
export const IconRegistry = {
  // Navigation
  navigation: {
    menu: Menu,
    close: X,
    chevronDown: ChevronDown,
    chevronUp: ChevronUp,
    chevronLeft: ChevronLeft,
    chevronRight: ChevronRight,
    moreVertical: MoreVertical,
    moreHorizontal: MoreHorizontal,
    home: Home,
    externalLink: ExternalLink,
  },

  // Actions
  actions: {
    add: Plus,
    remove: Minus,
    edit: Edit,
    delete: Trash2,
    copy: Copy,
    download: Download,
    upload: Upload,
    send: Send,
    save: Save,
    share: Share2,
    view: Eye,
    hide: EyeOff,
    lock: Lock,
    unlock: Unlock,
  },

  // Forms & Search
  forms: {
    search: Search,
    filter: Filter,
    calendar: Calendar,
    clock: Clock,
    check: Check,
    alert: AlertCircle,
    info: Info,
  },

  // Status & Feedback (semantic icons)
  status: {
    success: CheckCircle,
    successAlternative: CheckCircle2, // Alternative design
    warning: AlertTriangle,
    error: AlertOctagon,
    info: InfoIcon,
    errorAlternative: ErrorIcon,
    successAlternative2: SuccessIcon,
  },

  // Charts & Analytics
  charts: {
    bar: BarChart3,
    line: LineChart,
    trending: TrendingUp,
    trendingDown: TrendingDown,
    pie: PieChart,
  },

  // Documents
  documents: {
    file: FileText,
    document: File,
    folder: Folder,
    archive: Archive,
    trash: Trash,
  },

  // Communication
  communication: {
    message: MessageSquare,
    messageCircle: MessageCircle,
    phone: Phone,
    email: Mail,
    notification: Bell,
  },

  // Users & Auth
  users: {
    user: User,
    users: Users,
    addUser: UserPlus,
    logout: LogOut,
    login: LogIn,
  },

  // Business
  business: {
    dollar: DollarSign,
    cart: ShoppingCart,
    card: CreditCard,
    briefcase: Briefcase,
  },

  // Generic Shapes
  shapes: {
    circle: Circle,
    square: Square,
    triangle: Triangle,
  },

  // Settings
  settings: {
    settings: Settings,
    help: HelpCircle,
  },
} as const;

/**
 * Props for Icon component
 */
export interface IconProps {
  name: keyof typeof IconRegistry[keyof typeof IconRegistry];
  size?: number | string;
  className?: string;
  color?: string;
}

/**
 * Generic Icon Component - fetches from registry
 * Usage: <Icon name="menu" size={24} />
 *
 * Alternative approach for typed icons:
 * import { IconRegistry } from '@/core/ui/components/icons/IconRegistry';
 * const MenuIcon = IconRegistry.navigation.menu;
 */
export const Icon = React.forwardRef<
  SVGSVGElement,
  React.ComponentProps<typeof Menu> & { icon: LucideIcon }
>(({ icon: IconComponent, ...props }, ref) => (
  <IconComponent ref={ref} {...props} />
));

Icon.displayName = 'Icon';

/**
 * Material-specific icon mapping
 * Consolidates domain-specific icons for catalog/inventory
 */
export const getMaterialIcon = (type: string | null | undefined): LucideIcon => {
  const { Trees, Layers, Settings: SettingsIcon, Gem, Scissors, Paintbrush, FlaskConical, Box } = require('lucide-react');

  const normalizedType = (type?.toLowerCase() || 'other') as MaterialType;

  switch (normalizedType) {
    case 'wood':
      return Trees;
    case 'board':
      return Layers;
    case 'metal':
      return SettingsIcon; // engrenagem
    case 'glass':
      return Gem; // losango
    case 'fabric':
      return Scissors;
    case 'finish':
      return Paintbrush;
    case 'chemical':
      return FlaskConical;
    case 'other':
    default:
      return Box;
  }
};

/**
 * Material Icon Component
 * Replaces custom MaterialIcon wrapper
 */
export const MaterialIcon: React.FC<{
  type: string | null | undefined;
  className?: string;
}> = ({ type, className }) => {
  const IconComponent = getMaterialIcon(type);
  return <IconComponent className={className} />;
};

/**
 * Export all lucide-react icons for direct use
 * Example: import { CheckCircle2, Menu } from '@/core/ui/components/icons/IconRegistry'
 */
export {
  Menu, X, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  MoreVertical, MoreHorizontal, Home, Settings, HelpCircle,
  Plus, Minus, Edit, Trash2, Copy, Download, Upload, Send, Save,
  Eye, EyeOff, Lock, Unlock, Share2, ExternalLink,
  Search, Filter, Calendar, Clock, Check, AlertCircle, Info,
  CheckCircle, CheckCircle2, AlertTriangle, AlertOctagon,
  BarChart3, LineChart, TrendingUp, TrendingDown, PieChart,
  FileText, File, Folder, Archive, Trash,
  MessageSquare, MessageCircle, Phone, Mail, Bell,
  Users, User, UserPlus, LogOut, LogIn,
  DollarSign, ShoppingCart, CreditCard, Briefcase,
  Circle, Square, Triangle,
  LinkIcon, ExternalLinkIcon
};
