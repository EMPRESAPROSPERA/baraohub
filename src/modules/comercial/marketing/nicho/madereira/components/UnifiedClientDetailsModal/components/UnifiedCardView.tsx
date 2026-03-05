import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { 
  Briefcase, 
  Building2, 
  Calendar, 
  Clock,
  CreditCard,
  DollarSign,
  Edit3,
  FileText,
  Home,
  Mail,
  MapPin,
  Phone,
  Target,
  User,
  Users
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency, formatDateTime } from '@/modules/comercial/marketing/nicho/madereira/utils/formatters';
import { formatDateDisplay } from '@/core/utils/formatUtils';
import { DealActionsPanel } from '@/modules/comercial/crm/nicho/madereira/components/deal/DealActionsPanel';
import type { UnifiedClientData } from '../utils/dataUnifier';
import { useFunnelStages } from '@/modules/comercial/crm/nicho/madereira/hooks/useFunnelStages';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface UnifiedCardViewProps {
  clientData: UnifiedClientData;
  isEditMode: boolean;
  onFieldChange?: (field: string, value: unknown) => void;
}

// Componente de campo editável inline com salvamento automático
interface EditableFieldProps {
  value: string | number | null;
  onSave: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'tel' | 'number';
  className?: string;
  children?: React.ReactNode;
  isEditMode?: boolean;
}

const EditableField: React.FC<EditableFieldProps> = ({ 
  value, 
  onSave, 
  placeholder, 
  type = 'text',
  className = '',
  children,
  isEditMode = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(value || ''));

  const handleSave = () => {
    if (editValue !== String(value || '')) {
      onSave(editValue);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(String(value || ''));
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  // Se estiver em modo de edição, mostrar input com borda destacada
  if (isEditMode) {
    return (
      <Input
        type={type}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleSave}
        placeholder={placeholder}
        className={`text-sm border-2 border-pink-300 focus:border-pink-500 focus:ring-pink-200 ${className}`}
        autoFocus
      />
    );
  }

  // Se não estiver em modo de edição, apenas mostrar o valor (sem edição inline)
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {children || (
        <span className="text-sm font-medium text-foreground dark:text-foreground">
          {value || '-'}
        </span>
      )}
    </div>
  );
};

export const UnifiedCardView: React.FC<UnifiedCardViewProps> = ({ 
  clientData, 
  isEditMode,
  onFieldChange
}) => {
  const isPF = clientData.tipo_pessoa === 'fisica' || clientData.tipo_pessoa === 'PF';
  const isPJ = clientData.tipo_pessoa === 'juridica' || clientData.tipo_pessoa === 'PJ';
  const isFromProposta = clientData._originalType === 'proposta';
  const isFromNegocio = clientData._originalType === 'negocio';

  // Dados do negócio original para funcionalidades específicas
  const originalNegocio: import('@/types').Negocio | null = isFromNegocio ? (clientData._originalData as import('@/types').Negocio) : null;

  // Buscar stages do funil (apenas para negócios)
  const { data: stages } = useFunnelStages(originalNegocio?.funnel_id);

  // Buscar usuários disponíveis
  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, email')
        .order('first_name');

      if (error) throw error;
      return data;
    },
    enabled: isEditMode && isFromNegocio
  });

  return (
    <div className="space-y-6">
      {/* Card único com Todas as Informações */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <CardTitle className="text-2xl flex items-center gap-3">
                <Building2 className="h-6 w-6" />
                {isEditMode ? (
                  <Input
                    value={clientData.title}
                    onChange={(e) => onFieldChange?.('title', e.target.value)}
                    className="text-2xl font-bold border-0 p-0 h-auto bg-transparent focus-visible:ring-0"
                    placeholder="Nome/Título"
                  />
                ) : (
                  clientData.title
                )}
              </CardTitle>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {/* Badges */}
                <div className="flex gap-2">
                  {isFromProposta && (
                    <Badge variant={isPF ? "secondary" : "default"}>
                      {isPF ? "Pessoa Física" : "Pessoa Jurídica"}
                    </Badge>
                  )}
                  
                  {originalNegocio?.companies && (
                    <span className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      {originalNegocio.companies.name}
                    </span>
                  )}
                </div>
                
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Criado em {format(new Date(clientData.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                </span>
              </div>
            </div>

            <div className="text-right space-y-2">
              {/* Stage/Status */}
              <div className="space-y-2">
                {isEditMode && isFromNegocio ? (
                  <div className="space-y-2">
                    {/* Select de Stage/Status */}
                    <Select
                      value={clientData.stage || ''}
                      onValueChange={(value) => onFieldChange?.('stage', value)}
                    >
                      <SelectTrigger className="w-40 z-50">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent className="z-[60]">
                        {stages?.map((stage) => (
                          <SelectItem key={stage.id} value={stage.name}>
                            {stage.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* Select de Prioridade */}
                    <Select
                      value={clientData.priority || 'medium'}
                      onValueChange={(value) => onFieldChange?.('priority', value)}
                    >
                      <SelectTrigger className="w-32 z-50">
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent className="z-[60]">
                        <SelectItem value="low">Baixa</SelectItem>
                        <SelectItem value="medium">Média</SelectItem>
                        <SelectItem value="high">Alta</SelectItem>
                        <SelectItem value="urgent">Urgente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Badge variant="secondary" className="text-sm px-3 py-1">
                      {clientData.stage || 'Lead'}
                    </Badge>
                    <Badge variant="outline" className="text-xs px-2 py-1">
                      {clientData.priority === 'low' ? 'Baixa' :
                       clientData.priority === 'medium' ? 'Média' :
                       clientData.priority === 'high' ? 'Alta' :
                       clientData.priority === 'urgent' ? 'Urgente' : 'Média'}
                    </Badge>
                  </div>
                )}
              </div>
              
              {/* Valor */}
              {(clientData.value || isEditMode) && (
                <div className="flex items-center gap-1 text-lg font-bold">
                  {isEditMode ? (
                    <Input
                      type="number"
                      value={clientData.value || ''}
                      onChange={(e) => onFieldChange?.('value', parseFloat(e.target.value) || null)}
                      className="text-lg font-bold border-0 p-0 h-auto bg-transparent focus-visible:ring-0 w-32"
                      placeholder="0,00"
                    />
                  ) : (
                    formatCurrency(Number(clientData.value))
                  )}
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* SEÇÃO 1: INFORMAÇÕES PRINCIPAIS - Grid Responsivo */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-foreground dark:text-foreground mb-6 flex items-center gap-3">
              <User className="h-6 w-6 text-blue-600" />
              Informações Principais
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {/* Card: Dados Pessoais/Empresariais */}
              <Card className="border-l-4 border-l-blue-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-blue-700">
                    {isPF ? <User className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                    Dados {isPF ? 'Pessoais' : isPJ ? 'Empresariais' : 'Principais'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Nome - Sempre disponível */}
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Nome/Título</span>
                    {isEditMode ? (
                      <Input
                        value={clientData.nome || clientData.razao_social || clientData.title || ''}
                        onChange={(e) => {
                          if (isPF) onFieldChange?.('nome', e.target.value);
                          else if (isPJ) onFieldChange?.('razao_social', e.target.value);
                          else onFieldChange?.('title', e.target.value);
                        }}
                        placeholder="Nome completo / Razão social / Título"
                        className="text-sm font-medium"
                      />
                    ) : (
                      <EditableField
                        value={clientData.nome || clientData.razao_social || clientData.title}
                        onSave={(value) => {
                          if (isPF) onFieldChange?.('nome', value);
                          else if (isPJ) onFieldChange?.('razao_social', value);
                          else onFieldChange?.('title', value);
                        }}
                        placeholder="Nome completo / Razão social / Título"
                        isEditMode={isEditMode}
                      >
                        <span className="font-semibold text-lg text-foreground dark:text-foreground">
                          {clientData.nome || clientData.razao_social || clientData.title || '-'}
                        </span>
                      </EditableField>
                    )}
                  </div>

                  {/* Documento - CPF/CNPJ */}
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Documento</span>
                    {isEditMode ? (
                      <Input
                        value={clientData.cpf || clientData.cnpj || ''}
                        onChange={(e) => {
                          if (isPF || !clientData.cnpj) onFieldChange?.('cpf', e.target.value);
                          else onFieldChange?.('cnpj', e.target.value);
                        }}
                        placeholder="000.000.000-00 / 00.000.000/0000-00"
                        className="text-sm font-mono"
                      />
                    ) : (
                      <EditableField
                        value={clientData.cpf || clientData.cnpj}
                        onSave={(value) => {
                          if (isPF || !clientData.cnpj) onFieldChange?.('cpf', value);
                          else onFieldChange?.('cnpj', value);
                        }}
                        placeholder="000.000.000-00 / 00.000.000/0000-00"
                        isEditMode={isEditMode}
                      >
                        <span className="font-mono text-sm font-medium text-foreground dark:text-foreground bg-muted/30 dark:bg-muted/20 px-2 py-1 rounded">
                          {clientData.cpf || clientData.cnpj || '-'}
                        </span>
                      </EditableField>
                    )}
                  </div>

                  {/* RG/Inscrição Estadual */}
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">RG/Insc. Estadual</span>
                    <EditableField
                      value={clientData.rg || clientData.inscricao_estadual || (clientData._originalData as unknown)?.rg}
                      onSave={(value) => {
                        if (isPF) onFieldChange?.('rg', value);
                        else onFieldChange?.('inscricao_estadual', value);
                      }}
                      placeholder="RG ou Inscrição Estadual"
                      isEditMode={isEditMode}
                    >
                      <span className="text-sm font-medium text-foreground dark:text-foreground">
                        {clientData.rg || clientData.inscricao_estadual || 
                         (clientData._originalData as unknown)?.rg || '-'}
                      </span>
                    </EditableField>
                  </div>

                  {/* Dados adicionais específicos */}
                  {isFromProposta && (
                    <>
                      {(clientData._originalData as unknown)?.data_nascimento && (
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Data Nascimento</span>
                          <span className="text-sm font-medium text-foreground dark:text-foreground">
                            {formatDateDisplay((clientData._originalData as unknown).data_nascimento)}
                          </span>
                        </div>
                      )}
                      
                      {(clientData._originalData as unknown)?.profissao && (
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Profissão</span>
                          <EditableField
                            value={(clientData._originalData as unknown)?.profissao}
                            onSave={(value) => onFieldChange?.('profissao', value)}
                            placeholder="Profissão"
                            isEditMode={isEditMode}
                          >
                            <span className="text-sm font-medium text-foreground dark:text-foreground">
                              {(clientData._originalData as unknown).profissao}
                            </span>
                          </EditableField>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Card: Contato */}
              <Card className="border-l-4 border-l-green-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-green-700">
                    <Phone className="h-5 w-5" />
                    Contato
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-green-600 uppercase tracking-wide">Email Principal</span>
                    {isEditMode ? (
                      <Input
                        type="email"
                        value={clientData.email || ''}
                        onChange={(e) => onFieldChange?.('email', e.target.value)}
                        placeholder="email@exemplo.com"
                        className="text-sm"
                      />
                    ) : (
                      <EditableField
                        value={clientData.email}
                        onSave={(value) => onFieldChange?.('email', value)}
                        placeholder="email@exemplo.com"
                        type="email"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-foreground dark:text-foreground">
                          {clientData.email || '-'}
                        </span>
                      </EditableField>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-green-600 uppercase tracking-wide">Celular</span>
                    {isEditMode ? (
                      <Input
                        value={clientData.cel || ''}
                        onChange={(e) => onFieldChange?.('cel', e.target.value)}
                        placeholder="(00) 00000-0000"
                        className="text-sm"
                      />
                    ) : (
                      <EditableField
                        value={clientData.cel}
                        onSave={(value) => onFieldChange?.('cel', value)}
                        placeholder="(00) 00000-0000"
                        type="tel"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-foreground dark:text-foreground">
                          {clientData.cel || '-'}
                        </span>
                      </EditableField>
                    )}
                  </div>

                  {clientData.email_empresa && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-green-600 uppercase tracking-wide">Email Empresa</span>
                      <EditableField
                        value={clientData.email_empresa}
                        onSave={(value) => onFieldChange?.('email_empresa', value)}
                        placeholder="email@empresa.com"
                        type="email"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">{clientData.email_empresa}</span>
                      </EditableField>
                    </div>
                  )}

                  {clientData.tel_fixo && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-green-600 uppercase tracking-wide">Tel. Fixo</span>
                      <EditableField
                        value={clientData.tel_fixo}
                        onSave={(value) => onFieldChange?.('tel_fixo', value)}
                        placeholder="(00) 0000-0000"
                        type="tel"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">{clientData.tel_fixo}</span>
                      </EditableField>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Card: Localização */}
              <Card className="border-l-4 border-l-orange-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-orange-700">
                    <MapPin className="h-5 w-5" />
                    Localização
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(clientData.cep || clientData.cidade) ? (
                    <>
                      {clientData.cep && (
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-orange-600 uppercase tracking-wide">CEP</span>
                          <EditableField
                            value={clientData.cep}
                            onSave={(value) => onFieldChange?.('cep', value)}
                            placeholder="00000-000"
                            type="text"
                            isEditMode={isEditMode}
                          >
                            <span className="text-sm font-medium text-foreground dark:text-foreground">{clientData.cep}</span>
                          </EditableField>
                        </div>
                      )}
                      
                      {clientData.endereco && (
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-orange-600 uppercase tracking-wide">Endereço</span>
                          <EditableField
                            value={clientData.endereco}
                            onSave={(value) => onFieldChange?.('endereco', value)}
                            placeholder="Endereço completo"
                            isEditMode={isEditMode}
                          >
                            <span className="text-sm font-medium text-foreground dark:text-foreground">{clientData.endereco}</span>
                          </EditableField>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-2 gap-3">
                        {clientData.bairro && (
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-orange-600 uppercase tracking-wide">Bairro</span>
                            <EditableField
                              value={clientData.bairro}
                              onSave={(value) => onFieldChange?.('bairro', value)}
                              placeholder="Bairro"
                              isEditMode={isEditMode}
                            >
                              <span className="text-sm font-medium text-foreground dark:text-foreground">{clientData.bairro}</span>
                            </EditableField>
                          </div>
                        )}
                        
                        {clientData.cidade && (
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-orange-600 uppercase tracking-wide">Cidade</span>
                            <EditableField
                              value={clientData.cidade}
                              onSave={(value) => onFieldChange?.('cidade', value)}
                              placeholder="Cidade"
                              isEditMode={isEditMode}
                            >
                              <span className="text-sm font-medium text-foreground dark:text-foreground">{clientData.cidade}</span>
                            </EditableField>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-4 text-gray-400">
                      <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Endereço não informado</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* SEÇÃO 2: INFORMAÇÕES FINANCEIRAS E NEGÓCIO */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-foreground dark:text-foreground mb-6 flex items-center gap-3">
              <DollarSign className="h-6 w-6 text-green-600" />
              Informações Financeiras e Negócio
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card: Dados Financeiros */}
              <Card className="border-l-4 border-l-purple-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-purple-700">
                    <CreditCard className="h-5 w-5" />
                    Dados Financeiros
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Valor Principal */}
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
                    <span className="text-xs font-medium text-green-700 uppercase tracking-wide block mb-1">Valor Principal</span>
                    {isEditMode ? (
                      <Input
                        type="number"
                        value={clientData.renda_mensal || clientData.receita_mensal || clientData.value || ''}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value) || null;
                          if (clientData.renda_mensal !== undefined) onFieldChange?.('renda_mensal', value);
                          else if (clientData.receita_mensal !== undefined) onFieldChange?.('receita_mensal', value);
                          else onFieldChange?.('value', value);
                        }}
                        placeholder="0,00"
                        className="text-2xl font-bold text-green-800 border-2 border-green-300 focus:border-green-500 focus:ring-green-200 bg-background dark:bg-background"
                      />
                    ) : (
                      <span className="text-2xl font-bold text-green-800">
                        {clientData.renda_mensal ? formatCurrency(clientData.renda_mensal) :
                         clientData.receita_mensal ? formatCurrency(clientData.receita_mensal) :
                         clientData.value ? formatCurrency(clientData.value) : 'Não informado'}
                      </span>
                    )}
                    <span className="text-xs text-green-600 block">
                      {clientData.renda_mensal ? 'Renda Mensal' :
                       clientData.receita_mensal ? 'Receita Mensal' :
                       clientData.value ? 'Valor do Negócio' : ''}
                    </span>
                  </div>

                  {/* Dados Bancários */}
                  {(clientData.banco || clientData.agencia || clientData.conta) && (
                    <div className="space-y-2">
                      <span className="text-sm font-semibold text-purple-700 border-b border-purple-200 pb-1 block">Dados Bancários</span>
                      {clientData.banco && (
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">Banco:</span>
                          <EditableField
                            value={clientData.banco}
                            onSave={(value) => onFieldChange?.('banco', value)}
                            placeholder="Nome do banco"
                            isEditMode={isEditMode}
                          >
                            <span className="text-sm font-medium">{clientData.banco}</span>
                          </EditableField>
                        </div>
                      )}
                      {clientData.agencia && (
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">Agência:</span>
                          <EditableField
                            value={clientData.agencia}
                            onSave={(value) => onFieldChange?.('agencia', value)}
                            placeholder="Número da agência"
                            isEditMode={isEditMode}
                          >
                            <span className="text-sm font-medium">{clientData.agencia}</span>
                          </EditableField>
                        </div>
                      )}
                      {clientData.conta && (
                        <div className="flex justify-between">
                          <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">Conta:</span>
                          <EditableField
                            value={clientData.conta}
                            onSave={(value) => onFieldChange?.('conta', value)}
                            placeholder="Número da conta"
                            isEditMode={isEditMode}
                          >
                            <span className="text-sm font-medium bg-muted/50 dark:bg-muted/30 px-2 py-1 rounded">{clientData.conta}</span>
                          </EditableField>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Card: Dados do Negócio - QUADRADO AZUL */}
              <Card className="border-l-4 border-l-blue-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-blue-700">
                    <Briefcase className="h-5 w-5" />
                    Informações do Negócio
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Tipo de Produto */}
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Tipo de Produto</span>
                    <EditableField
                      value={(clientData._originalData as unknown)?.tipo_produto || ''}
                      onSave={(value) => onFieldChange?.('tipo_produto', value)}
                      placeholder="Tipo de produto"
                      isEditMode={isEditMode}
                    >
                      <span className="text-sm font-medium text-foreground dark:text-foreground">
                        {(clientData._originalData as unknown)?.tipo_produto || 'Não informado'}
                      </span>
                    </EditableField>
                  </div>

                  {/* Valor do Bem */}
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Valor do Bem</span>
                    <EditableField
                      value={(clientData._originalData as unknown)?.valor_bem || ''}
                      onSave={(value) => onFieldChange?.('valor_bem', value)}
                      placeholder="R$ 0,00"
                      isEditMode={isEditMode}
                    >
                      <span className="text-sm font-medium text-foreground dark:text-foreground">
                        {(clientData._originalData as unknown)?.valor_bem ? 
                         formatCurrency(Number((clientData._originalData as unknown).valor_bem)) : 
                         'Não informado'}
                      </span>
                    </EditableField>
                  </div>

                  {/* Responsável/Consultor */}
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <span className="text-xs font-medium text-blue-700 uppercase tracking-wide block mb-1">Responsável/Consultor</span>
                    {isEditMode && isFromNegocio ? (
                      <Select
                        value={originalNegocio?.assigned_to || 'none'}
                        onValueChange={(value) => onFieldChange?.('assigned_to', value === 'none' ? null : value)}
                      >
                        <SelectTrigger className="w-full bg-background dark:bg-background">
                          <SelectValue placeholder="Selecionar consultor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Nenhum responsável</SelectItem>
                          {users?.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.first_name} {user.last_name}
                              {user.email && <span className="text-xs text-muted-foreground dark:text-muted-foreground/70 block">{user.email}</span>}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : originalNegocio?.assigned_user ? (
                      <EditableField
                        value={`${originalNegocio.assigned_user.first_name} ${originalNegocio.assigned_user.last_name}`}
                        onSave={(value) => {
                          // Aqui você pode implementar a lógica para atualizar o responsável
                          // Por enquanto, apenas mostra o valor editado
                          console.log('Novo responsável:', value);
                        }}
                        placeholder="Nome do responsável"
                        isEditMode={isEditMode}
                      >
                        <>
                          <span className="font-semibold text-blue-900 block">
                            {originalNegocio.assigned_user.first_name} {originalNegocio.assigned_user.last_name}
                          </span>
                          {originalNegocio.assigned_user.email && (
                            <span className="text-xs text-blue-600">{originalNegocio.assigned_user.email}</span>
                          )}
                        </>
                      </EditableField>
                    ) : (
                      <EditableField
                        value=""
                        onSave={(value) => {
                          // Aqui você pode implementar a lógica para definir um responsável
                          console.log('Definir responsável:', value);
                        }}
                        placeholder="Definir responsável"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm text-muted-foreground dark:text-muted-foreground/70">Responsável não definido</span>
                      </EditableField>
                    )}
                  </div>

                  {/* Grupo, Situação e Número do Grupo */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Grupo */}
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Grupo</span>
                      {isEditMode ? (
                        <Input
                          value={(clientData as unknown).grupo || ''}
                          onChange={(e) => onFieldChange?.('grupo', e.target.value)}
                          placeholder="Grupo"
                          className="text-sm"
                        />
                      ) : (
                        <EditableField
                          value={(clientData as unknown).grupo || ''}
                          onSave={(value) => onFieldChange?.('grupo', value)}
                          placeholder="Grupo"
                          isEditMode={isEditMode}
                        >
                          <span className="text-sm font-medium text-foreground dark:text-foreground">{(clientData as unknown).grupo || 'Não informado'}</span>
                        </EditableField>
                      )}
                    </div>

                    {/* Situação do Grupo */}
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Situação do Grupo</span>
                      {isEditMode ? (
                        <Select
                          value={(clientData as unknown).situacao_grupo || ''}
                          onValueChange={(value) => onFieldChange?.('situacao_grupo', value)}
                        >
                          <SelectTrigger className="bg-background dark:bg-background">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="em_formacao">Em formação</SelectItem>
                            <SelectItem value="em_andamento">Em andamento</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <EditableField
                          value={(clientData as unknown).situacao_grupo || ''}
                          onSave={(value) => onFieldChange?.('situacao_grupo', value)}
                          placeholder="Situação do Grupo"
                          isEditMode={isEditMode}
                        >
                          <span className="text-sm font-medium text-foreground dark:text-foreground">
                            {((clientData as unknown).situacao_grupo === 'em_formacao') ? 'Em formação' :
                             ((clientData as unknown).situacao_grupo === 'em_andamento') ? 'Em andamento' : 'Não informado'}
                          </span>
                        </EditableField>
                      )}
                    </div>

                    {/* Número do Grupo */}
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Nº Grupo</span>
                      {isEditMode ? (
                        <Input
                          value={(clientData as unknown).numero_grupo || ''}
                          onChange={(e) => onFieldChange?.('numero_grupo', e.target.value)}
                          placeholder="0000"
                          className="text-sm"
                        />
                      ) : (
                        <EditableField
                          value={(clientData as unknown).numero_grupo || ''}
                          onSave={(value) => onFieldChange?.('numero_grupo', value)}
                          placeholder="Nº Grupo"
                          isEditMode={isEditMode}
                        >
                          <span className="text-sm font-medium text-foreground dark:text-foreground">{(clientData as unknown).numero_grupo || '-'}</span>
                        </EditableField>
                      )}
                    </div>
                  </div>

                  {/* Seguro: Sim/Não */}
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Seguro</span>
                    {isEditMode ? (
                      <Select
                        value={(clientData as unknown).seguro ?? ''}
                        onValueChange={(value) => onFieldChange?.('seguro', value)}
                      >
                        <SelectTrigger className="w-40 bg-background dark:bg-background">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="sim">Sim</SelectItem>
                          <SelectItem value="nao">Não</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <EditableField
                        value={(clientData as unknown).seguro || ''}
                        onSave={(value) => onFieldChange?.('seguro', value)}
                        placeholder="Seguro"
                        isEditMode={isEditMode}
                      >
                        <Badge variant="outline" className="w-fit">
                          {((clientData as unknown).seguro === 'sim') ? 'Sim' : ((clientData as unknown).seguro === 'nao') ? 'Não' : 'Não informado'}
                        </Badge>
                      </EditableField>
                    )}
                  </div>

                  {originalNegocio && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Empresa/Cliente</span>
                      <EditableField
                        value={originalNegocio?.companies?.name || clientData.nome || clientData.razao_social || 'Não informado'}
                        onSave={(value) => onFieldChange?.('companies.name', value)}
                        placeholder="Nome da empresa"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-foreground dark:text-foreground">
                          {originalNegocio?.companies?.name || clientData.nome || clientData.razao_social || 'Não informado'}
                        </span>
                      </EditableField>
                    </div>
                  )}

                  {originalNegocio?.estimated_close_date && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">Previsão de Fechamento</span>
                      <span className="text-sm font-medium text-foreground dark:text-foreground flex items-center gap-1">
                        <Target className="h-3 w-3 text-blue-500" />
                        {format(new Date(originalNegocio.estimated_close_date), 'dd/MM/yyyy', { locale: ptBR })}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* SEÇÃO 3: INFORMAÇÕES COMPLEMENTARES */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-foreground dark:text-foreground mb-6 flex items-center gap-3">
              <Users className="h-6 w-6 text-muted-foreground dark:text-muted-foreground/80" />
              Informações Complementares
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card: Relacionamentos */}
              <Card className="border-l-4 border-l-gray-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-foreground dark:text-foreground">
                    <Users className="h-5 w-5" />
                    Relacionamentos
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(clientData._originalData as unknown)?.nome_conjuge ? (
                    <div className="bg-muted/30 dark:bg-muted/20 p-3 rounded-lg">
                      <span className="text-xs font-medium text-foreground dark:text-foreground uppercase tracking-wide block mb-1">Cônjuge</span>
                      <EditableField
                        value={(clientData._originalData as unknown).nome_conjuge}
                        onSave={(value) => onFieldChange?.('nome_conjuge', value)}
                        placeholder="Nome do cônjuge"
                        isEditMode={isEditMode}
                      >
                        <span className="font-semibold text-foreground dark:text-foreground block">{(clientData._originalData as unknown).nome_conjuge}</span>
                      </EditableField>
                      {(clientData._originalData as unknown)?.cpf_conjuge && (
                        <EditableField
                          value={(clientData._originalData as unknown).cpf_conjuge}
                          onSave={(value) => onFieldChange?.('cpf_conjuge', value)}
                          placeholder="CPF do cônjuge"
                          isEditMode={isEditMode}
                        >
                          <span className="text-xs font-mono text-muted-foreground dark:text-muted-foreground/80">{(clientData._originalData as unknown).cpf_conjuge}</span>
                        </EditableField>
                      )}
                    </div>
                  ) : (
                    <div className="bg-muted/30 dark:bg-muted/20 p-3 rounded-lg text-center">
                      <span className="text-sm text-muted-foreground dark:text-muted-foreground/70">Dados do cônjuge não informados</span>
                    </div>
                  )}

                  {(clientData._originalData as unknown)?.estado_civil && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide">Estado Civil</span>
                      <EditableField
                        value={(clientData._originalData as unknown).estado_civil}
                        onSave={(value) => onFieldChange?.('estado_civil', value)}
                        placeholder="Estado civil"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-foreground dark:text-foreground">{(clientData._originalData as unknown).estado_civil}</span>
                      </EditableField>
                    </div>
                  )}

                  {(clientData._originalData as unknown)?.nome_mae && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide">Nome da Mãe</span>
                      <EditableField
                        value={(clientData._originalData as unknown).nome_mae}
                        onSave={(value) => onFieldChange?.('nome_mae', value)}
                        placeholder="Nome da mãe"
                        isEditMode={isEditMode}
                      >
                        <span className="text-sm font-medium text-foreground dark:text-foreground">{(clientData._originalData as unknown).nome_mae}</span>
                      </EditableField>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Card: Sistema */}
              <Card className="border-l-4 border-l-gray-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-foreground dark:text-foreground">
                    <Calendar className="h-5 w-5" />
                    Informações do Sistema
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="bg-muted/30 dark:bg-muted/20 p-3 rounded-lg">
                    <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide block mb-1">Cadastrado em (Geração da OS)</span>
                    <span className="font-semibold text-foreground dark:text-foreground block">
                      {clientData.created_at ? formatDateTime(clientData.created_at) : '-'}
                    </span>
                    <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                      às {new Date(clientData.created_at).toLocaleTimeString('pt-BR')}
                    </span>
                  </div>

                  {clientData.updated_at && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide">Ultima Atualização</span>
                      <span className="text-sm font-medium text-foreground dark:text-foreground">
                        {new Date(clientData.updated_at).toLocaleDateString('pt-BR')} às {new Date(clientData.updated_at).toLocaleTimeString('pt-BR')}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide">Tipo</span>
                    <Badge variant={isPF ? "secondary" : isPJ ? "default" : "outline"} className="w-fit">
                      {isPF ? 'Pessoa Física' : isPJ ? 'Pessoa Jurídica' : 'Negócio'}
                    </Badge>
                  </div>

                  {(clientData._originalData as unknown)?.ultima_saida_consultor && (
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide">Consultor</span>
                      <Badge variant="outline" className="w-fit">
                        {(clientData._originalData as unknown).ultima_saida_consultor}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* SEÇÃO 4: Sócios da Empresa (se aplicável) */}
          {isPJ && clientData._originalData && (clientData._originalData as unknown).socios && 
           Array.isArray((clientData._originalData as unknown).socios) && (clientData._originalData as unknown).socios.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-bold text-foreground dark:text-foreground mb-6 flex items-center gap-3">
                <Users className="h-6 w-6 text-cyan-600" />
                Sócios da Empresa
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {(clientData._originalData as unknown).socios.map((socio: unknown, index: number) => (
                  <Card key={index} className="border-l-4 border-l-cyan-500">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base text-cyan-700">
                        Sócio {index + 1}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="bg-cyan-50 p-3 rounded-lg">
                        <span className="text-xs font-medium text-cyan-700 uppercase tracking-wide block mb-1">Nome</span>
                        <span className="font-semibold text-cyan-900 block">{socio.nome || 'Não informado'}</span>
                      </div>
                      
                      {socio.cpf && (
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-cyan-600 uppercase tracking-wide">CPF</span>
                          <span className="font-mono text-sm font-medium text-foreground dark:text-foreground bg-muted/30 dark:bg-muted/20 px-2 py-1 rounded">{socio.cpf}</span>
                        </div>
                      )}
                      
                      {socio.participacao && (
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-cyan-600 uppercase tracking-wide">Participação</span>
                          <Badge variant="secondary" className="w-fit">
                            {socio.participacao}
                          </Badge>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* SEÇÃO 5: DESCRIÇÃO E OBSERVAÇÕES */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-foreground dark:text-foreground mb-6 flex items-center gap-3">
              <FileText className="h-6 w-6 text-purple-600" />
              Descrição e Observações
            </h2>
            
            <Card className="border-l-4 border-l-purple-500">
              <CardContent className="pt-6">
                {isEditMode ? (
                  <div className="space-y-3">
                    <span className="text-xs font-medium text-purple-600 uppercase tracking-wide block">Descrição do Cliente/Negócio</span>
                    <Textarea
                      value={clientData.description || ''}
                      onChange={(e) => onFieldChange?.('description', e.target.value)}
                      placeholder="Adicione observações, comentários ou informações importantes sobre este cliente/negócio..."
                      className="min-h-[120px] text-sm"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <span className="text-xs font-medium text-purple-600 uppercase tracking-wide block">Descrição do Cliente/Negócio</span>
                    {clientData.description ? (
                      <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <p className="text-sm leading-relaxed text-foreground dark:text-foreground">
                          {clientData.description}
                        </p>
                      </div>
                    ) : (
                      <div className="bg-muted/30 dark:bg-muted/20 p-6 rounded-lg text-center">
                        <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">Nenhuma descrição informada</p>
                        <p className="text-xs text-gray-400 mt-1">Clique em "Editar" para adicionar observações</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* SEÇÃO 6: AÇÕES E FERRAMENTAS DO NEGÓCIO */}
          <div className="mb-0">
            <h2 className="text-xl font-bold text-foreground dark:text-foreground mb-6 flex items-center gap-3">
              <Briefcase className="h-6 w-6 text-indigo-600" />
              Ações e Ferramentas do Negócio
            </h2>
            
            <Card className="border-l-4 border-l-indigo-500">
              <CardContent className="pt-6">
                {isFromNegocio && originalNegocio ? (
                  <DealActionsPanel
                    dealId={originalNegocio.id}
                    dealTitle={originalNegocio.title}
                    dealValue={originalNegocio.value}
                    companyName={originalNegocio.companies?.name}
                  />
                ) : (
                  <DealActionsPanel
                    dealId={clientData.id}
                    dealTitle={clientData.title}
                    dealValue={clientData.value}
                    companyName={clientData.nome || clientData.razao_social || 'Cliente'}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
