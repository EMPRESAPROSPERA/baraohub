import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Building, CreditCard, Plus, Trash2, User, UserPlus, X } from 'lucide-react';
import { cn } from "@/core/ui/utils";
import { type PartnerClient, type PartnerClientPartner, useCreatePartnerClient, useCreatePartnerClientPartner } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartnerClients';
import { validateCNPJ, validateCPF, validateEmail } from '../../utils/validationUtils';
import { MaskedInput } from "@/core/ui/library/masked-input";
import { CEPInput } from "@/core/ui/library/cep-input";
import { DatePicker } from "@/core/ui/library/date-picker";
import { dateToString, formatDateDisplay, parseDate, removeFormatting, stringToDate } from "../../utils/formatUtils";
import { toast } from 'sonner';

interface CreatePartnerClientModalProps {
  onClientCreated?: (client: PartnerClient) => void;
}

export const CreatePartnerClientModal: React.FC<CreatePartnerClientModalProps> = ({ onClientCreated }) => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'type' | 'form'>('type');
  const [clientType, setClientType] = useState<'pessoa_fisica' | 'pessoa_juridica'>('pessoa_fisica');
  
  const [formData, setFormData] = useState<Partial<PartnerClient>>({
    client_type: 'pessoa_fisica',
    status: 'lead',
    nome: '',
  });

  const [tags, setTags] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState('');

  const [partners, setPartners] = useState<Omit<PartnerClientPartner, 'id' | 'client_id' | 'created_at' | 'updated_at'>[]>([]);

  const createClientMutation = useCreatePartnerClient();
  const createPartnerMutation = useCreatePartnerClientPartner();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('Form submitted with data:', formData);
    
    // Validações básicas
    const name = clientType === 'pessoa_fisica' ? formData.nome : formData.razao_social;
    if (!name?.trim()) {
      toast.error('Nome/Razão Social é obrigatório');
      return;
    }

    // Validação de email se preenchido
    if (formData.email && !validateEmail(formData.email)) {
      toast.error('E-mail inválido');
      return;
    }
    
    // Validações de documentos
    if (clientType === 'pessoa_fisica' && formData.cpf) {
      const cleanCPF = removeFormatting(formData.cpf);
      if (!validateCPF(cleanCPF)) {
        toast.error('CPF inválido');
        return;
      }
    }
    
    if (clientType === 'pessoa_juridica' && formData.cnpj) {
      const cleanCNPJ = removeFormatting(formData.cnpj);
      if (!validateCNPJ(cleanCNPJ)) {
        toast.error('CNPJ inválido');
        return;
      }
    }

    try {
      // Preparar dados limpos (sem formatação)
      const cleanData = {
        ...formData,
        cpf: formData.cpf ? removeFormatting(formData.cpf) : undefined,
        cnpj: formData.cnpj ? removeFormatting(formData.cnpj) : undefined,
        telefone_fixo: formData.telefone_fixo ? removeFormatting(formData.telefone_fixo) : undefined,
        telefone_celular: formData.telefone_celular ? removeFormatting(formData.telefone_celular) : undefined,
        cep: formData.cep ? removeFormatting(formData.cep) : undefined,
        tags: tags.length > 0 ? tags : undefined,
      };

      const clientData: Omit<PartnerClient, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
        ...cleanData,
        nome: clientType === 'pessoa_fisica' ? formData.nome || '' : formData.razao_social || '',
        client_type: clientType,
        status: formData.status || 'lead',
      };

      const newClient = await createClientMutation.mutateAsync(clientData);
      
      // Criar sócios se for pessoa jurídica
      if (clientType === 'pessoa_juridica' && partners.length > 0) {
        for (const partner of partners) {
          await createPartnerMutation.mutateAsync({
            ...partner,
            client_id: newClient.id,
          });
        }
      }

      onClientCreated?.(newClient as PartnerClient);
      handleClose();
      toast.success('Cliente criado com sucesso!');
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
      toast.error('Erro ao criar cliente. Tente novamente.');
    }
  };

  const handleClose = () => {
    setOpen(false);
    setStep('type');
    setFormData({
      client_type: 'pessoa_fisica',
      status: 'lead',
      nome: '',
    });
    setPartners([]);
    setTags([]);
    setCurrentTag('');
  };

  const addPartner = () => {
    setPartners([...partners, {
      nome: '',
      cpf: '',
    }]);
  };

  const removePartner = (index: number) => {
    setPartners(partners.filter((_, i) => i !== index));
  };

  const updatePartner = (index: number, field: string, value: unknown) => {
    const updatedPartners = [...partners];
    updatedPartners[index] = { ...updatedPartners[index], [field]: value };
    setPartners(updatedPartners);
  };

  const handleAddressFound = (address: unknown) => {
    setFormData({
      ...formData,
      endereco: address.logradouro,
      bairro: address.bairro,
      cidade: address.localidade,
    });
  };

  const addTag = () => {
    if (currentTag.trim() && !tags.includes(currentTag.trim())) {
      setTags([...tags, currentTag.trim()]);
      setCurrentTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  const renderPersonForm = () => (
    <Tabs defaultValue="personal" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="personal" className="flex items-center gap-2">
          <User className="h-4 w-4" />
          Dados Pessoais
        </TabsTrigger>
        <TabsTrigger value="address" className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          Endereço
        </TabsTrigger>
        <TabsTrigger value="banking" className="flex items-center gap-2">
          <CreditCard className="h-4 w-4" />
          Dados Bancários
        </TabsTrigger>
      </TabsList>
      
      <TabsContent value="personal" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome *</Label>
            <Input
              id="nome"
              value={formData.nome || ''}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              placeholder="Nome completo"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cpf">CPF</Label>
            <MaskedInput
              mask="cpf"
              value={formData.cpf || ''}
              onChange={(value) => setFormData({ ...formData, cpf: value })}
              placeholder="000.000.000-00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rg">RG</Label>
            <MaskedInput
              mask="rg"
              value={formData.rg || ''}
              onChange={(value) => setFormData({ ...formData, rg: value })}
              placeholder="00.000.000-0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="data_emissao_rg">Data Emissão RG</Label>
            <MaskedInput
              mask="date"
              value={formData.data_emissao_rg || ''}
              onChange={(value) => setFormData({ ...formData, data_emissao_rg: value })}
              placeholder="dd/mm/aaaa"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="data_nascimento">Data de Nascimento</Label>
            <MaskedInput
              mask="date"
              value={formData.data_nascimento || ''}
              onChange={(value) => setFormData({ ...formData, data_nascimento: value })}
              placeholder="dd/mm/aaaa"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="local_nascimento">Local de Nascimento</Label>
            <Input
              id="local_nascimento"
              value={formData.local_nascimento || ''}
              onChange={(e) => setFormData({ ...formData, local_nascimento: e.target.value })}
              placeholder="Cidade/Estado"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nacionalidade">Nacionalidade</Label>
            <Input
              id="nacionalidade"
              value={formData.nacionalidade || ''}
              onChange={(e) => setFormData({ ...formData, nacionalidade: e.target.value })}
              placeholder="Brasileira"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nome_mae">Nome da Mãe</Label>
            <Input
              id="nome_mae"
              value={formData.nome_mae || ''}
              onChange={(e) => setFormData({ ...formData, nome_mae: e.target.value })}
              placeholder="Nome completo da mãe"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profissao">Profissão</Label>
            <Input
              id="profissao"
              value={formData.profissao || ''}
              onChange={(e) => setFormData({ ...formData, profissao: e.target.value })}
              placeholder="Profissão"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="renda_mensal">Renda Mensal</Label>
            <Input
              id="renda_mensal"
              type="number"
              value={formData.renda_mensal || ''}
              onChange={(e) => setFormData({ ...formData, renda_mensal: parseFloat(e.target.value) || 0 })}
              placeholder="0,00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="estado_civil">Estado Civil</Label>
            <Select value={formData.estado_civil || ''} onValueChange={(value) => setFormData({ ...formData, estado_civil: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar estado civil" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="solteiro">Solteiro(a)</SelectItem>
                <SelectItem value="casado">Casado(a)</SelectItem>
                <SelectItem value="divorciado">Divorciado(a)</SelectItem>
                <SelectItem value="viuvo">Viúvo(a)</SelectItem>
                <SelectItem value="uniao_estavel">União Estável</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="nome_conjuge">Nome do Cônjuge</Label>
            <Input
              id="nome_conjuge"
              value={formData.nome_conjuge || ''}
              onChange={(e) => setFormData({ ...formData, nome_conjuge: e.target.value })}
              placeholder="Nome do cônjuge"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cpf_conjuge">CPF do Cônjuge</Label>
            <MaskedInput
              mask="cpf"
              value={formData.cpf_conjuge || ''}
              onChange={(value) => setFormData({ ...formData, cpf_conjuge: value })}
              placeholder="000.000.000-00"
            />
          </div>
        </div>
      </TabsContent>
      
      <TabsContent value="address" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="cep">CEP</Label>
            <CEPInput
              value={formData.cep || ''}
              onChange={(value) => setFormData({ ...formData, cep: value })}
              onAddressFound={handleAddressFound}
              placeholder="00000-000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endereco">Endereço</Label>
            <Input
              id="endereco"
              value={formData.endereco || ''}
              onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
              placeholder="Endereço completo"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bairro">Bairro</Label>
            <Input
              id="bairro"
              value={formData.bairro || ''}
              onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
              placeholder="Bairro"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cidade">Cidade</Label>
            <Input
              id="cidade"
              value={formData.cidade || ''}
              onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
              placeholder="Cidade"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_fixo">Telefone Fixo</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_fixo || ''}
              onChange={(value) => setFormData({ ...formData, telefone_fixo: value })}
              placeholder="(11) 0000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_celular">Celular</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_celular || ''}
              onChange={(value) => setFormData({ ...formData, telefone_celular: value })}
              placeholder="(11) 00000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={formData.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@exemplo.com"
            />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="banking" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="banco">Banco</Label>
            <Input
              id="banco"
              value={formData.banco || ''}
              onChange={(e) => setFormData({ ...formData, banco: e.target.value })}
              placeholder="Nome do banco"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="agencia">Agência</Label>
            <Input
              id="agencia"
              value={formData.agencia || ''}
              onChange={(e) => setFormData({ ...formData, agencia: e.target.value })}
              placeholder="Agência"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="conta">Conta</Label>
            <Input
              id="conta"
              value={formData.conta || ''}
              onChange={(e) => setFormData({ ...formData, conta: e.target.value })}
              placeholder="Conta"
            />
          </div>

          {/* Sistema de Tags */}
          <div className="col-span-full space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="tags"
                value={currentTag}
                onChange={(e) => setCurrentTag(e.target.value)}
                onKeyPress={handleTagKeyPress}
                placeholder="Digite uma tag e pressione Enter"
              />
              <Button type="button" onClick={addTag} variant="outline">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map((tag, index) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                  {tag}
                  <X 
                    className="h-3 w-3 cursor-pointer" 
                    onClick={() => removeTag(tag)}
                  />
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );

  const renderCompanyForm = () => (
    <Tabs defaultValue="company" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="company" className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          Empresa
        </TabsTrigger>
        <TabsTrigger value="address" className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          Endereço
        </TabsTrigger>
        <TabsTrigger value="banking" className="flex items-center gap-2">
          <CreditCard className="h-4 w-4" />
          Bancários
        </TabsTrigger>
        <TabsTrigger value="partners" className="flex items-center gap-2">
          <User className="h-4 w-4" />
          Sócios
        </TabsTrigger>
      </TabsList>

      <TabsContent value="company" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="razao_social">Razão Social *</Label>
            <Input
              id="razao_social"
              value={formData.razao_social || ''}
              onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })}
              placeholder="Razão Social"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cnpj">CNPJ</Label>
            <MaskedInput
              mask="cnpj"
              value={formData.cnpj || ''}
              onChange={(value) => setFormData({ ...formData, cnpj: value })}
              placeholder="00.000.000/0000-00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="inscricao_estadual">Inscrição Estadual</Label>
            <Input
              id="inscricao_estadual"
              value={formData.inscricao_estadual || ''}
              onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })}
              placeholder="Inscrição Estadual"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="data_constituicao">Data de Constituição</Label>
            <MaskedInput
              mask="date"
              value={formData.data_constituicao || ''}
              onChange={(value) => setFormData({ ...formData, data_constituicao: value })}
              placeholder="dd/mm/aaaa"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={formData.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@exemplo.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_comercial">Telefone Comercial</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_comercial || ''}
              onChange={(value) => setFormData({ ...formData, telefone_comercial: value })}
              placeholder="(11) 0000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_celular">Celular</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_celular || ''}
              onChange={(value) => setFormData({ ...formData, telefone_celular: value })}
              placeholder="(11) 00000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ramo_atividade">Ramo de Atividade</Label>
            <Input
              id="ramo_atividade"
              value={formData.ramo_atividade || ''}
              onChange={(e) => setFormData({ ...formData, ramo_atividade: e.target.value })}
              placeholder="Ramo de Atividade"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="receita_mensal">Receita Mensal</Label>
            <Input
              id="receita_mensal"
              type="number"
              value={formData.receita_mensal || ''}
              onChange={(e) => setFormData({ ...formData, receita_mensal: parseFloat(e.target.value) || 0 })}
              placeholder="0,00"
            />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="address" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="cep">CEP</Label>
            <CEPInput
              value={formData.cep || ''}
              onChange={(value) => setFormData({ ...formData, cep: value })}
              onAddressFound={handleAddressFound}
              placeholder="00000-000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endereco">Endereço</Label>
            <Input
              id="endereco"
              value={formData.endereco || ''}
              onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
              placeholder="Endereço completo"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="numero">Número</Label>
            <Input
              id="numero"
              value={formData.numero || ''}
              onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
              placeholder="Número"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="complemento">Complemento</Label>
            <Input
              id="complemento"
              value={formData.complemento || ''}
              onChange={(e) => setFormData({ ...formData, complemento: e.target.value })}
              placeholder="Complemento"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bairro">Bairro</Label>
            <Input
              id="bairro"
              value={formData.bairro || ''}
              onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
              placeholder="Bairro"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cidade">Cidade</Label>
            <Input
              id="cidade"
              value={formData.cidade || ''}
              onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
              placeholder="Cidade"
            />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="banking" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="banco">Banco</Label>
            <Input
              id="banco"
              value={formData.banco || ''}
              onChange={(e) => setFormData({ ...formData, banco: e.target.value })}
              placeholder="Nome do banco"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="agencia">Agência</Label>
            <Input
              id="agencia"
              value={formData.agencia || ''}
              onChange={(e) => setFormData({ ...formData, agencia: e.target.value })}
              placeholder="Agência"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="conta">Conta</Label>
            <Input
              id="conta"
              value={formData.conta || ''}
              onChange={(e) => setFormData({ ...formData, conta: e.target.value })}
              placeholder="Conta"
            />
          </div>

          {/* Sistema de Tags */}
          <div className="col-span-full space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="tags"
                value={currentTag}
                onChange={(e) => setCurrentTag(e.target.value)}
                onKeyPress={handleTagKeyPress}
                placeholder="Digite uma tag e pressione Enter"
              />
              <Button type="button" onClick={addTag} variant="outline">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map((tag, index) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                  {tag}
                  <X 
                    className="h-3 w-3 cursor-pointer" 
                    onClick={() => removeTag(tag)}
                  />
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="partners" className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Sócios</h3>
          <Button type="button" variant="outline" onClick={addPartner}>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Sócio
          </Button>
        </div>

        {partners.map((partner, index) => (
          <div key={index} className="border rounded-md p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-md font-semibold">Sócio {index + 1}</h4>
              <Button type="button" variant="destructive" size="sm" onClick={() => removePartner(index)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            {renderPartnerForm(index)}
          </div>
        ))}

        {partners.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Nenhum sócio adicionado. Clique em "Adicionar Sócio" para começar.
          </div>
        )}
      </TabsContent>
    </Tabs>
  );

  const renderPartnerForm = (index: number) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor={`partner-nome-${index}`}>Nome *</Label>
        <Input
          id={`partner-nome-${index}`}
          value={partners[index]?.nome || ''}
          onChange={(e) => updatePartner(index, 'nome', e.target.value)}
          placeholder="Nome completo do sócio"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`partner-cpf-${index}`}>CPF</Label>
        <MaskedInput
          mask="cpf"
          value={partners[index]?.cpf || ''}
          onChange={(value) => updatePartner(index, 'cpf', value)}
          placeholder="000.000.000-00"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`partner-email-${index}`}>E-mail</Label>
        <Input
          id={`partner-email-${index}`}
          type="email"
          value={partners[index]?.email || ''}
          onChange={(e) => updatePartner(index, 'email', e.target.value)}
          placeholder="email@exemplo.com"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`partner-telefone-${index}`}>Telefone</Label>
        <MaskedInput
          mask="phone"
          value={partners[index]?.telefone_celular || ''}
          onChange={(value) => updatePartner(index, 'telefone_celular', value)}
          placeholder="(11) 00000-0000"
        />
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="w-4 h-4 mr-2" />
          Novo Cliente
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === 'type' ? 'Tipo de Cliente' : `Cadastrar ${clientType === 'pessoa_fisica' ? 'Pessoa Física' : 'Pessoa Jurídica'}`}
          </DialogTitle>
        </DialogHeader>

        {step === 'type' ? (
          <div className="grid grid-cols-2 gap-4 py-6">
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => {
                setClientType('pessoa_fisica');
                setFormData({ ...formData, client_type: 'pessoa_fisica' });
                setStep('form');
              }}
            >
              <User className="h-8 w-8" />
              Pessoa Física
            </Button>
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => {
                setClientType('pessoa_juridica');
                setFormData({ ...formData, client_type: 'pessoa_juridica' });
                setStep('form');
              }}
            >
              <Building className="h-8 w-8" />
              Pessoa Jurídica
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {clientType === 'pessoa_fisica' ? renderPersonForm() : renderCompanyForm()}
            
            <div className="flex justify-between pt-6">
              <Button type="button" variant="outline" onClick={() => setStep('type')}>
                Voltar
              </Button>
              <Button type="submit" disabled={createClientMutation.isPending}>
                {createClientMutation.isPending ? 'Criando...' : 'Criar Cliente'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};