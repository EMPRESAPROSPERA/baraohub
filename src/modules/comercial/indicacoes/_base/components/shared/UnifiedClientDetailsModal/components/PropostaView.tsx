import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { 
  Briefcase, 
  Building2, 
  Calendar, 
  CreditCard, 
  DollarSign, 
  Mail, 
  MapPin,
  Phone,
  User,
  Users
} from 'lucide-react';
import { formatCurrency } from '@/modules/comercial/indicacoes/_base/utils/formatters';
import type { PropostaClienteData } from '@/modules/comercial/indicacoes/_base/types/PropostaClienteData';

interface PropostaViewProps {
  clientData: PropostaClienteData;
  isPF: boolean;
  isPJ: boolean;
  isEditMode?: boolean;
  onFieldChange?: (field: string, value: unknown) => void;
}

export const PropostaView: React.FC<PropostaViewProps> = ({ 
  clientData, 
  isPF, 
  isPJ,
  isEditMode = false,
  onFieldChange
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Dados Principais */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            {isPF ? <User className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
            {isPF ? "Dados Pessoais" : "Dados Empresariais"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isPF && (
            <>
              {(clientData.nome || isEditMode) && (
                <div className="flex justify-between">
                  <span className="font-medium">Nome:</span>
                  {isEditMode ? (
                    <Input
                      value={clientData.nome || ''}
                      onChange={(e) => onFieldChange?.('nome', e.target.value)}
                      placeholder="Nome completo"
                      className="max-w-xs"
                    />
                  ) : (
                    <span>{clientData.nome}</span>
                  )}
                </div>
              )}
              {(clientData.cpf || isEditMode) && (
                <div className="flex justify-between">
                  <span className="font-medium">CPF:</span>
                  {isEditMode ? (
                    <Input
                      value={clientData.cpf || ''}
                      onChange={(e) => onFieldChange?.('cpf', e.target.value)}
                      placeholder="000.000.000-00"
                      className="max-w-xs font-mono"
                    />
                  ) : (
                    <span className="font-mono">{clientData.cpf}</span>
                  )}
                </div>
              )}
               {clientData.rg && (
                 <div className="flex justify-between">
                   <span className="font-medium">RG:</span>
                   <span className="font-mono">{clientData.rg}</span>
                 </div>
               )}
               {clientData.data_emissao_rg && (
                 <div className="flex justify-between">
                   <span className="font-medium">Data Emiss�o RG:</span>
                   <span>{new Date(clientData.data_emissao_rg).toLocaleDateString('pt-BR')}</span>
                 </div>
               )}
               {clientData.data_nascimento && (
                 <div className="flex justify-between">
                   <span className="font-medium">Data de Nascimento:</span>
                   <span>{new Date(clientData.data_nascimento).toLocaleDateString('pt-BR')}</span>
                 </div>
               )}
               {clientData.local_nascimento && (
                 <div className="flex justify-between">
                   <span className="font-medium">Local de Nascimento:</span>
                   <span>{clientData.local_nascimento}</span>
                 </div>
               )}
               {clientData.nacionalidade && (
                 <div className="flex justify-between">
                   <span className="font-medium">Nacionalidade:</span>
                   <span>{clientData.nacionalidade}</span>
                 </div>
               )}
               {clientData.nome_mae && (
                 <div className="flex justify-between">
                   <span className="font-medium">Nome da M�e:</span>
                   <span>{clientData.nome_mae}</span>
                 </div>
               )}
               {clientData.estado_civil && (
                 <div className="flex justify-between">
                   <span className="font-medium">Estado Civil:</span>
                   <span>{clientData.estado_civil}</span>
                 </div>
               )}
               {clientData.profissao && (
                 <div className="flex justify-between">
                   <span className="font-medium">Profiss�o:</span>
                   <span>{clientData.profissao}</span>
                 </div>
               )}
            </>
          )}
          
          {isPJ && (
            <>
              {(clientData.razao_social || isEditMode) && (
                <div className="flex justify-between">
                  <span className="font-medium">Raz�o Social:</span>
                  {isEditMode ? (
                    <Input
                      value={clientData.razao_social || ''}
                      onChange={(e) => onFieldChange?.('razao_social', e.target.value)}
                      placeholder="Raz�o social da empresa"
                      className="max-w-xs"
                    />
                  ) : (
                    <span>{clientData.razao_social}</span>
                  )}
                </div>
              )}
              {(clientData.cnpj || isEditMode) && (
                <div className="flex justify-between">
                  <span className="font-medium">CNPJ:</span>
                  {isEditMode ? (
                    <Input
                      value={clientData.cnpj || ''}
                      onChange={(e) => onFieldChange?.('cnpj', e.target.value)}
                      placeholder="00.000.000/0000-00"
                      className="max-w-xs font-mono"
                    />
                  ) : (
                    <span className="font-mono">{clientData.cnpj}</span>
                  )}
                </div>
              )}
              {clientData.inscricao_estadual && (
                <div className="flex justify-between">
                  <span className="font-medium">Inscri��o Estadual:</span>
                  <span>{clientData.inscricao_estadual}</span>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Informa��es de Contato */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Contato
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(clientData.email || isEditMode) && (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">Email:</span>
              {isEditMode ? (
                <Input
                  type="email"
                  value={clientData.email || ''}
                  onChange={(e) => onFieldChange?.('email', e.target.value)}
                  placeholder="email@exemplo.com"
                  className="max-w-xs"
                />
              ) : (
                <span>{clientData.email}</span>
              )}
            </div>
          )}
          {(clientData.email_empresa || isEditMode) && (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">Email Empresa:</span>
              {isEditMode ? (
                <Input
                  type="email"
                  value={clientData.email_empresa || ''}
                  onChange={(e) => onFieldChange?.('email_empresa', e.target.value)}
                  placeholder="empresa@exemplo.com"
                  className="max-w-xs"
                />
              ) : (
                <span>{clientData.email_empresa}</span>
              )}
            </div>
          )}
          {(clientData.cel || isEditMode) && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">Celular:</span>
              {isEditMode ? (
                <Input
                  value={clientData.cel || ''}
                  onChange={(e) => onFieldChange?.('cel', e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="max-w-xs"
                />
              ) : (
                <span>{clientData.cel}</span>
              )}
            </div>
          )}
          {clientData.tel_fixo && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">Tel. Fixo:</span>
              <span>{clientData.tel_fixo}</span>
            </div>
          )}
          {clientData.telefone_comercial && (
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">Tel. Comercial:</span>
              <span>{clientData.telefone_comercial}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Endere�o Residencial */}
      {(clientData.endereco || clientData.cep || clientData.cidade) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Endere�o Residencial
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {clientData.cep && (
              <div className="flex justify-between">
                <span className="font-medium">CEP:</span>
                <span>{clientData.cep}</span>
              </div>
            )}
            {clientData.endereco && (
              <div className="flex justify-between">
                <span className="font-medium">Endere�o:</span>
                <span>{clientData.endereco}</span>
              </div>
            )}
            {clientData.bairro && (
              <div className="flex justify-between">
                <span className="font-medium">Bairro:</span>
                <span>{clientData.bairro}</span>
              </div>
            )}
            {clientData.cidade && (
              <div className="flex justify-between">
                <span className="font-medium">Cidade:</span>
                <span>{clientData.cidade}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dados Financeiros */}
      {(clientData.renda_mensal || clientData.receita_mensal || clientData.banco) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Dados Financeiros
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {clientData.renda_mensal && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-600" />
                <span className="font-medium">Renda Mensal:</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(clientData.renda_mensal)}
                </span>
              </div>
            )}
            {clientData.receita_mensal && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-600" />
                <span className="font-medium">Receita Mensal:</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(clientData.receita_mensal)}
                </span>
              </div>
            )}
            {clientData.banco && (
              <div className="flex justify-between">
                <span className="font-medium">Banco:</span>
                <span>{clientData.banco}</span>
              </div>
            )}
            {clientData.agencia && (
              <div className="flex justify-between">
                <span className="font-medium">Ag�ncia:</span>
                <span>{clientData.agencia}</span>
              </div>
            )}
            {clientData.conta && (
              <div className="flex justify-between">
                <span className="font-medium">Conta:</span>
                <span className="font-mono">{clientData.conta}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dados do C�njuge (se PF) */}
      {isPF && (clientData.nome_conjuge || clientData.cpf_conjuge) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              Dados do C�njuge
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {clientData.nome_conjuge && (
              <div className="flex justify-between">
                <span className="font-medium">Nome:</span>
                <span>{clientData.nome_conjuge}</span>
              </div>
            )}
            {clientData.cpf_conjuge && (
              <div className="flex justify-between">
                <span className="font-medium">CPF:</span>
                <span className="font-mono">{clientData.cpf_conjuge}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dados dos S�cios (se PJ) */}
      {isPJ && clientData.socios && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              S�cios
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.isArray(clientData.socios) ? (
              clientData.socios.map((socio: unknown, index: number) => (
                <div key={index} className="border-l-4 border-blue-200 pl-4">
                  <h4 className="font-medium text-sm text-foreground dark:text-foreground mb-2">S�cio {index + 1}</h4>
                  <div className="space-y-2 text-sm">
                    {socio.nome && (
                      <div className="flex justify-between">
                        <span className="font-medium">Nome:</span>
                        <span>{socio.nome}</span>
                      </div>
                    )}
                    {socio.cpf && (
                      <div className="flex justify-between">
                        <span className="font-medium">CPF:</span>
                        <span className="font-mono">{socio.cpf}</span>
                      </div>
                    )}
                    {socio.participacao && (
                      <div className="flex justify-between">
                        <span className="font-medium">Participa��o:</span>
                        <span>{socio.participacao}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Dados dos s�cios n�o dispon�veis</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Informa��es do Sistema */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Informa��es do Sistema
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span className="font-medium">Data de Cadastro:</span>
            <span>{new Date(clientData.created_at!).toLocaleDateString('pt-BR')} �s {new Date(clientData.created_at!).toLocaleTimeString('pt-BR')}</span>
          </div>
          {clientData.updated_at && (
            <div className="flex justify-between">
              <span className="font-medium">�ltima Atualiza��o:</span>
              <span>{new Date(clientData.updated_at).toLocaleDateString('pt-BR')} �s {new Date(clientData.updated_at).toLocaleTimeString('pt-BR')}</span>
            </div>
          )}
          {clientData.ultima_saida_consultor && (
            <div className="flex justify-between">
              <span className="font-medium">Consultor:</span>
              <Badge variant="outline" className="text-xs">
                {clientData.ultima_saida_consultor}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
