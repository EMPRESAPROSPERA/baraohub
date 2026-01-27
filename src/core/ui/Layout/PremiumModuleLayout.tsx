import React, { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ModularLayout } from '@/core/ui/Layout/ModularLayout';
import { Tabs, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { ArrowLeft, LayoutGrid, List as ListIcon, Kanban as KanbanIcon } from 'lucide-react';
import { cn } from "@/core/ui/utils";

export interface PremiumTab {
  value: string;
  label: string;
  icon?: React.ElementType;
}

export interface PremiumModuleLayoutProps {
  /** Page Title */
  title: string;
  /** Optional Subtitle */
  subtitle?: string;
  /** Title Icon */
  icon?: React.ElementType;
  /** Path to navigate on back click (default: '/home') */
  backPath?: string;
  /** Custom back handler */
  onBack?: () => void;

  /** Tabs Configuration */
  tabs: PremiumTab[];
  /** Current active tab value */
  activeTab: string;
  /** Handler for tab change */
  onTabChange: (value: string) => void;

  /** 
   * View Mode Controls (List/Grid/Kanban)
   * Appears on the right side of header
   */
  viewControls?: {
    currentMode: 'list' | 'grid' | 'kanban';
    onModeChange: (mode: 'list' | 'grid' | 'kanban') => void;
    showControls?: boolean; // If true, shows the buttons
    supportsKanban?: boolean; // If true, shows Kanban option
  };
  
  /** Extra actions to render in the header (right side) */
  headerActions?: ReactNode;
  
  /** The TabsContent elements */
  children?: ReactNode; 
}

/**
 * Premium Module Layout ("Gold Standard")
 * 
 * Encapsulates the specific floating card layout, absolute header positioning, 
 * and standardized tab styling used in premium modules like Commercial.
 */
export function PremiumModuleLayout({
  title, subtitle, icon: Icon, backPath = '/home', onBack,
  tabs, activeTab, onTabChange,
  viewControls, headerActions,
  children
}: PremiumModuleLayoutProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(backPath);
  };

  return (
    <ModularLayout>
       <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
             <Tabs value={activeTab} onValueChange={onTabChange} className="flex flex-col h-full"> 
               {/* Header Section - Sticky & Standardized */}
               <div className="flex-shrink-0 px-4 pt-3 pb-0 border-b border-border bg-muted/40 backdrop-blur-sm relative min-h-[60px] flex items-end justify-center z-10">
                  
                  {/* Left: Title & Back (Absolute) */}
                  <div className="absolute left-4 top-1/2 -translate-y-[calc(50%-1px)] flex items-center gap-2">
                      <Button variant="ghost" size="icon" className="rounded-full h-8 w-8 hover:bg-muted/50" onClick={handleBack} title="Voltar">
                         <ArrowLeft className="h-5 w-5" />
                      </Button>
                      <div className="h-8 w-px bg-border/50 hidden md:block" />
                      <div className="flex items-center gap-2">
                          {Icon && (
                            <div className="p-1.5 bg-primary/10 rounded-lg">
                               <Icon className="h-5 w-5 text-primary" />
                            </div>
                          )}
                          <div className="flex flex-col">
                             <h1 className="text-sm font-semibold text-foreground leading-none">{title}</h1>
                             {subtitle && <span className="text-xs text-muted-foreground mt-0.5">{subtitle}</span>}
                          </div>
                      </div>
                  </div>

                  {/* Center: Tabs List */}
                  <TabsList className="bg-transparent h-auto p-0 gap-4 hidden md:flex">
                     {tabs.map(tab => (
                        <TabsTrigger 
                           key={tab.value} 
                           value={tab.value}
                           className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex items-center gap-2"
                        >
                           {tab.icon && <tab.icon className="h-4 w-4" />}
                           {tab.label}
                        </TabsTrigger>
                     ))}
                  </TabsList>
                  
                  {/* Right: Actions & View Controls (Absolute) */}
                  <div className="absolute right-4 top-1/2 -translate-y-[calc(50%-1px)] flex items-center gap-2">
                     {viewControls && viewControls.showControls && (
                        <div className="flex items-center bg-muted/50 rounded-lg p-0.5 border border-border/50 mr-2">
                            <Button 
                                variant={viewControls.currentMode === 'list' ? 'secondary' : 'ghost'} 
                                size="icon" 
                                className={cn("h-7 w-7 rounded-md", viewControls.currentMode === 'list' && "bg-background shadow-sm")}
                                onClick={() => viewControls.onModeChange('list')}
                                title="Lista"
                            >
                                <ListIcon className="h-4 w-4" />
                            </Button>
                             <Button 
                                variant={viewControls.currentMode === 'grid' ? 'secondary' : 'ghost'} 
                                size="icon" 
                                className={cn("h-7 w-7 rounded-md", viewControls.currentMode === 'grid' && "bg-background shadow-sm")}
                                onClick={() => viewControls.onModeChange('grid')}
                                title="Grade"
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </Button>
                            {/* Optional Kanban Support */}
                            {viewControls.supportsKanban && (
                                <Button 
                                    variant={viewControls.currentMode === 'kanban' ? 'secondary' : 'ghost'} 
                                    size="icon" 
                                    className={cn("h-7 w-7 rounded-md", viewControls.currentMode === 'kanban' && "bg-background shadow-sm")}
                                    onClick={() => viewControls.onModeChange('kanban')}
                                    title="Kanban"
                                >
                                    <KanbanIcon className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                     )}
                     {headerActions}
                  </div>
               </div>

               {/* Mobile Tabs Wrapper (Visible only on small screens) */}
               <div className="md:hidden px-4 py-2 border-b border-border/40 bg-background overflow-x-auto">
                   <TabsList className="bg-transparent p-0 gap-2 w-full justify-start">
                     {tabs.map(tab => (
                        <TabsTrigger 
                           key={tab.value} 
                           value={tab.value}
                           className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-2 bg-transparent"
                        >
                           {tab.label}
                        </TabsTrigger>
                     ))}
                   </TabsList>
               </div>

               {/* Content Area */}
               <div className="flex-1 overflow-hidden relative">
                  {children}
               </div>

             </Tabs>
          </div>
       </div>
    </ModularLayout>
  );
}
