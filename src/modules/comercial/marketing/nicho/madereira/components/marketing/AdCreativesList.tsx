
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from "@/core/ui/library/button";
import { Plus, Filter } from 'lucide-react';
import { AdCreativeCard } from './AdCreativeCard';
import { CreativeDetailModal } from './CreativeDetailModal';
import { CampaignCreative } from "../../types/creative";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";

interface AdCreativesListProps {
  campaignId: string;
  onCreateCreative: () => void;
}

export const AdCreativesList = ({ campaignId, onCreateCreative }: AdCreativesListProps) => {
  const [selectedCreative, setSelectedCreative] = useState<CampaignCreative | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: creatives = [], isLoading, refetch } = useQuery({
    queryKey: ['campaign-creatives', campaignId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campaign_creatives')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as CampaignCreative[];
    },
    enabled: !!campaignId
  });

  const filteredCreatives = creatives.filter(creative => {
    if (statusFilter === 'all') return true;
    return creative.workflow_status === statusFilter;
  });

  const handleViewCreative = (creative: CampaignCreative) => {
    setSelectedCreative(creative);
  };

  const handleCloseModal = () => {
    setSelectedCreative(null);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Carregando criativos...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold">Criativos da Campanha</h3>
          <Badge variant="outline">
            {filteredCreatives.length} criativo{filteredCreatives.length !== 1 ? 's' : ''}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="planejamento">Planejamento</SelectItem>
                <SelectItem value="pronto_para_desenvolvimento">Pronto para Desenvolvimento</SelectItem>
                <SelectItem value="em_desenvolvimento">Em Desenvolvimento</SelectItem>
                <SelectItem value="pronto_para_aprovacao">Pronto para Aprovação</SelectItem>
                <SelectItem value="aprovado_marketing">Aprovado Marketing</SelectItem>
                <SelectItem value="publicado">Publicado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={onCreateCreative} className="gap-2">
            <Plus className="h-4 w-4" />
            Criar Criativo
          </Button>
        </div>
      </div>

      {filteredCreatives.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {statusFilter === 'all' 
              ? 'Nenhum criativo encontrado. Crie seu primeiro criativo!'
              : 'Nenhum criativo encontrado com este status.'
            }
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCreatives.map((creative) => (
            <AdCreativeCard
              key={creative.id}
              creative={creative}
              onView={handleViewCreative}
              onRefresh={refetch}
            />
          ))}
        </div>
      )}

      {selectedCreative && (
        <CreativeDetailModal
          creative={selectedCreative}
          isOpen={!!selectedCreative}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};
