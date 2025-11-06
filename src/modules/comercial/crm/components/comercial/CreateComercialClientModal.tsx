import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Plus, Trash2, UserPlus, User, Building, CreditCard, X } from 'lucide-react';
import { cn } from "@/core/ui/utils";
import { validateCPF, validateCNPJ, validateEmail } from '../../utils/validationUtils';
import { MaskedInput } from "@/core/ui/library/masked-input";
import { CEPInput } from "@/core/ui/library/cep-input";
import { DatePicker } from "@/core/ui/library/date-picker";
import { removeFormatting, parseDate, formatDateDisplay, stringToDate, dateToString } from "../../utils/formatUtils";
import { toast } from 'sonner';
import { useCreatePropostaCliente } from '../../hooks/usePropostaCliente';
import { PropostaClienteData } from '../../types/PropostaClienteData';

interface CreateComercialClientModalProps {
  onClientCreated?: (client: any) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const CreateComercialClientModal: React.FC<CreateComercialClientModalProps> = ({ 
  onClientCreated,
  open = false,
  onOpenChange 
}) => {
  const [step, setStep] = useState<'type' | 'form'>('type');
  const [clientType, setClientType] = useState<'individual' | 'company'>('individual');
  
  const [formData, setFormData] = useState<Partial<PropostaClienteData>>({
    tipo_pessoa: 'fisica',
    nome: '',
  });

  const [tags, setTags] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState('');

  const [sócios, setSócios] = useState<any[]>([]);

  const createProposta = useCreatePropostaCliente();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('Form submitted with data:', formData);
    
    // Validações básicas
    const nome = formData.nome;
    const razaoSocial = formData.razao_social;
    
    if (clientType === 'individual' && !nome?.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }
    
    if (clientType === 'company' && !razaoSocial?.trim()) {
      toast.error('Razão Social é obrigatória');
      return;
    }

    // Validação de email se preenchido
    if (formData.email && !validateEmail(formData.email)) {
      toast.error('E-mail inválido');
      return;
    }
    
    // Validações de documentos
    if (clientType === 'individual' && formData.cpf) {
      const cleanCPF = removeFormatting(formData.cpf);
      if (!validateCPF(cleanCPF)) {
        toast.error('CPF inválido');
        return;
      }
    }
    
    if (clientType === 'company' && formData.cnpj) {
      const cleanCNPJ = removeFormatting(formData.cnpj);
      if (!validateCNPJ(cleanCNPJ)) {
        toast.error('CNPJ inválido');
        return;
      }
    }

    // Validação de sócios para PJ
    if (clientType === 'company' && sócios.length === 0) {
      toast.error('Pelo menos um sócio é obrigatório para Pessoa Jurídica');
      return;
    }

    try {
      // Preparar dados limpos
      const propostaData: Partial<PropostaClienteData> = {
        ...formData,
        tipo_pessoa: clientType === 'individual' ? 'fisica' : 'juridica',
        cpf: formData.cpf ? removeFormatting(formData.cpf) : undefined,
        cnpj: formData.cnpj ? removeFormatting(formData.cnpj) : undefined,
        cel: formData.cel ? removeFormatting(formData.cel) : undefined,
        tel_fixo: formData.tel_fixo ? removeFormatting(formData.tel_fixo) : undefined,
        cep: formData.cep ? removeFormatting(formData.cep) : undefined,
        socios: clientType === 'company' && sócios.length > 0 ? sócios : undefined,
      };

      const newProposta = await createProposta.mutateAsync(propostaData);
      
      onClientCreated?.(newProposta);
      handleClose();
      toast.success('Proposta criada com sucesso!');
    } catch (error) {
      console.error('Erro ao criar proposta:', error);
      toast.error('Erro ao criar proposta. Tente novamente.');
    }
  };

  const handleClose = () => {
    onOpenChange?.(false);
    setStep('type');
    setFormData({
      tipo_pessoa: 'fisica',
      nome: '',
    });
    setSócios([]);
    setTags([]);
    setCurrentTag('');
    // Chama o callback para fechar no componente pai
    onClientCreated?.(null);
  };

  const addSócio = () => {
    setSócios([...sócios, {
      nome: '',
      cpf: '',
      rg: '',
      data_emissao_rg: '',
      cep: '',
      endereco: '',
      bairro: '',
      cidade: '',
      telefone_fixo: '',
      celular: '',
      email: '',
      data_nascimento: '',
      local_nascimento: '',
      nacionalidade: '',
      nome_mae: '',
      profissao: '',
      renda_mensal: '',
      estado_civil: '',
      nome_conjuge: '',
      cpf_conjuge: ''
    }]);
  };

  const removeSócio = (index: number) => {
    setSócios(sócios.filter((_, i) => i !== index));
  };

  const updateSócio = (index: number, field: string, value: any) => {
    const updatedSócios = [...sócios];
    updatedSócios[index] = { ...updatedSócios[index], [field]: value };
    setSócios(updatedSócios);
  };

  const handleSocioAddressFound = (index: number, addressData: any) => {
    const updatedSócios = [...sócios];
    updatedSócios[index] = {
      ...updatedSócios[index],
      cep: addressData.cep || '',
      endereco: addressData.logradouro || '',
      bairro: addressData.bairro || '',
      cidade: addressData.localidade || ''
    };
    setSócios(updatedSócios);
  };

  const handleAddressFound = (address: any) => {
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
            <Label htmlFor="orgao_emissor">Órgão Emissor</Label>
            <Input
              id="orgao_emissor"
              value={formData.orgao_emissor || ''}
              onChange={(e) => setFormData({ ...formData, orgao_emissor: e.target.value })}
              placeholder="SSP/SP"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sexo">Sexo</Label>
            <Select value={formData.sexo || ''} onValueChange={(value) => setFormData({ ...formData, sexo: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar sexo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="masculino">Masculino</SelectItem>
                <SelectItem value="feminino">Feminino</SelectItem>
                <SelectItem value="outro">Outro</SelectItem>
              </SelectContent>
            </Select>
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
              placeholder="Local de nascimento"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nacionalidade">Nacionalidade</Label>
            <Input
              id="nacionalidade"
              value={formData.nacionalidade || ''}
              onChange={(e) => setFormData({ ...formData, nacionalidade: e.target.value })}
              placeholder="Nacionalidade"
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

          {/* Campos condicionais para casado/união estável */}
          {(formData.estado_civil === 'casado' || formData.estado_civil === 'uniao_estavel') && (
            <>
              <div className="space-y-2">
                <Label htmlFor="nome_conjuge">Nome do Cônjuge</Label>
                <Input
                  id="nome_conjuge"
                  value={formData.nome_conjuge || ''}
                  onChange={(e) => setFormData({ ...formData, nome_conjuge: e.target.value })}
                  placeholder="Nome completo do cônjuge"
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
            </>
          )}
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
              value={formData.tel_fixo || ''}
              onChange={(value) => setFormData({ ...formData, tel_fixo: value })}
              placeholder="(11) 0000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_celular">Telefone Celular</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_celular || ''}
              onChange={(value) => setFormData({ ...formData, telefone_celular: value })}
              placeholder="(11) 00000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_residencial">Telefone Residencial</Label>
            <MaskedInput
              mask="phone"
              value={formData.cel || ''}
              onChange={(value) => setFormData({ ...formData, cel: value })}
              placeholder="(11) 0000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_comercial">Telefone Comercial</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_comercial || ''}
              onChange={(value) => setFormData({ ...formData, telefone_comercial: value })}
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
              placeholder="0000-0"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="conta">Conta</Label>
            <Input
              id="conta"
              value={formData.conta || ''}
              onChange={(e) => setFormData({ ...formData, conta: e.target.value })}
              placeholder="00000-0"
            />
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );

  const renderCompanyForm = () => (
    <Tabs defaultValue="company" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="company" className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          Dados da Empresa
        </TabsTrigger>
        <TabsTrigger value="address" className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          Endereço
        </TabsTrigger>
        <TabsTrigger value="partners" className="flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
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
              placeholder="Razão social da empresa"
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
              placeholder="Inscrição estadual"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={formData.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@empresa.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone_comercial">Telefone Comercial</Label>
            <MaskedInput
              mask="phone"
              value={formData.telefone_comercial || ''}
              onChange={(value) => setFormData({ ...formData, telefone_comercial: value })}
              placeholder="(11) 00000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="inscricao_municipal">Inscrição Municipal</Label>
            <Input
              id="inscricao_municipal"
                  value={formData.inscricao_estadual || ''}
                  onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })}
              placeholder="Inscrição municipal"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="representante_legal">Representante Legal</Label>
            <Input
              id="representante_legal"
                  value={formData.ramo_atividade || ''}
                  onChange={(e) => setFormData({ ...formData, ramo_atividade: e.target.value })}
              placeholder="Nome do representante legal"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cpf_representante">CPF do Representante</Label>
            <MaskedInput
              mask="cpf"
              value={formData.telefone_celular || ''}
              onChange={(value) => setFormData({ ...formData, telefone_celular: value })}
              placeholder="000.000.000-00"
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
                  value={formData.numero_empresa || ''}
                  onChange={(e) => setFormData({ ...formData, numero_empresa: e.target.value })}
              placeholder="Número"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="complemento">Complemento</Label>
            <Input
              id="complemento"
                  value={formData.complemento_empresa || ''}
                  onChange={(e) => setFormData({ ...formData, complemento_empresa: e.target.value })}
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

          <div className="space-y-2">
            <Label htmlFor="estado">Estado</Label>
            <Input
              id="estado"
                  value={formData.cidade_empresa || ''}
                  onChange={(e) => setFormData({ ...formData, cidade_empresa: e.target.value })}
              placeholder="Estado"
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
                className="flex-1"
              />
              <Button type="button" onClick={addTag} size="sm">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {tags.length > 0 && (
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
            )}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="partners" className="space-y-4">
        <div className="flex justify-between items-center">
          <Label>Sócios da Empresa</Label>
          <Button type="button" onClick={addSócio} size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Sócio
          </Button>
        </div>
        
        {sócios.map((sócio, index) => (
          <div key={index} className="p-4 border rounded-lg space-y-4">
            <div className="flex justify-between items-start">
              <h4 className="font-medium">Sócio {index + 1}</h4>
              <Button 
                type="button" 
                onClick={() => removeSócio(index)} 
                size="sm" 
                variant="destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            
            <Tabs defaultValue="personal" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="personal">Dados Pessoais</TabsTrigger>
                <TabsTrigger value="address">Endereço</TabsTrigger>
                <TabsTrigger value="contact">Contato</TabsTrigger>
                <TabsTrigger value="complementary">Complementares</TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nome do Sócio *</Label>
                    <Input
                      value={sócio.nome || ''}
                      onChange={(e) => updateSócio(index, 'nome', e.target.value)}
                      placeholder="Nome completo do sócio"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>CPF do Sócio *</Label>
                    <MaskedInput
                      mask="cpf"
                      value={sócio.cpf || ''}
                      onChange={(value) => updateSócio(index, 'cpf', value)}
                      placeholder="000.000.000-00"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>RG</Label>
                    <MaskedInput
                      mask="rg"
                      value={sócio.rg || ''}
                      onChange={(value) => updateSócio(index, 'rg', value)}
                      placeholder="00.000.000-0"
                    />
                  </div>

                    <div className="space-y-2">
                      <Label>Data Emissão RG</Label>
                      <MaskedInput
                        mask="date"
                        value={sócio.data_emissao_rg || ''}
                        onChange={(value) => updateSócio(index, 'data_emissao_rg', value)}
                        placeholder="dd/mm/aaaa"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Data de Nascimento</Label>
                      <MaskedInput
                        mask="date"
                        value={sócio.data_nascimento || ''}
                        onChange={(value) => updateSócio(index, 'data_nascimento', value)}
                        placeholder="dd/mm/aaaa"
                      />
                    </div>

                  <div className="space-y-2">
                    <Label>Local de Nascimento</Label>
                    <Input
                      value={sócio.local_nascimento || ''}
                      onChange={(e) => updateSócio(index, 'local_nascimento', e.target.value)}
                      placeholder="Local de nascimento"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Nacionalidade</Label>
                    <Input
                      value={sócio.nacionalidade || ''}
                      onChange={(e) => updateSócio(index, 'nacionalidade', e.target.value)}
                      placeholder="Nacionalidade"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Nome da Mãe</Label>
                    <Input
                      value={sócio.nome_mae || ''}
                      onChange={(e) => updateSócio(index, 'nome_mae', e.target.value)}
                      placeholder="Nome completo da mãe"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="address" className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>CEP</Label>
                    <CEPInput
                      value={sócio.cep || ''}
                      onChange={(value) => updateSócio(index, 'cep', value)}
                      onAddressFound={(addressData) => handleSocioAddressFound(index, addressData)}
                      placeholder="00000-000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Endereço</Label>
                    <Input
                      value={sócio.endereco || ''}
                      onChange={(e) => updateSócio(index, 'endereco', e.target.value)}
                      placeholder="Endereço completo"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Bairro</Label>
                    <Input
                      value={sócio.bairro || ''}
                      onChange={(e) => updateSócio(index, 'bairro', e.target.value)}
                      placeholder="Bairro"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Cidade</Label>
                    <Input
                      value={sócio.cidade || ''}
                      onChange={(e) => updateSócio(index, 'cidade', e.target.value)}
                      placeholder="Cidade"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="contact" className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Telefone Fixo</Label>
                    <MaskedInput
                      mask="phone"
                      value={sócio.telefone_fixo || ''}
                      onChange={(value) => updateSócio(index, 'telefone_fixo', value)}
                      placeholder="(11) 0000-0000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Celular</Label>
                    <MaskedInput
                      mask="phone"
                      value={sócio.celular || ''}
                      onChange={(value) => updateSócio(index, 'celular', value)}
                      placeholder="(11) 00000-0000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>E-mail</Label>
                    <Input
                      type="email"
                      value={sócio.email || ''}
                      onChange={(e) => updateSócio(index, 'email', e.target.value)}
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="complementary" className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Profissão</Label>
                    <Input
                      value={sócio.profissao || ''}
                      onChange={(e) => updateSócio(index, 'profissao', e.target.value)}
                      placeholder="Profissão"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Renda Mensal</Label>
                    <Input
                      type="number"
                      value={sócio.renda_mensal || ''}
                      onChange={(e) => updateSócio(index, 'renda_mensal', e.target.value)}
                      placeholder="0,00"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Estado Civil</Label>
                    <Select 
                      value={sócio.estado_civil || ''} 
                      onValueChange={(value) => updateSócio(index, 'estado_civil', value)}
                    >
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

                  {/* Campos condicionais para casado/união estável */}
                  {(sócio.estado_civil === 'casado' || sócio.estado_civil === 'uniao_estavel') && (
                    <>
                      <div className="space-y-2">
                        <Label>Nome do Cônjuge</Label>
                        <Input
                          value={sócio.nome_conjuge || ''}
                          onChange={(e) => updateSócio(index, 'nome_conjuge', e.target.value)}
                          placeholder="Nome completo do cônjuge"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>CPF do Cônjuge</Label>
                        <MaskedInput
                          mask="cpf"
                          value={sócio.cpf_conjuge || ''}
                          onChange={(value) => updateSócio(index, 'cpf_conjuge', value)}
                          placeholder="000.000.000-00"
                        />
                      </div>
                    </>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        ))}
      </TabsContent>
    </Tabs>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {step === 'type' ? 'Selecionar Tipo de Cliente' : 'Cadastrar Novo Cliente'}
          </DialogTitle>
        </DialogHeader>

        {step === 'type' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
            <div 
              className={`p-6 border-2 rounded-lg cursor-pointer transition-colors ${
                clientType === 'individual' 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-border/60 dark:border-border/40 hover:border-gray-300'
              }`}
              onClick={() => setClientType('individual')}
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <User className="h-12 w-12 text-blue-500" />
                <h3 className="text-lg font-semibold">Pessoa Física</h3>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Cliente individual com CPF
                </p>
              </div>
            </div>

            <div 
              className={`p-6 border-2 rounded-lg cursor-pointer transition-colors ${
                clientType === 'company' 
                  ? 'border-purple-500 bg-purple-50' 
                  : 'border-border/60 dark:border-border/40 hover:border-gray-300'
              }`}
              onClick={() => setClientType('company')}
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <Building className="h-12 w-12 text-purple-500" />
                <h3 className="text-lg font-semibold">Pessoa Jurídica</h3>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Empresa com CNPJ e sócios
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {clientType === 'individual' ? renderPersonForm() : renderCompanyForm()}
            
            <div className="flex justify-between gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setStep('type')}
              >
                Voltar
              </Button>
              <div className="space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleClose}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createProposta.isPending}
                  className="bg-gradient-to-r from-green-500 to-blue-600 text-white"
                >
                  {createProposta.isPending ? 'Criando...' : 'Criar Proposta'}
                </Button>
              </div>
            </div>
          </form>
        )}

        {step === 'type' && (
          <div className="flex justify-end">
            <Button 
              onClick={() => setStep('form')}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white"
            >
              Continuar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};