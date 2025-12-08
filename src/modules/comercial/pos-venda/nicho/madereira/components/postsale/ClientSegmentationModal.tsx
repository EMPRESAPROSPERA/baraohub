
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Search, Users, Filter } from 'lucide-react';
import { ClientFilters } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';

interface ClientSegmentationModalProps {
  onSearch: (filters: ClientFilters) => void;
  clientCount?: number;
  isLoading?: boolean;
}

export const ClientSegmentationModal: React.FC<ClientSegmentationModalProps> = ({
  onSearch,
  clientCount,
  isLoading = false
}) => {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<ClientFilters>({});

  const handleSearch = () => {
    const cleanedFilters: ClientFilters = {};
    
    // Converter 'all' para undefined (sem filtro)
    if (filters.produto && filters.produto !== 'all') {
      cleanedFilters.produto = filters.produto;
    }
    if (filters.situacao_atual && filters.situacao_atual !== 'all') {
      cleanedFilters.situacao_atual = filters.situacao_atual;
    }
    if (filters.pessoa && filters.pessoa.trim()) {
      cleanedFilters.pessoa = filters.pessoa.trim();
    }
    if (filters.grupo && filters.grupo.trim()) {
      cleanedFilters.grupo = filters.grupo.trim();
    }
    
    onSearch(cleanedFilters);
    setOpen(false);
  };

  const handleReset = () => {
    setFilters({});
    onSearch({});
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          className="mp-gradient-button text-white font-semibold px-8 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
          size="lg"
        >
          <Users className="w-5 h-5 mr-2" />
          Ver Clientes por Produto
          {typeof clientCount === 'number' && (
            <Badge variant="secondary" className="ml-2 bg-white/20 text-white">
              {clientCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[600px] mp-glass-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold mp-text-gradient">
            <Filter className="w-5 h-5" />
            Segmentar Clientes da Carteira
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="produto">Produto</Label>
              <Select 
                value={filters.produto || 'all'} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, produto: value === 'all' ? undefined : value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar produto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os produtos</SelectItem>
                  <SelectItem value="AUT">🚗 AUT</SelectItem>
                  <SelectItem value="IMV">🏠 IMV</SelectItem>
                  <SelectItem value="PES">👤 PES</SelectItem>
                  <SelectItem value="Seguro">🛡️ Seguro</SelectItem>
                  <SelectItem value="Plano de Saúde">🏥 Plano de Saúde</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="situacao">Situação Atual</Label>
              <Select 
                value={filters.situacao_atual || 'all'} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, situacao_atual: value === 'all' ? undefined : value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar situação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as situações</SelectItem>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Em Risco">Em Risco</SelectItem>
                  <SelectItem value="Perdido">Perdido</SelectItem>
                  <SelectItem value="Finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="pessoa">Buscar por pessoa</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="pessoa"
                  placeholder="Digite o nome da pessoa..."
                  value={filters.pessoa || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, pessoa: e.target.value || undefined }))}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="grupo">Buscar por grupo</Label>
              <Input
                id="grupo"
                placeholder="Digite o grupo..."
                value={filters.grupo || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, grupo: e.target.value || undefined }))}
              />
            </div>
          </div>

          <div className="flex justify-between gap-3 pt-4">
            <Button 
              variant="outline" 
              onClick={handleReset}
              className="flex-1"
            >
              Limpar Filtros
            </Button>
            <Button 
              onClick={handleSearch}
              disabled={isLoading}
              className="flex-1 mp-gradient-button"
            >
              {isLoading ? 'Buscando...' : 'Buscar Clientes'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
