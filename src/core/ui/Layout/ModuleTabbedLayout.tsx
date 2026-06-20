import React from 'react';
import { Card, CardHeader } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { cn } from "@/core/ui/utils";

export interface ModuleTab {
  value: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  content: React.ReactNode;
  className?: string; // Optional class for content wrapper
}

interface ModuleTabbedLayoutProps {
  /**
   * Array of tab configurations
   */
  tabs: ModuleTab[];
  /**
   * Default tab value if activeTab is not provided
   */
  defaultTab: string;
  /**
   * Controlled active tab value
   */
  activeTab?: string;
  /**
   * Callback when tab changes
   */
  onTabChange?: (tab: string) => void;
  /**
   * Optional content to render on the right side of the header (actions, etc)
   */
  headerActions?: React.ReactNode;
  /**
   * Layout mode for the header. 'centered' (default) centers tabs and absolute-positions actions on the right.
   * 'split' uses a justify-between flex layout so tabs sit on the left and actions on the right without overlap.
   */
  headerLayout?: 'centered' | 'split';
  /**
   * Visual style for the tabs. 'default' keeps the traditional tab look.
   * 'button-group' renders tabs as a cohesive button group with the same typography,
   * sizing and shadow used by primary action buttons (e.g. Novo Cliente / Novo Orçamento).
   */
  tabsVariant?: 'default' | 'button-group';
  /**
   * Optional class functionality
   */
  className?: string;
}

export function ModuleTabbedLayout({
  tabs,
  defaultTab,
  activeTab,
  onTabChange,
  headerActions,
  headerLayout = 'centered',
  tabsVariant = 'default',
  className
}: ModuleTabbedLayoutProps) {
  const isSplit = headerLayout === 'split';
  const isButtonGroup = tabsVariant === 'button-group';
  return (
    <div className={cn("h-full flex flex-col", className)}>
      <Tabs 
        defaultValue={defaultTab} 
        value={activeTab} 
        onValueChange={onTabChange} 
        className="h-full flex flex-col"
      >
        {/* Header Compartilhado Moderno */}
        <Card className="border-0 shadow-none bg-muted/10 overflow-hidden shrink-0 mb-0 rounded-none border-t-0">
          <CardHeader className="px-4 pt-3 pb-0 border-b border-border/30 bg-transparent relative">
            <div className={cn(
              "flex flex-col md:flex-row items-end w-full min-h-[44px] gap-2",
              isSplit ? "md:justify-between" : "justify-center"
            )}>
                <TabsList className={cn(
                  "h-auto p-0 w-full md:w-auto flex justify-start",
                  isButtonGroup
                    ? "bg-transparent gap-2"
                    : "bg-transparent gap-4",
                  isSplit ? "md:justify-start" : "md:justify-center"
                )}>
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className={cn(
                          "transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                          isButtonGroup
                            ? "h-8 px-3 text-[11px] font-bold uppercase tracking-wider gap-2 rounded-md shadow-sm border border-border/60 bg-background/50 text-muted-foreground hover:bg-accent/50 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary/80 data-[state=active]:text-white data-[state=active]:border-transparent data-[state=active]:shadow-sm"
                            : "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/20 data-[state=active]:text-foreground data-[state=active]:shadow-none relative"
                        )}
                      >
                        {Icon && <Icon className={cn(isButtonGroup ? "h-3.5 w-3.5" : "h-4 w-4 mr-2")} />}
                        {tab.label}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
               
               {headerActions && (
                 <div className={cn(
                   "mb-2 md:mb-0 flex items-center",
                   isSplit
                     ? "md:mb-2"
                     : "md:absolute md:right-4 md:top-1/2 md:-translate-y-1/2"
                 )}>
                   {headerActions}
                 </div>
               )}
             </div>
          </CardHeader>
        </Card>


        <div className="flex-1 overflow-hidden relative">
          {tabs.map((tab) => (
            <TabsContent 
              key={tab.value} 
              value={tab.value} 
              className={cn("h-full m-0 mt-0", tab.className)}
            >
              {tab.content}
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </div>
  );
}
