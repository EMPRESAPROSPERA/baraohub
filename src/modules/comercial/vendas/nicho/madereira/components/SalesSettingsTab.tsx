
import { WebhookSettingsCard } from './WebhookSettingsCard';
import { DefaultDatesSettingsCard } from './DefaultDatesSettingsCard';
import { SequenceSettingsCard } from '@/modules/comercial/comercial/components/SequenceSettingsCard';
import { Separator } from "@/core/ui/library/separator";
import { Settings2 } from "lucide-react";

import { ModuleListToolbar } from "@/core/ui/Layout/ModuleListToolbar";

export function SalesSettingsTab() {
  return (
    <div className="h-full flex flex-col bg-muted/5">
       <ModuleListToolbar 
          title={
            <div className="flex items-center gap-2">
                <Settings2 className="h-4 w-4" />
                <span className="font-semibold text-sm">Configurações do Módulo</span>
            </div>
          }
       />
      <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
        <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Section 1: Integrations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="col-span-1 md:col-span-2">
                <WebhookSettingsCard />
             </div>
             
             <div className="h-full">
                <DefaultDatesSettingsCard />
             </div>

             <div className="h-full">
                <SequenceSettingsCard />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

