import React, { useEffect, useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Separator } from "@/core/ui/library/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/core/ui/library/accordion";
import { Card, CardContent } from "@/core/ui/library/card";
import { DollarSign, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import styles from './DealsSection.module.css';

export interface DealsSectionProps {
  conversationId: string;
  negocioId: string | null;
  onCreate: () => void;
}

export const DealsSection: React.FC<DealsSectionProps> = ({ 
  conversationId, 
  negocioId, 
  onCreate 
}) => {
  const [linkedDeals, setLinkedDeals] = useState<unknown[]>([]);
  const [searchMode, setSearchMode] = useState(false);
  const [term, setTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<unknown[]>([]);
  const [usedDealIds, setUsedDealIds] = useState<string[]>([]);

  // Carregar neg�cios vinculados
  useEffect(() => {
    async function loadLinked() {
      try {
        if (!negocioId) {
          setLinkedDeals([]);
          return;
        }
        const { data, error } = await supabase
          .from('mod_comercial_crm_negocios')
          .select('id, title, stage, created_at')
          .eq('id', negocioId)
          .limit(1);
          
        if (error) return;
        setLinkedDeals(data || []);
      } catch (err) {
        console.error('Erro ao carregar neg�cios:', err);
      }
    }
    loadLinked();
  }, [negocioId]);

  const toggleSearchMode = async () => {
    const next = !searchMode;
    setSearchMode(next);
    
    if (next) {
      // Buscar IDs de deals j� usados
      const { data } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('negocio_id')
        .not('negocio_id', 'is', null);
        
      setUsedDealIds((data || []).map((r: unknown) => r.crm_deal_id).filter(Boolean));
    }
  };

  const handleSearch = async () => {
    setSearching(true);
    
    try {
      let query = supabase
        .from('mod_comercial_crm_negocios')
        .select('id, title, stage, created_at')
        .order('created_at', { ascending: false })
        .limit(25);
        
      if (term && term.trim()) {
        query = query.ilike('title', `%${term.trim()}%`);
      }
      
      const { data, error } = await query;
      
      if (!error) {
        const filtered = (data || []).filter((n: unknown) => !usedDealIds.includes(n.id));
        setResults(filtered);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleLinkDeal = async (dealId: string) => {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({ negocio_id: dealId, updated_at: new Date().toISOString() })
      .eq('id', conversationId);
      
    if (!error) {
      const linkedDeal = results.find((d) => d.id === dealId);
      if (linkedDeal) {
        setLinkedDeals((prev) => [...prev, linkedDeal]);
      }
      setSearchMode(false);
      toast.success('Neg�cio vinculado com sucesso!');
    } else {
      toast.error('N�o foi poss�vel vincular o neg�cio.');
    }
  };

  return (
    <div className={styles.container}>
      {/* Header com a��es */}
      <div className={styles.header}>
        <div className={styles.title}>
          <div className={styles.titleIcon}>
            <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
          </div>
          Neg�cios
        </div>
        
        {searchMode ? (
          <div className={styles.searchContainer}>
            <Input
              placeholder="Buscar para vincular (t�tulo)"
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
            <Button size="sm" variant="ghost" className={styles.cancelButton} onClick={toggleSearchMode}>
              Cancelar
            </Button>
          </div>
        ) : (
          <div className={styles.actionButtons}>
            <Button size="sm" variant="outline" className={styles.createButton} onClick={onCreate}>
              Criar
            </Button>
            <Button size="sm" className={styles.linkButton} onClick={toggleSearchMode}>
              Vincular
            </Button>
          </div>
        )}
      </div>
      
      <Separator />
      
      {/* Lista de neg�cios */}
      <div className={styles.content}>
        {linkedDeals.length === 0 ? (
          <div className={styles.emptyState}>
            Nenhum neg�cio vinculado.
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {linkedDeals.map((deal) => (
              <AccordionItem key={deal.id} value={deal.id}>
                <AccordionTrigger className="text-sm font-medium px-3 py-2 rounded-md hover:bg-muted/30 dark:bg-muted/20 dark:hover:bg-gray-800">
                  <div className="flex items-center gap-2">
                    <span>{deal.title || deal.id}</span>
                    <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">{deal.stage || '-'}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <Card className="border border-border/60 dark:border-border/40 dark:border-gray-700 bg-muted/30 dark:bg-muted/20 dark:bg-gray-900/30 rounded-md">
                    <CardContent className="pt-4 pb-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div><span className="font-medium">T�tulo:</span> {deal.title || '-'}</div>
                        <div><span className="font-medium">Etapa:</span> {deal.stage || '-'}</div>
                        <div className="md:col-span-2">
                          <span className="font-medium">Criado em:</span>{' '}
                          {deal.conv_created_at ? new Date(deal.conv_created_at).toLocaleDateString('pt-BR') : '-'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}

        {/* Resultados da busca */}
        {searchMode && (
          <div className={styles.searchResults}>
            {results.length === 0 ? (
              <div className={styles.emptyState}>
                {term ? 'Nenhum neg�cio encontrado.' : 'Digite para buscar neg�cios dispon�veis.'}
              </div>
            ) : (
              results.map((d) => (
                <div key={d.id} className={styles.searchResult}>
                  <div className={styles.searchResultInfo}>
                    <div className={styles.searchResultTitle}>{d.title || d.id}</div>
                    <div className={styles.searchResultDetails}>
                      Etapa: {d.stage || '-'} � Criado em{' '}
                      {d.conv_created_at ? new Date(d.conv_created_at).toLocaleDateString('pt-BR') : '-'}
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="secondary" 
                    className={styles.searchResultButton}
                    onClick={() => handleLinkDeal(d.id)}
                  >
                    Vincular
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

