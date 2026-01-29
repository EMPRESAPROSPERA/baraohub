
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { 
  Activity, Building2, MessageCircle, MessageSquare, 
  Settings, Users, Webhook, X 
} from 'lucide-react';
import { BasicSettingsTab } from './tabs/BasicSettingsTab';
import { AccessControlTab } from './tabs/AccessControlTab';
import { AutomationTab } from './tabs/AutomationTab';
import { EvolutionSettingsTab } from './tabs/EvolutionSettingsTab';
import { WebhookSettingsTab } from './tabs/WebhookSettingsTab';
import { ContactsTab } from './tabs/ContactsTab';
import { MessagesTab } from './tabs/MessagesTab';

interface InstanceDetailsProps {
  selectedIntegration: unknown;
  config: unknown;
  onUpdateConfig: (key: string, value: unknown) => void;
  onClose: () => void;
  // Basic Settings
  onSaveBasic: () => void;
  onTestConnection: () => void;
  onDeleteIntegration: () => void;
  isSavingBasic: boolean;
  isTestingConnection: boolean;
  isDeletingIntegration: boolean;
  connectionStatus: unknown;
  lastError?: unknown;
  // Access Control
  onSaveScope: () => void;
  companies: unknown[];
  groups: unknown[];
  // Evolution/API Settings
  evolutionSettings: unknown;
  onUpdateEvolutionSettings: (key: unknown, value: unknown) => void;
  onSaveEvolutionSettings: () => void;
  isSavingEvolutionSettings: boolean;
  // Webhooks
  webhookConfig: unknown;
  onUpdateWebhookConfig: (key: unknown, value: unknown) => void;
  onSaveWebhooks: () => void;
  isSavingWebhooks: boolean;
  availableEvents: string[];
  recommendedEvents: string[];
  // Contacts
  contactsData: unknown;
  onImportContacts: () => void;
  onDeleteContact: (id: string) => void;
  onDeleteAllContacts: () => void;
  onViewContactDetails: (contact: unknown) => void;
  isImportingContacts: boolean;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  filterType: unknown;
  setFilterType: (v: unknown) => void;
  filterStatus: unknown;
  setFilterStatus: (v: unknown) => void;
  // Messages
  messagesData: unknown;
  onImportMessages: () => void;
  isImportingMessages: boolean;
  // Common
  setupId: string | null;
  n8nWebhookUrl: string | null;
}

export const InstanceDetails: React.FC<InstanceDetailsProps> = ({
  selectedIntegration,
  config,
  onUpdateConfig,
  onClose,
  onSaveBasic,
  onTestConnection,
  onDeleteIntegration,
  isSavingBasic,
  isTestingConnection,
  isDeletingIntegration,
  connectionStatus,
  lastError,
  onSaveScope,
  companies,
  groups,
  evolutionSettings,
  onUpdateEvolutionSettings,
  onSaveEvolutionSettings,
  isSavingEvolutionSettings,
  webhookConfig,
  onUpdateWebhookConfig,
  onSaveWebhooks,
  isSavingWebhooks,
  availableEvents,
  recommendedEvents,
  contactsData,
  onImportContacts,
  onDeleteContact,
  onDeleteAllContacts,
  onViewContactDetails,
  isImportingContacts,
  searchTerm,
  setSearchTerm,
  filterType,
  setFilterType,
  filterStatus,
  setFilterStatus,
  messagesData,
  onImportMessages,
  isImportingMessages,
  setupId,
  n8nWebhookUrl
}) => {
  return (
    <Card className="border-border/50 bg-card overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent border-b p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Settings className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base font-bold">Painel da Instância</CardTitle>
              <p className="text-xs text-muted-foreground">{config.instance_name || 'Configurando...'}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onClose} className="h-7 text-[10px]">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-7 border-b rounded-none h-auto bg-muted/20 p-1">
            <TabsTrigger value="basic" className="py-2 text-xs gap-1.5"><Settings className="h-3.5 w-3.5" /> Básica</TabsTrigger>
            <TabsTrigger value="access" className="py-2 text-xs gap-1.5"><Building2 className="h-3.5 w-3.5" /> Acesso</TabsTrigger>
            <TabsTrigger value="automation" className="py-2 text-xs gap-1.5"><Activity className="h-3.5 w-3.5" /> Automação</TabsTrigger>
            <TabsTrigger value="evolution" className="py-2 text-xs gap-1.5"><Activity className="h-3.5 w-3.5" /> API</TabsTrigger>
            <TabsTrigger value="webhooks" className="py-2 text-xs gap-1.5"><Webhook className="h-3.5 w-3.5" /> Webhooks</TabsTrigger>
            <TabsTrigger value="contacts" className="py-2 text-xs gap-1.5"><Users className="h-3.5 w-3.5" /> Contatos</TabsTrigger>
            <TabsTrigger value="messages" className="py-2 text-xs gap-1.5"><MessageSquare className="h-3.5 w-3.5" /> Mensagens</TabsTrigger>
          </TabsList>

          <div className="p-6">
            <TabsContent value="basic" className="mt-0">
              <BasicSettingsTab 
                config={config} 
                onUpdateConfig={onUpdateConfig} 
                onSave={onSaveBasic} 
                onTest={onTestConnection} 
                onDelete={onDeleteIntegration}
                isSaving={isSavingBasic}
                isTesting={isTestingConnection}
                isDeleting={isDeletingIntegration}
                connectionStatus={connectionStatus}
                lastError={lastError}
              />
            </TabsContent>

            <TabsContent value="access" className="mt-0">
              <AccessControlTab 
                config={config} 
                onUpdateConfig={onUpdateConfig} 
                onSave={onSaveScope} 
                isSaving={isSavingBasic}
                companies={companies}
                groups={groups}
              />
            </TabsContent>

            <TabsContent value="automation" className="mt-0">
              <AutomationTab 
                config={config} 
                onUpdateConfig={onUpdateConfig} 
              />
            </TabsContent>

            <TabsContent value="evolution" className="mt-0">
              <EvolutionSettingsTab 
                settings={evolutionSettings} 
                onUpdate={onUpdateEvolutionSettings} 
                onSave={onSaveEvolutionSettings} 
                isSaving={isSavingEvolutionSettings}
              />
            </TabsContent>

            <TabsContent value="webhooks" className="mt-0">
              <WebhookSettingsTab 
                config={webhookConfig} 
                onUpdate={onUpdateWebhookConfig} 
                onSave={onSaveWebhooks} 
                isSaving={isSavingWebhooks}
                availableEvents={availableEvents}
                recommendedEvents={recommendedEvents}
              />
            </TabsContent>

            <TabsContent value="contacts" className="mt-0">
              <ContactsTab 
                contactsData={contactsData}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                filterType={filterType}
                setFilterType={setFilterType}
                filterStatus={filterStatus}
                setFilterStatus={setFilterStatus}
                onImport={onImportContacts}
                onDelete={onDeleteContact}
                onDeleteAll={onDeleteAllContacts}
                onViewDetails={onViewContactDetails}
                isImporting={isImportingContacts}
                setupId={setupId}
                n8nWebhookUrl={n8nWebhookUrl}
                selectedId={selectedIntegration?.id}
              />
            </TabsContent>

            <TabsContent value="messages" className="mt-0">
              <MessagesTab 
                messagesData={messagesData}
                onImport={onImportMessages}
                isImporting={isImportingMessages}
                setupId={setupId}
                n8nWebhookUrl={n8nWebhookUrl}
                contactsData={contactsData}
                instanceName={config.instance_name}
              />
            </TabsContent>
          </div>
        </Tabs>
      </CardContent>
    </Card>
  );
};
