/**
 * Step 5: Importar Contatos via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Users, Loader2, CheckCircle, AlertCircle, RefreshCw, Trash2, AlertTriangle, Info, Calendar, Clock, User, Phone, Mail, Tag, FileText, Search, Filter, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/comercial/atendimento/services/n8nSetupService';
import { getContactsByInstance, deleteContact, deleteAllContactsFromInstance, getContactHistory } from '@/modules/comercial/atendimento/services/contactsService';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface StepImportContactsProps {
  setupData: any;
  onRefresh: () => void;
  instanceId: string | null;
}

const StepImportContacts: React.FC<StepImportContactsProps> = ({
  setupData,
  onRefresh,
  instanceId,
}) => {
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [contactsList, setContactsList] = useState<any[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [contactDetailsOpen, setContactDetailsOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  const [contactHistory, setContactHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  
  // Estados para busca e filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'individual' | 'group'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    if (setupData?.step_contacts_total && setupData?.step_contacts_imported) {
      const calc = Math.round((setupData.step_contacts_imported / setupData.step_contacts_total) * 100);
      setProgress(calc);
    }
    
    // Carregar contatos da tabela dedicada quando o componente é montado
    if (instanceId) {
      loadContactsFromTable();
    }
  }, [setupData, instanceId]);

  const loadContactsFromTable = async () => {
    if (!instanceId) return;
    
    try {
      const result = await getContactsByInstance(instanceId, {
        activeOnly: true,
        limit: 100, // Limitar para preview
      });
      
      if (result.data) {
        setContactsList(result.data);
        console.log('[StepImportContacts] Contatos carregados da tabela:', {
          total: result.data.length,
          stepTotal: setupData?.step_contacts_total,
          stepImported: setupData?.step_contacts_imported,
        });
      }
    } catch (error) {
      console.error('[StepImportContacts] Erro ao carregar contatos:', error);
    }
  };

  const handleImport = async () => {
    if (!instanceId || !userId) {
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    try {
      const result = await executeSetupStep(
        setupData.id,
        'find_contacts',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: setupData.step_create_data?.instance_name,
          company_id: setupData.company_id,
          data: {
            instance_name: setupData.step_create_data?.instance_name,
            company_id: setupData.company_id,
            action_type: 'find_contacts',
            import_all: true,
          },
        },
        userId
      );

      if (result.success && result.data) {
        const totalContacts = result.data.total || 0;
        const imported = result.data.imported || 0;
        const updatedCount = result.data.updated || 0;
        const addedCount = result.data.added || 0;
        const deletedCount = result.data.deleted || 0;
        const reactivatedCount = result.data.reactivated || 0;
        
        // Recarregar contatos da tabela após importação
        await loadContactsFromTable();
        
        // Mensagem diferente para primeira importação vs reimportação
        const isReimport = isCompleted;
        let message = '';
        if (isReimport) {
          const parts = [];
          if (updatedCount > 0) parts.push(`${updatedCount} atualizados`);
          if (addedCount > 0) parts.push(`${addedCount} novos adicionados`);
          if (reactivatedCount > 0) parts.push(`${reactivatedCount} reativados`);
          if (deletedCount > 0) parts.push(`${deletedCount} marcados como inativos`);
          message = `Contatos atualizados! ${parts.join(', ')}. Total: ${imported} contatos ativos.`;
        } else {
          message = `${totalContacts} contatos foram encontrados e ${imported} foram importados.`;
        }
        
        toast({
          title: isReimport ? 'Contatos atualizados!' : 'Contatos encontrados!',
          description: message,
        });
        
        // Aguardar um pouco antes de recarregar para garantir que o banco foi atualizado
        setTimeout(() => {
          onRefresh();
        }, 1000);
      } else {
        toast({
          title: 'Erro ao buscar contatos',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error importing contacts:', error);
      toast({
        title: 'Erro',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!userId) return;

    setIsDeleting(true);
    try {
      const result = await deleteContact(contactId, userId);
      
      if (result.success) {
        toast({
          title: 'Contato excluído',
          description: 'O contato foi marcado como inativo com sucesso.',
        });
        setDeleteDialogOpen(false);
        setContactToDelete(null);
        await loadContactsFromTable();
        onRefresh();
      } else {
        toast({
          title: 'Erro ao excluir contato',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error deleting contact:', error);
      toast({
        title: 'Erro',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!instanceId || !userId) return;

    setIsDeleting(true);
    try {
      const result = await deleteAllContactsFromInstance(instanceId, userId);
      
      if (result.success) {
        toast({
          title: 'Contatos excluídos',
          description: `${result.deletedCount || 0} contatos foram marcados como inativos com sucesso.`,
        });
        setDeleteAllDialogOpen(false);
        setContactsList([]);
        onRefresh();
      } else {
        toast({
          title: 'Erro ao excluir contatos',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error deleting all contacts:', error);
      toast({
        title: 'Erro',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const status = setupData?.step_contacts_status || 'pending';
  const isCompleted = status === 'completed';
  const isProcessing = status === 'processing';
  const isFailed = status === 'failed';
  const canImport = setupData?.step_connect_status === 'completed';

  return (
    <div className="space-y-6">
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Contatos importados com sucesso!
            <br />
            <span className="text-sm">
              Total: {setupData.step_contacts_imported} de {setupData.step_contacts_total}
            </span>
          </AlertDescription>
        </Alert>
      )}

      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro: {setupData.step_contacts_error}
          </AlertDescription>
        </Alert>
      )}

      {!canImport && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Conectar" antes de importar contatos.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {(isProcessing || isImporting) && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Importando contatos...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
                <p className="text-xs text-muted-foreground text-center">
                  {setupData.step_contacts_imported || 0} de {setupData.step_contacts_total || 0} contatos
                </p>
              </div>
            )}

            <div className="flex gap-2">
              {!isCompleted && (
                <Button
                  onClick={handleImport}
                  disabled={!canImport || isImporting || isProcessing}
                  className="flex-1"
                  size="lg"
                >
                  {isImporting || isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importando Contatos...
                    </>
                  ) : (
                    <>
                      <Users className="h-4 w-4 mr-2" />
                      Importar Contatos
                    </>
                  )}
                </Button>
              )}
              
              {isCompleted && (
                <Button
                  onClick={handleImport}
                  disabled={!canImport || isImporting || isProcessing}
                  className="flex-1"
                  size="lg"
                  variant="outline"
                >
                  {isImporting || isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Atualizando Contatos...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Importar Novamente
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {contactsList.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {(() => {
                // Aplicar filtros e busca
                const filteredContacts = contactsList.filter((contact: any) => {
                  // Filtro de busca
                  const matchesSearch = searchTerm === '' || 
                    (contact.ev_push_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (contact.ev_remote_jid || '').toLowerCase().includes(searchTerm.toLowerCase());
                  
                  // Filtro de tipo
                  const matchesType = 
                    filterType === 'all' || 
                    (filterType === 'individual' && !contact.ev_is_group) ||
                    (filterType === 'group' && contact.ev_is_group);
                  
                  // Filtro de status
                  const matchesStatus = 
                    filterStatus === 'all' || 
                    (filterStatus === 'active' && contact.is_active) ||
                    (filterStatus === 'inactive' && !contact.is_active);
                  
                  return matchesSearch && matchesType && matchesStatus;
                });
                
                // Separar e ordenar contatos filtrados
                const individualContacts = filteredContacts
                  .filter((c: any) => !c.ev_is_group)
                  .sort((a: any, b: any) => {
                    const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
                    const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
                    return nameA.localeCompare(nameB, 'pt-BR');
                  });
                
                const groupContacts = filteredContacts
                  .filter((c: any) => c.ev_is_group)
                  .sort((a: any, b: any) => {
                    const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
                    const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
                    return nameA.localeCompare(nameB, 'pt-BR');
                  });

                const renderContact = (contact: any, index: number) => (
                  <div
                    key={index}
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={async () => {
                      setSelectedContact(contact);
                      setContactDetailsOpen(true);
                      setIsLoadingHistory(true);
                      try {
                        const historyResult = await getContactHistory(contact.id, 10);
                        if (historyResult.data) {
                          setContactHistory(historyResult.data);
                        }
                      } catch (error) {
                        console.error('Erro ao carregar histórico:', error);
                      } finally {
                        setIsLoadingHistory(false);
                      }
                    }}
                  >
                    {contact.ev_profile_pic_url ? (
                      <img
                        src={contact.ev_profile_pic_url}
                        alt={contact.ev_push_name || 'Sem nome'}
                        className="h-10 w-10 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <Users className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {contact.ev_push_name || 'Sem nome'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.ev_remote_jid?.replace('@s.whatsapp.net', '') || 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {contact.ev_is_group && (
                        <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-1 rounded">
                          Grupo
                        </span>
                      )}
                      {!contact.is_active && (
                        <span className="text-xs bg-gray-100 text-gray-600 dark:bg-gray-900 dark:text-gray-400 px-2 py-1 rounded">
                          Inativo
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevenir que o click abra o modal de detalhes
                          setContactToDelete(contact.id);
                          setDeleteDialogOpen(true);
                        }}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );

                return (
                  <>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-semibold">Contatos Encontrados</h3>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            {contactsList.length} total
                            {filteredContacts.length < contactsList.length && (
                              <span className="ml-2 text-xs">
                                ({filteredContacts.length} filtrados)
                              </span>
                            )}
                          </span>
                          {contactsList.length > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDeleteAllDialogOpen(true)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Excluir Todos
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Barra de Busca e Filtros */}
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Buscar por nome ou número..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 pr-9"
                          />
                          {searchTerm && (
                            <button
                              onClick={() => setSearchTerm('')}
                              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        
                        <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
                          <SelectTrigger className="w-[180px]">
                            <Filter className="h-4 w-4 mr-2" />
                            <SelectValue placeholder="Tipo" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos os tipos</SelectItem>
                            <SelectItem value="individual">💬 Individuais</SelectItem>
                            <SelectItem value="group">👥 Grupos</SelectItem>
                          </SelectContent>
                        </Select>
                        
                        <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                          <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            <SelectItem value="active">✓ Ativos</SelectItem>
                            <SelectItem value="inactive">✗ Inativos</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Contador de resultados */}
                      {filteredContacts.length > 0 && (
                        <div className="flex items-center gap-4 text-xs text-muted-foreground px-1">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {individualContacts.length} individuais
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {groupContacts.length} grupos
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Mensagem de sem resultados */}
                    {filteredContacts.length === 0 && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          {searchTerm || filterType !== 'all' || filterStatus !== 'all' 
                            ? 'Nenhum contato encontrado com os filtros aplicados.'
                            : 'Nenhum contato encontrado.'}
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Contatos Individuais */}
                    {individualContacts.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 sticky top-0 bg-background py-2 z-10">
                          <div className="h-px flex-1 bg-border" />
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
                            💬 Contatos Individuais ({individualContacts.length})
                          </h4>
                          <div className="h-px flex-1 bg-border" />
                        </div>
                        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                          {individualContacts.map((contact, index) => renderContact(contact, index))}
                        </div>
                      </div>
                    )}

                    {/* Grupos */}
                    {groupContacts.length > 0 && (
                      <div className="space-y-2 mt-6">
                        <div className="flex items-center gap-2 sticky top-0 bg-background py-2 z-10">
                          <div className="h-px flex-1 bg-border" />
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
                            👥 Grupos ({groupContacts.length})
                          </h4>
                          <div className="h-px flex-1 bg-border" />
                        </div>
                        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                          {groupContacts.map((contact, index) => renderContact(contact, index))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Nota:</strong> A importação pode levar alguns minutos dependendo da quantidade de contatos.
        </AlertDescription>
      </Alert>

      {/* Dialog de confirmação para deletar contato */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Contato</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir este contato? Ele será marcado como inativo, mas poderá ser reativado se aparecer novamente em uma nova importação.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setContactToDelete(null);
              }}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => contactToDelete && handleDeleteContact(contactToDelete)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmação para deletar todos */}
      <Dialog open={deleteAllDialogOpen} onOpenChange={setDeleteAllDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Excluir Todos os Contatos
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir todos os {contactsList.length} contatos desta instância? Eles serão marcados como inativos, mas poderão ser reativados se aparecerem novamente em uma nova importação.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteAllDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAll}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir Todos
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de detalhes do contato */}
      <Dialog open={contactDetailsOpen} onOpenChange={setContactDetailsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Detalhes do Contato
            </DialogTitle>
          </DialogHeader>
          
          {selectedContact && (
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6">
                {/* Informações Básicas */}
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    {selectedContact.ev_profile_pic_url ? (
                      <img
                        src={selectedContact.ev_profile_pic_url}
                        alt={selectedContact.ev_push_name || 'Sem nome'}
                        className="h-20 w-20 rounded-full object-cover border-2 border-border"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center border-2 border-border">
                        <Users className="h-10 w-10 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-semibold">
                          {selectedContact.ev_push_name || 'Sem nome'}
                        </h3>
                        {selectedContact.ev_is_group && (
                          <Badge variant="secondary">
                            <Users className="h-3 w-3 mr-1" />
                            Grupo
                          </Badge>
                        )}
                        {!selectedContact.is_active && (
                          <Badge variant="outline">
                            Inativo
                          </Badge>
                        )}
                        {selectedContact.ev_is_saved && (
                          <Badge variant="default">
                            Salvo nos Contatos
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          <span>{selectedContact.ev_remote_jid?.replace('@s.whatsapp.net', '') || 'N/A'}</span>
                        </div>
                        {selectedContact.ev_type && (
                          <div className="flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            <span>{selectedContact.ev_type}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Informações da Evolution API */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Informações da Evolution API
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">ID (Evolution):</span>
                      <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_id}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Remote JID:</span>
                      <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_remote_jid || 'N/A'}</p>
                    </div>
                    {selectedContact.ev_instance_id && (
                      <div>
                        <span className="text-muted-foreground">Instance ID:</span>
                        <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_instance_id}</p>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">Tipo:</span>
                      <p className="mt-1">{selectedContact.ev_type || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Informações do Sistema */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Informações do Sistema
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Fonte de Importação:</span>
                      <p className="mt-1">
                        {selectedContact.import_source === 'evolution_api' && 'Evolution API'}
                        {selectedContact.import_source === 'manual' && 'Manual'}
                        {selectedContact.import_source === 'crm_sync' && 'Sincronização CRM'}
                        {selectedContact.import_source === 'migration' && 'Migração'}
                        {!selectedContact.import_source && 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Status:</span>
                      <p className="mt-1">
                        <Badge variant={selectedContact.is_active ? "default" : "outline"}>
                          {selectedContact.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </p>
                    </div>
                    {selectedContact.created_at && (
                      <div>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Criado em:
                        </span>
                        <p className="mt-1 text-xs">
                          {new Date(selectedContact.created_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedContact.last_seen_at && (
                      <div>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Última vez visto:
                        </span>
                        <p className="mt-1 text-xs">
                          {new Date(selectedContact.last_seen_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedContact.deleted_at && (
                      <div>
                        <span className="text-muted-foreground">Marcado como inativo em:</span>
                        <p className="mt-1 text-xs text-destructive">
                          {new Date(selectedContact.deleted_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  {selectedContact.tags && selectedContact.tags.length > 0 && (
                    <div>
                      <span className="text-muted-foreground text-sm">Tags:</span>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {selectedContact.tags.map((tag: string, idx: number) => (
                          <Badge key={idx} variant="outline">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {selectedContact.notes && (
                    <div>
                      <span className="text-muted-foreground text-sm">Notas:</span>
                      <p className="mt-1 text-sm bg-muted/50 p-2 rounded">{selectedContact.notes}</p>
                    </div>
                  )}
                </div>

                {/* Histórico de Mudanças */}
                {contactHistory.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Histórico de Mudanças
                      </h4>
                      <div className="space-y-2">
                        {contactHistory.map((entry: any, idx: number) => (
                          <div key={idx} className="border rounded p-3 space-y-1">
                            <div className="flex items-center justify-between">
                              <Badge variant={
                                entry.change_type === 'created' ? 'default' :
                                entry.change_type === 'updated' ? 'secondary' :
                                entry.change_type === 'deleted' ? 'destructive' :
                                'outline'
                              }>
                                {entry.change_type === 'created' && 'Criado'}
                                {entry.change_type === 'updated' && 'Atualizado'}
                                {entry.change_type === 'deleted' && 'Inativado'}
                                {entry.change_type === 'reactivated' && 'Reativado'}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {new Date(entry.changed_at).toLocaleString('pt-BR')}
                              </span>
                            </div>
                            {entry.changed_fields && entry.changed_fields.length > 0 && (
                              <p className="text-xs text-muted-foreground">
                                Campos alterados: {entry.changed_fields.join(', ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {isLoadingHistory && (
                  <div className="text-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                    <p className="text-xs text-muted-foreground mt-2">Carregando histórico...</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setContactDetailsOpen(false)}>
              Fechar
            </Button>
            {selectedContact && !selectedContact.is_active && (
              <Button
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  setContactDetailsOpen(false);
                  setContactToDelete(selectedContact.id);
                  setDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir Permanentemente
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StepImportContacts;
