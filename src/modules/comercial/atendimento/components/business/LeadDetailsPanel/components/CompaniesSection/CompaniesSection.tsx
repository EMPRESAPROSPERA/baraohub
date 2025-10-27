import React, { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Separator } from '@/core/ui/library/separator';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/core/ui/library/accordion';
import { Card, CardContent } from '@/core/ui/library/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/ui/library/popover';
import { Building2, Search, MoreVertical } from 'lucide-react';
import { useConversationCompanies } from '@/modules/comercial/atendimento/hooks/useConversationCompanies';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CreateNegocioForm } from '../../../CreateNegocioForm';
import styles from './CompaniesSection.module.css';

export interface CompaniesSectionProps {
  conversationId: string;
  client?: any | null;
  clientPhone?: string;
  showClientData?: boolean;
}

export const CompaniesSection: React.FC<CompaniesSectionProps> = ({ 
  conversationId, 
  client, 
  clientPhone, 
  showClientData = true 
}) => {
  const { companies, loading, linkCompany, unlinkCompany, searchCompanies } = useConversationCompanies(conversationId);
  
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [newCompany, setNewCompany] = useState({ name: '', document: '', phone: '', email: '' });
  
  const [showCreateDealCompany, setShowCreateDealCompany] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);

  const handleSearch = async () => {
    setSearching(true);
    try {
      const data = await searchCompanies(term);
      setResults(data);
    } finally {
      setSearching(false);
    }
  };

  const handleCreateCompany = async () => {
    if (!newCompany.name.trim()) {
      toast.error('Nome da empresa é obrigatório');
      return;
    }

    try {
      const { data: integration } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('user_id')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
        
      const userId = integration?.conv_owner_id;

      const { error } = await supabase.from('companies').insert({
        name: newCompany.name.trim(),
        document: newCompany.document?.trim() || null,
        phone: newCompany.phone?.trim() || null,
        email: newCompany.email?.trim() || null,
        user_id: userId,
      });

      if (!error) {
        toast.success('Empresa criada com sucesso!');
        setShowCreateCompany(false);
        setNewCompany({ name: '', document: '', phone: '', email: '' });
      } else {
        toast.error('Erro ao criar empresa');
      }
    } catch (err) {
      console.error('Erro ao criar empresa:', err);
      toast.error('Erro ao criar empresa');
    }
  };

  return (
    <>
      <div className={styles.container}>
        {/* Header com ações */}
        <div className={styles.header}>
          <div className={styles.title}>
            <div className={styles.titleIcon}>
              <Building2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            Empresas
          </div>
          
          {searchMode ? (
            <div className={styles.searchContainer}>
              <Input
                placeholder="Buscar para vincular (nome, CNPJ/CPF, telefone)"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                className={styles.searchInput}
              />
              <Button 
                size="sm" 
                onClick={handleSearch} 
                disabled={searching} 
                className={styles.searchButton}
                variant="secondary"
              >
                <Search className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" className={styles.cancelButton} onClick={() => setSearchMode(false)}>
                Cancelar
              </Button>
            </div>
          ) : (
            <div className={styles.actionButtons}>
              <Button 
                size="sm" 
                variant="outline" 
                className={styles.createButton}
                onClick={() => setShowCreateCompany(true)}
              >
                Criar
              </Button>
              <Button size="sm" className={styles.linkButton} onClick={() => setSearchMode(true)}>
                Vincular
              </Button>
            </div>
          )}
        </div>
        
        <Separator />
        
        <div className={styles.content}>
          {/* Dados do Cliente */}
          {showClientData && client && (
            <div className={styles.clientDataBox}>
              <div className={styles.clientDataTitle}>Dados do Cliente</div>
              <div className={styles.clientDataGrid}>
                <div className={styles.clientDataItem}><span className={styles.clientDataLabel}>Nome:</span> {client?.name || '-'}</div>
                <div className={styles.clientDataItem}><span className={styles.clientDataLabel}>WhatsApp:</span> {clientPhone || '-'}</div>
                <div className={styles.clientDataItem}><span className={styles.clientDataLabel}>E-mail:</span> {client?.email || '-'}</div>
                <div className={`${styles.clientDataItem} lg:col-span-3`}><span className={styles.clientDataLabel}>Documento:</span> {client?.document || '-'}</div>
              </div>
            </div>
          )}

          {/* Resultados da busca */}
          {searchMode && results.length > 0 && (
            <div className={styles.searchResults}>
              {results.map((c) => (
                <div key={c.id} className={styles.searchResult}>
                  <div className={styles.searchResultInfo}>
                    <div className={styles.searchResultTitle}>{c.name}</div>
                    <div className={styles.searchResultDetails}>
                      {c.document || '-'}
                      <span className="mx-1">•</span>
                      {c.phone || '-'}
                      <span className="mx-1">•</span>
                      {c.email || '-'}
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="secondary" 
                    onClick={() => {
                      linkCompany({ companyId: c.id });
                      setSearchMode(false);
                      toast.success('Empresa vinculada!');
                    }} 
                    className={styles.searchResultButton}
                  >
                    Vincular
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Lista de empresas vinculadas */}
          <div className="space-y-3">
            <div className={styles.companiesListTitle}>
              Empresas vinculadas ({companies.length})
            </div>
            
            {loading ? (
              <div className={styles.loadingMessage}>Carregando...</div>
            ) : companies.length === 0 ? (
              <div className={styles.emptyMessage}>Nenhuma empresa vinculada</div>
            ) : (
              <Accordion type="single" collapsible className="w-full">
                {companies.map((c) => (
                  <AccordionItem key={c.id} value={c.id}>
                    <AccordionTrigger className="text-sm font-medium px-3 py-2 rounded-md hover:bg-muted/30 dark:bg-muted/20 dark:hover:bg-gray-800">
                      <div className="flex items-center gap-2">
                        <span>{c.name}</span>
                        <span className="text-xs text-muted-foreground">{c.document || '-'}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <Card className="border border-border/60 dark:border-border/40 dark:border-gray-700 bg-muted/30 dark:bg-muted/20 dark:bg-gray-900/30 rounded-md relative">
                        <CardContent className="pt-4 pb-12">
                          {/* Menu de ações */}
                          <div className="absolute top-2 right-2 flex items-center gap-2">
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="ghost" size="icon" className="rounded-full h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-44 p-2">
                                <div className="flex flex-col gap-2">
                                  <Button 
                                    variant="outline" 
                                    className="w-full h-8 px-3 text-xs justify-start text-red-600" 
                                    onClick={() => {
                                      unlinkCompany({ companyId: c.id });
                                      toast.success('Vínculo removido!');
                                    }}
                                  >
                                    Remover vínculo
                                  </Button>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                          
                          {/* Informações da empresa */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            <div><span className="font-medium">Nome:</span> {c.name || '-'}</div>
                            <div><span className="font-medium">Documento:</span> {c.document || '-'}</div>
                            <div><span className="font-medium">E-mail:</span> {c.email || '-'}</div>
                            <div><span className="font-medium">Telefone:</span> {c.phone || '-'}</div>
                            <div><span className="font-medium">Tipo:</span> {c.type || '-'}</div>
                            <div><span className="font-medium">Status:</span> {c.conv_status || '-'}</div>
                            <div className="md:col-span-2">
                              <span className="font-medium">Tags:</span> {(c.conv_tags || []).join(', ') || '-'}
                            </div>
                            <div className="md:col-span-2">
                              <span className="font-medium">Criada em:</span>{' '}
                              {c.conv_created_at ? new Date(c.conv_created_at).toLocaleDateString('pt-BR') : '-'}
                            </div>
                          </div>
                          
                          {/* Botão criar negócio */}
                          <Button 
                            size="sm" 
                            className="h-8 px-3 text-xs absolute bottom-2 right-2" 
                            onClick={() => {
                              setSelectedCompanyId(c.id);
                              setShowCreateDealCompany(true);
                            }}
                          >
                            Criar Negócio
                          </Button>
                        </CardContent>
                      </Card>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </div>
        </div>
      </div>

      {/* Dialog: Criar Empresa */}
      <Dialog open={showCreateCompany} onOpenChange={setShowCreateCompany}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Criar Empresa</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input 
              placeholder="Nome da Empresa *" 
              value={newCompany.name} 
              onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })} 
            />
            <Input 
              placeholder="CNPJ/CPF" 
              value={newCompany.document} 
              onChange={(e) => setNewCompany({ ...newCompany, document: e.target.value })} 
            />
            <Input 
              placeholder="Telefone" 
              value={newCompany.phone} 
              onChange={(e) => setNewCompany({ ...newCompany, phone: e.target.value })} 
            />
            <Input 
              placeholder="E-mail" 
              value={newCompany.email} 
              onChange={(e) => setNewCompany({ ...newCompany, email: e.target.value })} 
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowCreateCompany(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateCompany}>
                Criar Empresa
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Criar Negócio para Empresa */}
      <Dialog open={showCreateDealCompany} onOpenChange={setShowCreateDealCompany}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Criar Negócio - Empresa</DialogTitle>
          </DialogHeader>
          {selectedCompanyId && (
            <CreateNegocioForm
              conversationId={String(conversationId)}
              forceMode="company"
              defaultCompanyId={selectedCompanyId}
              allowedCompanyIds={[selectedCompanyId]}
              onSuccess={() => {
                setShowCreateDealCompany(false);
                toast.success('Negócio criado para empresa!');
              }}
              onCancel={() => setShowCreateDealCompany(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

