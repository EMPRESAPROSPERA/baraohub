/**
 * Modal para Adicionar Nova Empresa
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { toast } from 'sonner';
import { supabase } from '@/core/lib/supabase';
import { useCompanyTypes } from '../hooks/useCompanyTypes';
import { formatCNPJ, getCNPJError } from '../utils/cnpj';

interface AddCompanyModalProps {
  orgGroupId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddCompanyModal({ orgGroupId, isOpen, onClose, onSuccess }: AddCompanyModalProps) {
  const { data: companyTypes, isLoading: loadingTypes } = useCompanyTypes();
  const [tradeName, setTradeName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [code, setCode] = useState('');
  const [companyType, setCompanyType] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Auto-selecionar primeiro tipo quando carregar
  React.useEffect(() => {
    if (companyTypes && companyTypes.length > 0 && !companyType) {
      setCompanyType(companyTypes[0].code);
    }
  }, [companyTypes, companyType]);

  const handleSave = async () => {
    if (!tradeName.trim()) {
      toast.error('Nome Fantasia é obrigatório');
      return;
    }

    if (!legalName.trim()) {
      toast.error('Razão Social é obrigatória');
      return;
    }

    if (!code.trim()) {
      toast.error('Código é obrigatório');
      return;
    }

    // Validar CNPJ (se preenchido)
    if (cnpj.trim()) {
      const cnpjError = getCNPJError(cnpj);
      if (cnpjError) {
        toast.error(cnpjError);
        return;
      }
    }

    setIsLoading(true);
    
    try {
      const { error } = await supabase
        .from('vw_core_hub_companies')
        .insert({
          org_group_id: orgGroupId,
          trade_name: tradeName.trim(),
          legal_name: legalName.trim(),
          cnpj: cnpj.trim() || null,
          code: code.trim().toUpperCase(),
          company_type: companyType,
          status: 'active',
          metadata: {}
        });

      if (error) throw error;

      toast.success('Empresa criada com sucesso!');
      setTradeName('');
      setLegalName('');
      setCnpj('');
      setCode('');
      setCompanyType(companyTypes?.[0]?.code || '');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao criar empresa:', error);
      toast.error(error.message || 'Erro ao criar empresa');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova Empresa</DialogTitle>
          <DialogDescription>
            Adicione uma nova empresa ao grupo econômico
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="trade_name">Nome Fantasia *</Label>
            <Input
              id="trade_name"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              placeholder="Ex: Barão Móveis"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="legal_name">Razão Social *</Label>
            <Input
              id="legal_name"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Ex: Barão Móveis e Decorações Ltda"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cnpj">CNPJ</Label>
            <Input
              id="cnpj"
              value={cnpj}
              onChange={(e) => setCnpj(formatCNPJ(e.target.value))}
              placeholder="00.000.000/0000-00"
              maxLength={18}
            />
            <p className="text-xs text-muted-foreground">
              Opcional. Formato: XX.XXX.XXX/XXXX-XX
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Código *</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex: MOVEIS"
              maxLength={20}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="company_type">Tipo de Empresa *</Label>
            {loadingTypes ? (
              <div className="text-sm text-muted-foreground">Carregando tipos...</div>
            ) : (
              <Select value={companyType} onValueChange={setCompanyType}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {companyTypes?.map((type) => (
                    <SelectItem key={type.code} value={type.code}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Criando...' : 'Criar Empresa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

