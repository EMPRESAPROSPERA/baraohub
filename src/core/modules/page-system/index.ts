// 🎯 Page System Module - Export central
// Módulo completo para sistema de páginas modulares

// Core Components
export { default as StandardPage } from './components/StandardPage';
export { PageContainer } from './components/PageContainer';
export { PageHeader } from './components/PageHeader';
export { PageContent } from './components/PageContent';

// Compact Components
export { CompactPage } from './components/CompactPage';
export { CompactPageHeader } from './components/CompactPageHeader';
export { CompactPageContent } from './components/CompactPageContent';

// State Components
export { LoadingState, useLoadingState } from './components/LoadingStates';
export { ErrorState, useErrorState, ErrorBoundaryFallback } from './components/ErrorStates';
export { EmptyState, EmptyList, useEmptyState } from './components/EmptyStates';

// Utility Components
export { InfoPopup } from './components/InfoPopup';

// Sidebar Components
export { Sidebar } from './components/Sidebar';
export { SidebarContainer, SimpleSidebar } from './components/SidebarContainer';
export { useSidebar } from './hooks/useSidebar';

// Layout Components
export { Grid } from './components/GridLayout';
export { Content } from './components/ContentPage';
export { ContentWithMenu, ContentViewer } from './components/ContentMenu';

// Tab System Components
export { 
  TabPageSystem, 
  TabHeaderComponent, 
  TabContentComponent, 
  TabFooterComponent,
  TabActionButton,
  createSimpleTab,
  createStructuredTab,
  createColumn
} from './components/TabPageSystem';
export type { 
  TabSection, 
  TabHeader, 
  TabContent, 
  TabFooter, 
  TabColumn,
  TabPageSystemProps 
} from './components/TabPageSystem';

// Hooks
export { usePageConfig } from './hooks/usePageConfig';

// Types
export type * from './types';

// Constants
export { PAGE_VARIANTS, STATE_VARIANTS } from './constants';

// Examples (for demos and testing)
export * from './examples/ExampleContentPages';
export { ExampleTabsWithDebug } from './examples/ExampleTabsWithDebug';
export { ExampleStructuredTabs } from './examples/ExampleStructuredTabs';
