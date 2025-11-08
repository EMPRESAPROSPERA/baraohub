/**
 * Componente compartilhado para exibir lista de contatos
 * Reutilizado no setup e na página de detalhes da instância
 */

import React, { useState } from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/core/ui/library/dialog";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Separator } from "@/core/ui/library/separator";
import { 
  Users, User, Search, X, Trash2, Info, Calendar, Clock, Phone, Tag, FileText, 
  ChevronLeft, ChevronRight, Loader2, AlertTriangle 
} from 'lucide-react';

interface Contact {
  id: string;
  ev_id?: string;
  ev_remote_jid?: string;
  ev_push_name?: string;
  ev_profile_pic_url?: string;
  ev_is_group?: boolean;
  ev_is_saved?: boolean;
  ev_type?: string;
  ev_instance_id?: string;
  is_active?: boolean;
  import_source?: string;
  created_at?: string;
  last_seen_at?: string;
  deleted_at?: string;
  tags?: string[];
  notes?: string;
}

interface ContactsListProps {
  contacts: Contact[];
  totalCount?: number;
  inactiveCount?: number;
  isLoading?: boolean;
  onDeleteContact?: (contactId: string) => void;
  onDeleteAll?: () => void;
  onViewDetails?: (contact: Contact) => void;
  onReactivateInactive?: () => void;
  showImportActions?: boolean;
  isDeleting?: boolean;
}

export const ContactsList: React.FC<ContactsListProps> = ({
  contacts,
  totalCount = 0,
  inactiveCount = 0,
  isLoading = false,
  onDeleteContact,
  onDeleteAll,
  onViewDetails,
  onReactivateInactive,
  showImportActions = false,
  isDeleting = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [activeContactTab, setActiveContactTab] = useState<'individual' | 'group'>('individual');
  const [currentPage, setCurrentPage] = useState(1);
  const [contactsPerPage, setContactsPerPage] = useState<number>(50);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<string | null>(null);
  const [contactDetailsOpen, setContactDetailsOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Carregando contatos...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (contacts.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Nenhum contato encontrado.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Aplicar filtros e busca
  const filteredContacts = contacts.filter((contact) => {
    const matchesSearch = searchTerm === '' || 
      (contact.ev_push_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contact.ev_remote_jid || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      filterStatus === 'all' || 
      (filterStatus === 'active' && contact.is_active) ||
      (filterStatus === 'inactive' && !contact.is_active);
    
    return matchesSearch && matchesStatus;
  });
  
  // Separar e ordenar contatos filtrados
  const individualContacts = filteredContacts
    .filter((c) => !c.ev_is_group)
    .sort((a, b) => {
      const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
      const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
      return nameA.localeCompare(nameB, 'pt-BR');
    });
  
  const groupContacts = filteredContacts
    .filter((c) => c.ev_is_group)
    .sort((a, b) => {
      const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
      const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
      return nameA.localeCompare(nameB, 'pt-BR');
    });
  
  // Selecionar contatos baseado na tab ativa
  const currentTabContacts = activeContactTab === 'individual' ? individualContacts : groupContacts;
  
  // Aplicar paginação
  const totalPages = Math.ceil(currentTabContacts.length / contactsPerPage);
  
  // Resetar página se estiver além do total
  if (currentPage > totalPages && totalPages > 0) {
    setCurrentPage(totalPages);
  }
  
  const startIndex = (currentPage - 1) * contactsPerPage;
  const endIndex = startIndex + contactsPerPage;
  const paginatedContacts = currentTabContacts.slice(startIndex, endIndex);

  const handleContactClick = (contact: Contact) => {
    setSelectedContact(contact);
    setContactDetailsOpen(true);
    if (onViewDetails) {
      onViewDetails(contact);
    }
  };

  const handleDeleteClick = (contactId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setContactToDelete(contactId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (contactToDelete && onDeleteContact) {
      onDeleteContact(contactToDelete);
    }
    setDeleteDialogOpen(false);
    setContactToDelete(null);
  };

  const renderContact = (contact: Contact, index: number) => (
    <div
      key={contact.id || index}
      className={`flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors ${
        !contact.is_active ? 'opacity-60 bg-gray-50 dark:bg-gray-900/30 border-gray-300 dark:border-gray-700' : ''
      }`}
      onClick={() => handleContactClick(contact)}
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
        <p className={`text-sm font-medium truncate ${!contact.is_active ? 'line-through text-gray-500' : ''}`}>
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
          <Badge variant="outline" className="text-xs bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-300 dark:border-orange-700">
            Inativo
          </Badge>
        )}
        {onDeleteContact && (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => handleDeleteClick(contact.id, e)}
            className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {inactiveCount > 0 && showImportActions && onReactivateInactive && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <strong>⚠️ {inactiveCount} contatos foram marcados como inativos</strong>
                <p className="mt-1 text-sm">
                  Clique em "Reativar Contatos" para restaurá-los.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={onReactivateInactive}
                disabled={isDeleting}
                className="ml-4"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Reativando...
                  </>
                ) : (
                  <>
                    <Users className="h-4 w-4 mr-2" />
                    Reativar Contatos
                  </>
                )}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {/* Header com Estatísticas */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b">
              <div>
                <h3 className="text-lg font-semibold">Contatos Encontrados</h3>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                  <Badge variant="secondary" className="font-normal">
                    {totalCount || contacts.length} total
                  </Badge>
                  {inactiveCount > 0 && (
                    <>
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400 dark:border-green-800 font-normal">
                        {(totalCount || contacts.length) - inactiveCount} ativos
                      </Badge>
                      <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-400 dark:border-orange-800 font-normal">
                        {inactiveCount} inativos
                      </Badge>
                    </>
                  )}
                </div>
              </div>
              
              {contacts.length > 0 && onDeleteAll && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteAllDialogOpen(true)}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir Todos
                </Button>
              )}
            </div>

            {/* Filtros Compactos */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="relative sm:col-span-6">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome ou número..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9 pr-9 h-9"
                />
                {searchTerm && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setCurrentPage(1);
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              <div className="sm:col-span-3">
                <Select value={filterStatus} onValueChange={(value: any) => {
                  setFilterStatus(value);
                  setCurrentPage(1);
                }}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="active">✓ Ativos</SelectItem>
                    <SelectItem value="inactive">✗ Inativos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="sm:col-span-3">
                <Select value={contactsPerPage.toString()} onValueChange={(value: string) => {
                  const newValue = value === 'all' ? 999999 : parseInt(value);
                  setContactsPerPage(newValue);
                  setCurrentPage(1);
                }}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 por página</SelectItem>
                    <SelectItem value="20">20 por página</SelectItem>
                    <SelectItem value="50">50 por página</SelectItem>
                    <SelectItem value="100">100 por página</SelectItem>
                    <SelectItem value="all">Exibir todos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Tabs para Individuais vs Grupos */}
            <Tabs value={activeContactTab} onValueChange={(value: any) => {
              setActiveContactTab(value);
              setCurrentPage(1);
            }}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="individual" className="gap-2">
                  <User className="h-4 w-4" />
                  Individuais ({individualContacts.length})
                </TabsTrigger>
                <TabsTrigger value="group" className="gap-2">
                  <Users className="h-4 w-4" />
                  Grupos ({groupContacts.length})
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="individual" className="mt-4">
                {paginatedContacts.length === 0 ? (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      {searchTerm || filterStatus !== 'all' 
                        ? 'Nenhum contato individual encontrado com os filtros aplicados.'
                        : 'Nenhum contato individual encontrado.'}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <>
                    <div className="space-y-2">
                      {paginatedContacts.map((contact, index) => renderContact(contact, startIndex + index))}
                    </div>
                    
                    {/* Paginação */}
                    {totalPages > 1 && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t">
                        <div className="text-xs text-muted-foreground order-2 sm:order-1">
                          Exibindo <span className="font-semibold text-foreground">{paginatedContacts.length}</span> de{' '}
                          <span className="font-semibold text-foreground">{currentTabContacts.length}</span> contatos
                        </div>
                        
                        <div className="flex items-center gap-2 order-1 sm:order-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}
                            className="h-8 w-8 p-0"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          
                          <div className="flex items-center gap-1">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              let pageNum;
                              if (totalPages <= 5) {
                                pageNum = i + 1;
                              } else if (currentPage <= 3) {
                                pageNum = i + 1;
                              } else if (currentPage >= totalPages - 2) {
                                pageNum = totalPages - 4 + i;
                              } else {
                                pageNum = currentPage - 2 + i;
                              }
                              return (
                                <Button
                                  key={pageNum}
                                  variant={currentPage === pageNum ? 'default' : 'ghost'}
                                  size="sm"
                                  onClick={() => setCurrentPage(pageNum)}
                                  className="h-8 w-8 p-0 text-xs"
                                >
                                  {pageNum}
                                </Button>
                              );
                            })}
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}
                            className="h-8 w-8 p-0"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="text-xs text-muted-foreground order-3 hidden sm:block">
                          Página <span className="font-semibold text-foreground">{currentPage}</span> de{' '}
                          <span className="font-semibold text-foreground">{totalPages}</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </TabsContent>
              
              <TabsContent value="group" className="mt-4">
                {paginatedContacts.length === 0 ? (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      {searchTerm || filterStatus !== 'all' 
                        ? 'Nenhum grupo encontrado com os filtros aplicados.'
                        : 'Nenhum grupo encontrado.'}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <>
                    <div className="space-y-2">
                      {paginatedContacts.map((contact, index) => renderContact(contact, startIndex + index))}
                    </div>
                    
                    {/* Paginação - mesma estrutura */}
                    {totalPages > 1 && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t">
                        <div className="text-xs text-muted-foreground order-2 sm:order-1">
                          Exibindo <span className="font-semibold text-foreground">{paginatedContacts.length}</span> de{' '}
                          <span className="font-semibold text-foreground">{currentTabContacts.length}</span> grupos
                        </div>
                        
                        <div className="flex items-center gap-2 order-1 sm:order-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}
                            className="h-8 w-8 p-0"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          
                          <div className="flex items-center gap-1">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              let pageNum;
                              if (totalPages <= 5) {
                                pageNum = i + 1;
                              } else if (currentPage <= 3) {
                                pageNum = i + 1;
                              } else if (currentPage >= totalPages - 2) {
                                pageNum = totalPages - 4 + i;
                              } else {
                                pageNum = currentPage - 2 + i;
                              }
                              return (
                                <Button
                                  key={pageNum}
                                  variant={currentPage === pageNum ? 'default' : 'ghost'}
                                  size="sm"
                                  onClick={() => setCurrentPage(pageNum)}
                                  className="h-8 w-8 p-0 text-xs"
                                >
                                  {pageNum}
                                </Button>
                              );
                            })}
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}
                            className="h-8 w-8 p-0"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="text-xs text-muted-foreground order-3 hidden sm:block">
                          Página <span className="font-semibold text-foreground">{currentPage}</span> de{' '}
                          <span className="font-semibold text-foreground">{totalPages}</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* Dialog de confirmação para deletar contato */}
      {onDeleteContact && (
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Excluir Contato</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir este contato? Ele será marcado como inativo.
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
                onClick={confirmDelete}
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
      )}

      {/* Dialog de confirmação para deletar todos */}
      {onDeleteAll && (
        <Dialog open={deleteAllDialogOpen} onOpenChange={setDeleteAllDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                Excluir Todos os Contatos
              </DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir todos os {contacts.length} contatos desta instância? Eles serão marcados como inativos.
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
                onClick={() => {
                  if (onDeleteAll) {
                    onDeleteAll();
                  }
                  setDeleteAllDialogOpen(false);
                }}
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
      )}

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
                    {selectedContact.ev_id && (
                      <div>
                        <span className="text-muted-foreground">ID (Evolution):</span>
                        <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_id}</p>
                      </div>
                    )}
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
                    {selectedContact.import_source && (
                      <div>
                        <span className="text-muted-foreground">Fonte de Importação:</span>
                        <p className="mt-1">
                          {selectedContact.import_source === 'evolution_api' && 'Evolution API'}
                          {selectedContact.import_source === 'manual' && 'Manual'}
                          {selectedContact.import_source === 'crm_sync' && 'Sincronização CRM'}
                          {selectedContact.import_source === 'migration' && 'Migração'}
                        </p>
                      </div>
                    )}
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
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setContactDetailsOpen(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

