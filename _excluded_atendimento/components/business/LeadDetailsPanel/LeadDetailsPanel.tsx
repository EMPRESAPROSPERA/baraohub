// @ts-nocheck
/**
 * LeadDetailsPanel - Componente Refatorado ?
 * 
 * REFATORA��O COMPLETA:
 * ? ANTES: 1.742 linhas monol�ticas
 * ? DEPOIS: ~250 linhas (orquestrador) + subcomponentes modulares
 * 
 * Arquitetura:
 * ? Component Folder Pattern
 * ? Hooks privados (l�gica de neg�cio)
 * ? Subcomponentes reutiliz�veis
 * ? CSS Module encapsulado
 * ? Utils/formatters organizados
 * ? Totalmente test�vel
 */

import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { User, Building2, MessageCircle, BarChart3, DollarSign, FileText } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';

// Componentes externos (mesmo n�vel)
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
  // ===== ESTADO =====
  const [activeTab, setActiveTab] = useState('atendimento');
  const [activeSubTab, setActiveSubTab] = useState<string | null>('atendimento');
  const [isEditing, setIsEditing] = useState(false);
  const [showCreateDeal, setShowCreateDeal] = useState(false);
  const [createMode, setCreateMode] = useState<'conversation' | 'company'>('conversation');
  
  // Estado para Tab Cliente (PF/PJ)
  const [clientType, setClientType] = useState<'pf' | 'pj'>('pf');
  const [showCreateClient, setShowCreateClient] = useState(false);
  const [createClientMode, setCreateClientMode] = useState<'pf' | 'pj'>('pf');
  
  // Estado para edi��o de dados de atendimento
  const [editedData, setEditedData] = useState({
    conversation_summary: conversation.conversation_summary || '',
    lead_origin: conversation.lead_origin || '',
    lead_category: conversation.lead_category || '',
    negotiation_value: String(conversation.negotiation_value || '')
  });

  // ===== HOOKS PRIVADOS =====
  const { client, clientLoading, setClient } = useLeadData(conversation);
  const { updateClient, linkClientToConversation } = useClientOperations();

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
        .from('mod_comercial_atendimento_chat_conversations')
        .update(updatePayload)
        .eq('id', conversation.id);
        
      if (error) throw error;
      
      toast.success('Informa��es salvas com sucesso!');
      setIsEditing(false);
    } catch (e) {
      console.error('Erro ao salvar informa��es do lead:', e);
      toast.error('N�o foi poss�vel salvar. Tente novamente.');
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
                <span className="font-semibold transition-colors duration-200">Estat�sticas</span>
              </div>
            </button>
          </div>
        </div>

        {/* ===== SUB-MENU CLIENTE (PF/PJ) ===== */}
        {activeTab === 'cliente' && (
          <div className="bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-700 flex-shrink-0">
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
                    <span className="font-medium">Pessoa F�sica</span>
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
                    <span className="font-medium">Pessoa Jur�dica</span>
                  </div>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        {/* ===== SUB-MENU ATENDIMENTO ===== */}
        {activeTab === 'atendimento' && (
          <div className="bg-background dark:bg-background dark:bg-gray-800 border-b border-border/60 dark:border-border/40 dark:border-gray-700 flex-shrink-0">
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
                    <span className="font-medium">Informa��es</span>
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

        {/* ===== CONTE�DO DAS TABS ===== */}
        <div className={styles.contentArea}>
          {/* Gradiente de transi��o do menu para o conte�do */}
          <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-b from-blue-50/80 via-blue-50/40 to-transparent dark:from-blue-900/30 dark:via-blue-900/15 dark:to-transparent" />
          
          <Tabs value={activeTab} className="w-full h-full flex flex-col">
            <ScrollArea className={styles.scrollArea}>
              
              {/* TAB: ATENDIMENTO */}
              <TabsContent value="atendimento" className={styles.tabContent}>
                {activeSubTab === 'atendimento' ? (
                  <div className="space-y-4">
                    {/* ===== INFORMA��ES DE ATENDIMENTO (Subcomponente) ===== */}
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
                      <Card className="shadow-sm border-0 bg-background dark:bg-background dark:bg-gray-800">
                        <CardHeader className="pb-3 border-b border-gray-100 dark:border-gray-700">
                          <CardTitle className="text-base flex items-center gap-2">
                            <div className="p-1.5 bg-green-100 dark:bg-green-900 rounded-lg">
                              <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
                            </div>
                            Informa��es do Neg�cio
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

              {/* TAB: ESTAT�STICAS */}
              <TabsContent value="estatisticas" className={styles.tabContent}>
                {/* ===== ESTAT�STICAS (Subcomponente) ===== */}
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
                      setCreateMode('conversation');
                      setShowCreateDeal(true);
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

      {/* ===== DIALOG: CRIAR NEG�CIO ===== */}
      <Dialog open={showCreateDeal} onOpenChange={setShowCreateDeal}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Criar Neg�cio - {createMode === 'company' ? 'Empresa' : 'Cliente'}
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

