// Styles
// import './styles/index.css'; // Global styles used instead

// ===== DIVI-SPECIFIC COMPONENTS =====
// These have unique Divi 5 styling that can't be replicated with shadcn/ui

export { DiviButton } from './button';
export type { DiviButtonProps } from './button';
export { DiviIcon } from './DiviIcon';

export { DiviButtonGroup } from './button-group';
export type { DiviButtonGroupProps } from './button-group';

export { DiviPreloader } from './preloader';
export type { DiviPreloaderProps } from './preloader';

export { DiviPopupMenu } from './popup-menu';
export type { DiviPopupMenuProps, DiviPopupMenuItemProps } from './popup-menu';

// ===== RE-EXPORTS FROM SHADCN/UI =====
// Use existing shadcn/ui components with Divi CSS styling

// Tabs - use shadcn/ui with Divi classes
export { Tabs as DiviTabs, TabsList as DiviTabsList, TabsTrigger as DiviTabsTrigger, TabsContent as DiviTabsContent } from '@/core/ui/library/tabs';

// Sidebar - use shadcn/ui with Divi classes  
export { Sidebar as DiviSidebar, SidebarContent as DiviSidebarContent, SidebarHeader as DiviSidebarHeader, SidebarFooter as DiviSidebarFooter } from '@/core/ui/library/sidebar';

// Progress - use shadcn/ui with Divi classes
export { Progress as DiviProgress } from '@/core/ui/library/progress';

// Tooltip - use shadcn/ui
export { Tooltip as DiviTooltip, TooltipContent as DiviTooltipContent, TooltipProvider as DiviTooltipProvider, TooltipTrigger as DiviTooltipTrigger } from '@/core/ui/library/tooltip';

// Dialog/Modal - use shadcn/ui
export { Dialog as DiviModal, DialogContent as DiviModalContent, DialogHeader as DiviModalHeader, DialogTitle as DiviModalTitle, DialogDescription as DiviModalDescription } from '@/core/ui/library/dialog';

// Form Controls - use shadcn/ui
export { Input as DiviInput } from '@/core/ui/library/input';
export { Select as DiviSelect, SelectContent as DiviSelectContent, SelectItem as DiviSelectItem, SelectTrigger as DiviSelectTrigger, SelectValue as DiviSelectValue } from '@/core/ui/library/select';
export { Textarea as DiviTextarea } from '@/core/ui/library/textarea';
export { Checkbox as DiviCheckbox } from '@/core/ui/library/checkbox';
export { RadioGroup as DiviRadioGroup, RadioGroupItem as DiviRadioGroupItem } from '@/core/ui/library/radio-group';
export { Slider as DiviSlider } from '@/core/ui/library/slider';
