import React from "react";
import { LucideIcon, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { cn } from "@/core/ui/utils";

export interface WallDialogTab {
  value: string;
  label: string;
  icon?: LucideIcon;
  content: React.ReactNode;
}

interface WallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: React.ReactNode; 
  children?: React.ReactNode; 
  tabs?: WallDialogTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  footer?: React.ReactNode;
  className?: string;
  form?: {
    id: string;
    onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void> | void;
    className?: string; // Additional classes for the form element
  };
}

export function WallDialog({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  tabs,
  activeTab,
  onTabChange,
  footer,
  className,
  form,
}: WallDialogProps) {
  
  // Default Icon Wrapper if icon is provided but not a node
  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) return icon;
    // Call generic icon render ? 
    // Usually user passes a node like <div...><Icon /></div>. 
    // If they pass just an Icon component we could wrap it, but cleaner to expect a Node or render it if it's a component.
    return icon;
  };

  const ContentWrapper = form ? "form" : "div";
  const contentProps = form 
    ? { 
        id: form.id, 
        onSubmit: form.onSubmit, 
        className: cn("flex-1 flex flex-col min-h-0 overflow-hidden", form.className) 
      }
    : { className: "flex-1 flex flex-col min-h-0 overflow-hidden" };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-4xl h-[85vh] flex flex-col p-0 overflow-hidden", className)}>
        {tabs ? (
          <Tabs 
            value={activeTab} 
            onValueChange={onTabChange} 
            className="flex-1 flex flex-col min-h-0 overflow-hidden"
          >
            <DialogHeader className="p-6 pb-4 flex-shrink-0">
              <div className="flex items-center gap-3 mb-4">
                {icon}
                <div>
                  <DialogTitle className="text-xl">{title}</DialogTitle>
                  {description && (
                    <DialogDescription>{description}</DialogDescription>
                  )}
                </div>
              </div>

              <TabsList className={`grid w-full`} style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="flex gap-2">
                    {tab.icon && <tab.icon className="h-4 w-4" />} {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </DialogHeader>

            <div className="w-full h-[1px] bg-border" />

            <ContentWrapper {...contentProps}>
              <ScrollArea className="flex-1 min-h-0 w-full pr-4 custom-scrollbar">
                <div className="px-6 pb-4 pt-6">
                  {tabs.map((tab) => (
                    <TabsContent 
                      key={tab.value} 
                      value={tab.value} 
                      className="mt-0 pb-6 focus-visible:ring-0 focus-visible:outline-none"
                    >
                      {tab.content}
                    </TabsContent>
                  ))}
                </div>
              </ScrollArea>
            </ContentWrapper>
            
            {footer && (
               <DialogFooter className="p-4 border-t bg-background mt-auto flex-shrink-0">
                 {footer}
               </DialogFooter>
            )}
          </Tabs>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
             <DialogHeader className="p-6 pb-4 flex-shrink-0">
              <div className="flex items-center gap-3">
                {icon}
                <div>
                  <DialogTitle className="text-xl">{title}</DialogTitle>
                  {description && (
                    <DialogDescription>{description}</DialogDescription>
                  )}
                </div>
              </div>
            </DialogHeader>
            <div className="w-full h-[1px] bg-border mb-4" />
            
            <ContentWrapper {...contentProps}>
               <ScrollArea className="flex-1 min-h-0 w-full pr-4 custom-scrollbar">
                  <div className="px-6 pb-4">
                    {children}
                  </div>
               </ScrollArea>
            </ContentWrapper>

            {footer && (
               <DialogFooter className="p-4 border-t bg-background mt-auto flex-shrink-0">
                 {footer}
               </DialogFooter>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
