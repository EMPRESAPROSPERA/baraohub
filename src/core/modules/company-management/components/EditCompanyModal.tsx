/**
 * Modal para Editar Empresa
 */

import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { toast } from 'sonner';
import { supabase } from '@/core/lib/supabase';
import { useCompanyTypes } from '../hooks/useCompanyTypes';
import { formatCNPJ, getCNPJError } from '../utils/cnpj';

interface Company {
  id: string;
  trade_name: string;
  legal_name: string;
  cnpj?: string | null;
  code: string;
  company_type: string;
  status: string;
}

interface EditCompanyModalProps {
  company: Company | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditCompanyModal({ company, isOpen, onClose, onSuccess }: EditCompanyModalProps) {
  const { data: companyTypes, isLoading: loadingTypes } = useCompanyTypes();
  const [tradeName, setTradeName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [code, setCode] = useState('');
  const [companyType, setCompanyType] = useState('');
  const [status, setStatus] = useState('active');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (company) {
      setTradeName(company.trade_name || '');
      setLegalName(company.legal_name || '');
      setCnpj(company.cnpj || '');
      setCode(company.code || '');
      setCompanyType(company.company_type || '');
      setStatus(company.status || 'active');
    }
  }, [company]);

  const handleSave = async () => {
    if (!company) return;
    
    if (!tradeName.trim()) {
      toast.error('Nome Fantasia é obrigatório');
      return;
    }

    if (!legalName.trim()) {
      toast.error('Razão Social é obrigatória');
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
        .update({
          trade_name: tradeName.trim(),
          legal_name: legalName.trim(),
          cnpj: cnpj.trim() || null,
          code: code.trim().toUpperCase(),
          company_type: companyType,
          status: status
        })
        .eq('id', company.id);

      if (error) throw error;

      toast.success('Empresa atualizada com sucesso!');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao atualizar empresa:', error);
      toast.error(error.message || 'Erro ao atualizar empresa');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Empresa</DialogTitle>
          <DialogDescription>
            Atualize as informações da empresa {company?.trade_name}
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
            <Label htmlFor="code">Código</Label>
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

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Ativo</SelectItem>
                <SelectItem value="inactive">Inativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

