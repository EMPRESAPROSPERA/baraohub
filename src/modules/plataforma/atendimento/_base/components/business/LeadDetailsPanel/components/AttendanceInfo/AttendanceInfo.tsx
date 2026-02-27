import React from 'react';
import { Card, CardContent, CardHeader } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Separator } from "@/core/ui/library/separator";
import { Clock, Edit3, Info, Save, Smartphone, Tag, X } from 'lucide-react';
import { getCategoryColor, getCategoryLabel, getLeadCategoryColor, getLeadCategoryLabel, getStatusColor, getStatusLabel } from '../../utils/statusHelpers';
import { formatCurrency, formatDate } from '../../utils/formatters';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import styles from './AttendanceInfo.module.css';

export interface AttendanceInfoProps {
  conversation: ChatConversation;
  isEditing: boolean;
  editedData: {
    lead_origin: string;
    lead_category: string;
    negotiation_value: string;
    conversation_summary: string;
  };
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onInputChange: (field: string, value: string) => void;
}

export const AttendanceInfo: React.FC<AttendanceInfoProps> = ({
  conversation,
  isEditing,
  editedData,
  onEdit,
  onSave,
  onCancel,
  onInputChange,
}) => {
  return (
    <Card className={styles.card} style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      <CardHeader className={styles.header}>
        <div className={styles.title}>
          <div className={styles.titleIcon}>
            <Info className="h-4 w-4" />
          </div>
          <span className={styles.titleText}>Informações de Atendimento</span>
          {!isEditing ? (
            <Button 
              size="sm" 
              variant="outline" 
              onClick={onEdit} 
              className={styles.editButton}
            >
              <Edit3 className="h-3 w-3 mr-2" />
              <span className="font-medium">Editar</span>
            </Button>
          ) : (
            <div className={styles.editActions}>
              <Button 
                size="sm" 
                onClick={onSave} 
                className={styles.saveButton}
                title="Salvar"
              >
                <Save className="h-3 w-3" />
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={onCancel} 
                className={styles.cancelButton}
                title="Cancelar"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className={styles.content} style={{ padding: 0, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        {/* Status do atendimento */}
        <div className={styles.grid}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Status</label>
            <div className={styles.fieldValue}>
              <Badge 
                variant="outline" 
                className={styles.badge} 
                data-status={conversation.conv_status || 'pending'}
              >
                {getStatusLabel(conversation.conv_status || '')}
              </Badge>
            </div>
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Categoria</label>
            <div className={styles.fieldValue}>
              <Badge 
                variant="outline" 
                className={styles.badge} 
                data-category={conversation.conv_category || 'default'}
              >
                {getCategoryLabel(conversation.conv_category || '')}
              </Badge>
            </div>
          </div>
        </div>

        {/* Canal de comunicação */}
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Canal de Comunicação</label>
          <div className={styles.fieldValue}>
            <Smartphone className={styles.fieldIcon} />
            <span className={styles.fieldText}>
              {conversation.conv_channel === 'whatsapp' ? 'WhatsApp Lite' : 'Sistema'}
            </span>
          </div>
        </div>

        {/* Tempo de atendimento */}
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Tempo de Atendimento</label>
          <div className={styles.fieldValue}>
            <Clock className={styles.fieldIcon} />
            <span className={styles.fieldText}>
              {conversation.conv_created_at ? `Criado em ${formatDate(conversation.conv_created_at)}` : 'Data não disponível'}
            </span>
          </div>
        </div>

        {/* Última atividade */}
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Última Atividade</label>
          <div className={styles.fieldValue}>
            <Clock className={styles.fieldIcon} />
            <span className={styles.fieldText}>
              {conversation.conv_updated_at ? formatDate(conversation.conv_updated_at) : 'Data não disponível'}
            </span>
          </div>
        </div>

        {/* Informações do Lead */}
        <Separator className={styles.separator} />
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>
            <div className={`${styles.sectionTitleIcon} ${styles.sectionTitleIconOrange}`}>
              <Tag className="h-4 w-4" />
            </div>
            Informações do Lead
          </h4>
          
          {/* Origem do Lead */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Origem do Lead</label>
            {isEditing ? (
              <Input
                value={editedData.lead_origin}
                onChange={(e) => onInputChange('lead_origin', e.target.value)}
                placeholder="Ex: Facebook Ads, Google, Indicação..."
                className={styles.inputField}
              />
            ) : (
              <p className={styles.fieldText}>
                {conversation.lead_origin || '-'}
              </p>
            )}
          </div>

          {/* Categoria */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Categoria</label>
            {isEditing ? (
              <Select
                value={editedData.lead_category}
                onValueChange={(value) => onInputChange('lead_category', value)}
              >
                <SelectTrigger className={styles.selectField}>
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="imovel">Imóvel</SelectItem>
                  <SelectItem value="automovel">Automóvel</SelectItem>
                  <SelectItem value="seguros">Seguros</SelectItem>
                  <SelectItem value="plano_saude">Plano de Saúde</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Badge 
                variant="outline" 
                className={styles.badge} 
                data-lead-category={conversation.lead_category || 'default'}
              >
                {getLeadCategoryLabel(conversation.lead_category || '')}
              </Badge>
            )}
          </div>

          {/* Valor da Negociação */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Valor da Negociação</label>
            {isEditing ? (
              <Input
                value={editedData.negotiation_value}
                onChange={(e) => onInputChange('negotiation_value', e.target.value)}
                placeholder="R$ 0,00"
                className={styles.inputField}
              />
            ) : (
              <p className={`${styles.fieldText} font-medium`}>
                {formatCurrency(conversation.negotiation_value)}
              </p>
            )}
          </div>
        </div>

        {/* Contexto da conversa */}
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Contexto da Conversa</label>
          {isEditing ? (
            <Textarea
              value={editedData.conversation_summary}
              onChange={(e) => onInputChange('conversation_summary', e.target.value)}
              placeholder="Resumo das principais informações e contexto desta conversa..."
              className={styles.textareaField}
            />
          ) : (
            <div className={styles.contextBox}>
              <p className={styles.contextText}>
                {conversation.conversation_summary || 'Nenhum contexto definido.'}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};


