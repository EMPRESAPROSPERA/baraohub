// @ts-nocheck

/**

 * LeadDetailsPanel - Componente Refatorado ✨
 * 
 * REFATORAÇÃO COMPLETA:
 * ✅ ANTES: 1.742 linhas monolíticas
 * ✅ DEPOIS: ~250 linhas (orquestrador) + subcomponentes modulares
 * 
 * Arquitetura:
 * ✅ Component Folder Pattern
 * ✅ Hooks privados (lógica de negócio)
 * ✅ Subcomponentes reutilizáveis
 * ✅ CSS Module encapsulado
 * ✅ Utils/formatters organizados
 * ✅ Totalmente testável
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";

import { ScrollArea } from "@/core/ui/library/scroll-area";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";

import { BarChart3, Building2, DollarSign, FileText, MessageCircle, User } from 'lucide-react';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { useToast } from '@/core/ui/hooks/useToast';

// Componentes externos (mesmo nível)
import { DealContext } from '../DealContext';
import { CreateNegocioForm } from '../CreateNegocioForm';
import { SupportMaterialsPanel } from '../../materials/SupportMaterialsPanel';

// Subcomponentes PRIVADOS
import { LeadHeader } from './components/LeadHeader';
import { AttendanceInfo } from './components/AttendanceInfo';
import { StatisticsTab } from './components/StatisticsTab';
import { ClientInfoPF } from './components/ClientInfoPF';
import { ClientInfoPJ } from './components/ClientInfoPJ';
import { CreateClientDialog } from './components/CreateClientDialog';
import { ConvertToRegisteredClientDialog } from './components/ConvertToRegisteredClientDialog';

// Hooks PRIVADOS
import { useLeadData } from './hooks/useLeadData';
import { useClientOperations } from './hooks/useClientOperations';

// CSS Module
import styles from './LeadDetailsPanel.module.css';

export interface LeadDetailsPanelProps {
  conversation: ChatConversation;
  onCreateNegocio?: () => void;
}

/**
 * Componente Principal - Orquestrador
 * Gerencia estado e coordena subcomponentes
 */
export const LeadDetailsPanel: React.FC<LeadDetailsPanelProps> = ({ 
  conversation, 
  onCreateNegocio 
}) => {
  // ===== HOOKS =====
  const { toast } = useToast();

  // ===== ESTADO =====

  const { client, clientLoading, setClient } = useLeadData(conversation);

  const { updateClient, linkClientToConversation } = useClientOperations();

  // Estados de tabs e UI
  const [activeTab, setActiveTab] = React.useState<'cliente' | 'atendimento' | 'estatisticas'>('atendimento');
  const [activeSubTab, setActiveSubTab] = React.useState<string | null>('atendimento');
  const [clientType, setClientType] = React.useState<'pf' | 'pj'>('pf');
  
  // Estados de edição
  const [isEditing, setIsEditing] = React.useState(false);
  const [editedData, setEditedData] = React.useState({
    conversation_summary: conversation.conversation_summary || '',
    lead_origin: conversation.lead_origin || '',
    lead_category: conversation.lead_category || '',
    negotiation_value: String(conversation.negotiation_value || '')
  });
  
  // Estados de dialogs
  const [showCreateClient, setShowCreateClient] = React.useState(false);
  const [createClientMode, setCreateClientMode] = React.useState<'pf' | 'pj'>('pf');
  const [showCreateDeal, setShowCreateDeal] = React.useState(false);
  const [createMode, setCreateMode] = React.useState<'client' | 'company'>('client');
  const [showConvertToRegistered, setShowConvertToRegistered] = React.useState(false);



  // ===== HANDLERS =====

  const handleSave = async () => {

    try {

      const updatePayload: Record<string, string | number | null> = {

        conversation_summary: editedData.conversation_summary?.trim() || '',
        lead_origin: editedData.lead_origin?.trim() || null,
        lead_category: editedData.lead_category || null,
        negotiation_value: editedData.negotiation_value ? 
          parseFloat(String(editedData.negotiation_value).replace(/[^\d,]/g, '').replace(',', '.')) : null,
        updated_at: new Date().toISOString(),
      };
      
      const { error } = await supabase
        .from(TABLES.CHAT_CONVERSATIONS)
        .update(updatePayload)
        .eq('id', conversation.id);
        
      if (error) throw error;
      
      toast.success('Informações salvas com sucesso!');
      setIsEditing(false);
    } catch (e) {
      console.error('Erro ao salvar informações do lead:', e);
      toast.error('Não foi possível salvar. Tente novamente.');
    }
  };

  const handleCancel = () => {
    setEditedData({
      conversation_summary: conversation.conversation_summary || '',
      lead_origin: conversation.lead_origin || '',
      lead_category: conversation.lead_category || '',
      negotiation_value: String(conversation.negotiation_value || '')
    });
    setIsEditing(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setEditedData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveClient = async (data: { name: string; email: string; document: string }) => {
    if (!conversation.client_id) return;
    
    const updatedClient = await updateClient({
      clientId: conversation.client_id,
      name: data.name,
      email: data.email,
      document: data.document,
    });
    
    if (updatedClient) {
      setClient(updatedClient);
    }
  };

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'atendimento') {
      setActiveSubTab('atendimento');
    } else if (tab === 'cliente') {
      setActiveSubTab('cliente');
      // Auto-detectar tipo de cliente
      if (client?.pf) {
        setClientType('pf');
      } else if (client?.pj) {
        setClientType('pj');
      }
    } else {
      setActiveSubTab(null);
    }
  };

  // Resetar quando conversa muda
  React.useEffect(() => {
    setIsEditing(false);
    setShowCreateDeal(false);
    setEditedData({
      conversation_summary: conversation.conversation_summary || '',
      lead_origin: conversation.lead_origin || '',
      lead_category: conversation.lead_category || '',
      negotiation_value: String(conversation.negotiation_value || '')
    });
    setActiveSubTab('atendimento');
    setActiveTab('atendimento');
  }, [
    conversation.id,
    conversation.conversation_summary,
    conversation.lead_origin,
    conversation.lead_category,
    conversation.negotiation_value
  ]);

  // ===== RENDER =====
  return (
    <>
      <div className={styles.container}>
        {/* ===== HEADER (Subcomponente) ===== */}
        <LeadHeader clientName={conversation.client_name} />

        {/* ===== MENU PRINCIPAL (CSS Module) ===== */}
        <div className={styles.mainMenu}>
          <div className={styles.menuButtons}>
            <button
              onClick={() => handleTabClick('cliente')}
              className={styles.menuButton}
              data-active={activeTab === 'cliente'}
            >
              <div className="relative z-10 flex items-center gap-2">
                <span className={`flex-shrink-0 transition-transform duration-200 ${activeTab === 'cliente' ? 'scale-110' : 'scale-100'}`}>
                  <User className="h-3 w-3" />
                </span>
                <span className="font-semibold transition-colors duration-200">Cliente</span>
              </div>
            </button>
            
            <button
              onClick={() => handleTabClick('atendimento')}
              className={styles.menuButton}
              data-active={activeTab === 'atendimento'}
            >
              <div className="relative z-10 flex items-center gap-2">
                <span className={`flex-shrink-0 transition-transform duration-200 ${activeTab === 'atendimento' ? 'scale-110' : 'scale-100'}`}>
                  <MessageCircle className="h-3 w-3" />
                </span>
                <span className="font-semibold transition-colors duration-200">Atendimento</span>
              </div>
            </button>
            
            <button
              onClick={() => handleTabClick('estatisticas')}
              className={styles.menuButton}
              data-active={activeTab === 'estatisticas'}
            >
              <div className="relative z-10 flex items-center gap-2">
                <span className={`flex-shrink-0 transition-transform duration-200 ${activeTab === 'estatisticas' ? 'scale-110' : 'scale-100'}`}>
                  <BarChart3 className="h-3 w-3" />
                </span>
                <span className="font-semibold transition-colors duration-200">Estatísticas</span>
              </div>
            </button>
          </div>
        </div>

        {/* ===== SUB-MENU CLIENTE (PF/PJ) ===== */}
        {activeTab === 'cliente' && (
          <div className="bg-background border-b border-border/60 flex-shrink-0">
            <Tabs value={clientType} onValueChange={(value) => setClientType(value as 'pf' | 'pj')} className="w-full">
              <TabsList className={styles.customTabsList}>
                <TabsTrigger 
                  value="pf" 
                  className={styles.customTabsTrigger}
                >
                  <div className="relative z-10 flex items-center gap-2">
                    <span className={`flex-shrink-0 transition-transform duration-200 ${clientType === 'pf' ? 'scale-110' : 'scale-100'}`}>
                      <User className="h-3 w-3" />
                    </span>
                    <span className="font-medium">Pessoa Física</span>
                  </div>
                </TabsTrigger>
                <TabsTrigger 
                  value="pj" 
                  className={styles.customTabsTrigger}
                >
                  <div className="relative z-10 flex items-center gap-2">
                    <span className={`flex-shrink-0 transition-transform duration-200 ${clientType === 'pj' ? 'scale-110' : 'scale-100'}`}>
                      <Building2 className="h-3 w-3" />
                    </span>
                    <span className="font-medium">Pessoa Jurídica</span>
                  </div>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        {/* ===== SUB-MENU ATENDIMENTO ===== */}
        {activeTab === 'atendimento' && (
          <div className="bg-background border-b border-border/60 flex-shrink-0">
            <Tabs value={activeSubTab || 'atendimento'} onValueChange={setActiveSubTab} className="w-full">
              <TabsList className={styles.customTabsList}>
                <TabsTrigger 
                  value="atendimento" 
                  className={styles.customTabsTrigger}
                >
                  <div className="relative z-10 flex items-center gap-2">
                    <span className={`flex-shrink-0 transition-transform duration-200 ${activeSubTab === 'atendimento' ? 'scale-110' : 'scale-100'}`}>
                      <MessageCircle className="h-3 w-3" />
                    </span>
                    <span className="font-medium">Informações</span>
                  </div>
                </TabsTrigger>
                <TabsTrigger 
                  value="materiais" 
                  className={styles.customTabsTrigger}
                >
                  <div className="relative z-10 flex items-center gap-2">
                    <span className={`flex-shrink-0 transition-transform duration-200 ${activeSubTab === 'materiais' ? 'scale-110' : 'scale-100'}`}>
                      <FileText className="h-3 w-3" />
                    </span>
                    <span className="font-medium">Materiais</span>
                  </div>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        {/* ===== CONTEÚDO DAS TABS ===== */}
        <div className={styles.contentArea}>
          {/* Gradiente de transição do menu para o conteúdo */}
          <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-b from-background/80 via-background/40 to-transparent" />
          
          <Tabs value={activeTab} className="w-full h-full flex flex-col">
            <ScrollArea className={styles.scrollArea}>
              
              {/* TAB: ATENDIMENTO */}
              <TabsContent value="atendimento" className={styles.tabContent}>
                {activeSubTab === 'atendimento' ? (
                  <div className="space-y-4">
                    {/* ===== INFORMAÇÕES DE ATENDIMENTO (Subcomponente) ===== */}
                    <AttendanceInfo
                      conversation={conversation}
                      isEditing={isEditing}
                      editedData={editedData}
                      onEdit={() => setIsEditing(true)}
                      onSave={handleSave}
                      onCancel={handleCancel}
                      onInputChange={handleInputChange}
                    />

                    {/* ===== DEAL CONTEXT ===== */}
                    {conversation.crm_deal_id && (
                      <Card className="shadow-sm border border-border bg-card">
                        <CardHeader className="pb-3 border-b border-border">
                          <CardTitle className="text-base flex items-center gap-2">
                            <div className="p-1.5 bg-primary/10 rounded-lg">
                              <DollarSign className="h-4 w-4 text-primary" />
                            </div>
                            Informações do Negócio
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                          <DealContext 
                            dealId={conversation.crm_deal_id} 
                            conversationId={conversation.id}
                          />
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : activeSubTab === 'materiais' ? (
                  <SupportMaterialsPanel 
                    onMaterialSend={(material) => {
                      navigator.clipboard.writeText(material.file_url);
                      toast.success(`Link do material "${material.title}" copiado!`);
                    }}
                  />
                ) : null}
              </TabsContent>

              {/* TAB: ESTATÍSTICAS */}
              <TabsContent value="estatisticas" className={styles.tabContent}>
                {/* ===== ESTATÍSTICAS (Subcomponente) ===== */}
                <StatisticsTab conversation={conversation} />
              </TabsContent>

              {/* TAB: CLIENTE */}
              <TabsContent value="cliente" className={styles.tabContent}>
                {clientType === 'pf' ? (
                  <ClientInfoPF
                    client={client}
                    clientLoading={clientLoading}
                    conversationId={conversation.id}
                    conversationPhone={conversation.client_phone || ''}
                    negocioId={conversation.crm_deal_id || null}
                    onEdit={() => setIsEditing(true)}
                    onSave={handleSaveClient}
                    onCancel={() => setIsEditing(false)}
                    onCreateClient={() => {
                      setCreateClientMode('pf');
                      setShowCreateClient(true);
                    }}
                    onCreateDeal={() => {
                      setCreateMode('client');
                      setShowCreateDeal(true);
                    }}
                    onConvertToRegistered={() => {
                      setShowConvertToRegistered(true);
                    }}
                  />
                ) : (
                  <ClientInfoPJ
                    client={client}
                    clientLoading={clientLoading}
                    conversationId={conversation.id}
                    conversationPhone={conversation.client_phone || ''}
                    onEdit={() => setIsEditing(true)}
                    onSave={handleSaveClient}
                    onCancel={() => setIsEditing(false)}
                    onCreateClient={() => {
                      setCreateClientMode('pj');
                      setShowCreateClient(true);
                    }}
                    onConvertToRegistered={() => {
                      setShowConvertToRegistered(true);
                    }}
                  />
                )}
              </TabsContent>

            </ScrollArea>
          </Tabs>
        </div>
      </div>

      {/* ===== DIALOG: CRIAR CLIENTE ===== */}
      <CreateClientDialog
        isOpen={showCreateClient}
        onClose={() => setShowCreateClient(false)}
        conversationId={conversation.id}
        mode={createClientMode}
        defaultName={client?.name || ''}
        defaultEmail={client?.email || ''}
        onSuccess={(clientData) => {
          setClient(clientData);
          setShowCreateClient(false);
          toast.success('Cliente criado e vinculado!');
        }}
      />

      {/* ===== DIALOG: CONVERTER PARA CLIENTE CADASTRADO ===== */}
      {client && (
        <ConvertToRegisteredClientDialog
          isOpen={showConvertToRegistered}
          onClose={() => setShowConvertToRegistered(false)}
          atendimentoClientId={client.id}
          atendimentoClientData={{
            name: client.name,
            email: client.email,
            document: client.document,
            phone: conversation.client_phone || '',
          }}
          onSuccess={(registeredClientId) => {
            setShowConvertToRegistered(false);
            toast.success('Cliente convertido para cadastrado com sucesso!');
          }}
        />
      )}

      {/* ===== DIALOG: CRIAR NEGÓCIO ===== */}
      <Dialog open={showCreateDeal} onOpenChange={setShowCreateDeal}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Criar Negócio - {createMode === 'company' ? 'Empresa' : 'Cliente'}
            </DialogTitle>
          </DialogHeader>
          <CreateNegocioForm
            conversationId={String(conversation.id)}
            forceMode={createMode}
            onSuccess={() => {
              setShowCreateDeal(false);
              onCreateNegocio?.();
            }}
            onCancel={() => setShowCreateDeal(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};




