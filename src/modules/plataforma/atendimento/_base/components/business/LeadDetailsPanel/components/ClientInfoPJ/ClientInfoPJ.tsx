import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Separator } from "@/core/ui/library/separator";
import { Building2, Edit3, Mail, Phone, Save, User, UserCheck, X } from 'lucide-react';
import { formatPhone } from '../../utils/formatters';
import { CompaniesSection } from '../CompaniesSection';
import styles from './ClientInfoPJ.module.css';

export interface ClientInfoPJProps {
  client: unknown | null;
  clientLoading: boolean;
  conversationId: string;
  conversationPhone: string;
  onEdit: () => void;
  onSave: (data: { name: string; email: string; document: string }) => Promise<void>;
  onCancel: () => void;
  onCreateClient: () => void;
  onConvertToRegistered?: () => void;
}

export const ClientInfoPJ: React.FC<ClientInfoPJProps> = ({
  client,
  clientLoading,
  conversationId,
  conversationPhone,
  onEdit,
  onSave,
  onCancel,
  onCreateClient,
  onConvertToRegistered,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedClient, setEditedClient] = useState({
    name: client?.name || '',
    email: client?.email || '',
    document: client?.document || ''
  });

  React.useEffect(() => {
    setEditedClient({
      name: client?.name || '',
      email: client?.email || '',
      document: client?.document || ''
    });
  }, [client]);

  const handleSaveClick = async () => {
    await onSave(editedClient);
    setIsEditing(false);
  };

  const handleCancelClick = () => {
    setEditedClient({
      name: client?.name || '',
      email: client?.email || '',
      document: client?.document || ''
    });
    setIsEditing(false);
    onCancel();
  };

  // Loading state
  if (clientLoading) {
    return (
      <Card className={styles.loadingCard}>
        <CardContent className="pt-4">
          <div className={styles.loadingMessage}>Carregando cadastro...</div>
        </CardContent>
      </Card>
    );
  }

  // Cliente n�o tem flag PJ
  if (!client?.pj) {
    return (
      <Card className={styles.emptyCard}>
        <CardHeader className={styles.emptyHeader}>
          <div className={styles.emptyHeaderContent}>
            <CardTitle className={styles.emptyTitle}>
              <div className={styles.titleIcon}>
                <Building2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              Pessoa Jurídica
            </CardTitle>
            <Button size="sm" variant="outline" onClick={onCreateClient}>
              Cadastrar Pessoa Jurídica
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className={styles.emptyMessage}>
            Nenhum cadastro de Pessoa Jurídica vinculado a este chat.
          </div>
        </CardContent>
      </Card>
    );
  }

  // Cliente PJ existe - mostrar informações
  return (
    <div className={styles.container}>
      {/* Header com edit */}
      <div className={styles.header}>
        <div className={styles.title}>
          <div className={styles.titleIcon}>
            <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          Informações
        </div>
        {!isEditing ? (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setIsEditing(true)} className="h-7 px-2 text-xs">
              <Edit3 className="h-3 w-3 mr-1" />
              Editar
            </Button>
            {onConvertToRegistered && (
              <Button size="sm" variant="default" onClick={onConvertToRegistered} className="h-7 px-2 text-xs bg-green-600 hover:bg-green-700 text-white">
                <UserCheck className="h-3 w-3 mr-1" />
                Cadastrar Cliente
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleSaveClick} className="h-7 px-2 text-xs bg-blue-600 hover:bg-blue-700 text-white">
              <Save className="h-3 w-3 mr-1" />
              Salvar
            </Button>
            <Button size="sm" variant="outline" onClick={handleCancelClick} className="h-7 px-2 text-xs">
              <X className="h-3 w-3 mr-1" />
              Cancelar
            </Button>
          </div>
        )}
      </div>
      
      <Separator />

      {/* Informações do cliente */}
      <div className={styles.fieldsGrid}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>
            <div className={styles.fieldLabelIcon} />
            Nome Completo
          </label>
          {isEditing ? (
            <Input
              value={editedClient.name}
              onChange={(e) => setEditedClient({ ...editedClient, name: e.target.value })}
              placeholder="Nome do cliente"
              className="h-8 text-sm"
            />
          ) : (
            <p className={styles.fieldValueText}>
              {client?.name || '-'}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>
            <Phone className={styles.fieldLabelIcon} />
            Telefone
          </label>
          <div className={styles.fieldValue}>
            <Phone className={`${styles.fieldValueIcon} text-green-600`} />
            <span className={styles.fieldValueText}>
              {formatPhone(conversationPhone)}
            </span>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>
            <Mail className={styles.fieldLabelIcon} />
            E-mail
          </label>
          {isEditing ? (
            <Input
              value={editedClient.email}
              onChange={(e) => setEditedClient({ ...editedClient, email: e.target.value })}
              placeholder="E-mail"
              className="h-8 text-sm"
            />
          ) : (
            <div className={styles.fieldValue}>
              <Mail className={`${styles.fieldValueIcon} text-blue-600`} />
              <span className={styles.fieldValueText}>
                {client?.email || '-'}
              </span>
            </div>
          )}
        </div>
      </div>

      <Separator className="bg-muted/50 dark:bg-muted/30 dark:bg-gray-700" />

      {/* Se��o de Empresas Vinculadas */}
      <CompaniesSection
        conversation={{ id: conversationId, wa_remote_jid: conversationPhone }}
      />
    </div>
  );
};

