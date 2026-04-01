// @ts-nocheck
import React, { ReactNode } from 'react';
import { ModularLayout } from '@/core/ui/Layout/ModularLayout';
import {
  ModuleContainer,
  ModuleDataToolbar,
  ModuleHeader,
  ModuleSidebar,
  ModuleTabList,
  ModuleTabTrigger,
} from '@/core/ui/Layout/module-ui';
import { LucideIcon } from 'lucide-react';

/**
 * Standard Module Page Layout Pattern
 *
 * Provides unified visual structure for all module pages (Catalogo, Financeiro, etc)
 * Ensures consistency across the entire Barão Hub system
 *
 * Usage:
 * <ModulePageLayout
 *   title="Gestão Financeira"
 *   subtitle="Madeireira"
 *   icon={<DollarSign />}
 *   sections={[
 *     { id: 'contas', label: 'Contas', icon: <BarChart /> },
 *     { id: 'relatorios', label: 'Relatórios', icon: <FileText /> },
 *   ]}
 *   activeSection={activeSection}
 *   onSectionChange={setActiveSection}
 *   sidebar={<CustomSidebar />}
 *   toolbar={<CustomToolbar />}
 * >
 *   // Page content
 * </ModulePageLayout>
 */

export interface ModuleSection {
  id: string;
  label: string;
  icon?: LucideIcon | ReactNode;
  content?: ReactNode;
}

export interface ModulePageLayoutProps {
  // Header
  title: string;
  subtitle?: string;
  icon?: LucideIcon | ReactNode;

  // Sections/Tabs
  sections: ModuleSection[];
  activeSection: string;
  onSectionChange: (sectionId: string) => void;

  // Layout Components
  sidebar?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;

  // Options
  isCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export const ModulePageLayout: React.FC<ModulePageLayoutProps> = ({
  title,
  subtitle,
  icon,
  sections,
  activeSection,
  onSectionChange,
  sidebar,
  toolbar,
  children,
  isCollapsed = false,
  onCollapsedChange,
}) => {
  return (
    <ModularLayout>
      {/* Sidebar Navigation */}
      {sidebar && (
        <ModuleSidebar>
          {sidebar}
        </ModuleSidebar>
      )}

      {/* Main Content */}
      <ModuleContainer>
        {/* Header */}
        <ModuleHeader
          title={title}
          subtitle={subtitle}
          icon={icon}
        />

        {/* Toolbar (Filters, Search, Actions) */}
        {toolbar && (
          <ModuleDataToolbar>
            {toolbar}
          </ModuleDataToolbar>
        )}

        {/* Tabs/Sections */}
        {sections.length > 0 && (
          <ModuleTabList>
            {sections.map((section) => (
              <ModuleTabTrigger
                key={section.id}
                value={section.id}
                onClick={() => onSectionChange(section.id)}
                isActive={activeSection === section.id}
                className="flex items-center gap-2"
              >
                {section.icon && typeof section.icon !== 'string' && (
                  <span>{section.icon}</span>
                )}
                <span>{section.label}</span>
              </ModuleTabTrigger>
            ))}
          </ModuleTabList>
        )}

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </ModuleContainer>
    </ModularLayout>
  );
};

export default ModulePageLayout;
