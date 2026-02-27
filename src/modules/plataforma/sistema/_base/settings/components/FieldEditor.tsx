/**
 * Componente para edição individual de campos com histórico e confirmação
 */

import React, { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
import { AlertTriangle, Copy, Edit2, Eye, EyeOff, History, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SupabaseCredentialsService } from '@/core/systems/database/services/supabaseCredentialsService';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface FieldEditorProps {
  label: string;
  fieldName: string;
  value: string | null | undefined;
  credentialId: string;
  isEncrypted?: boolean;
  isPassword?: boolean;
  placeholder?: string;
  description?: string;
  required?: boolean;
  onUpdate?: () => void;
  showHistory?: boolean;
}

export function FieldEditor({
  label,
  fieldName,
  value,
  credentialId,
  isEncrypted = false,
  isPassword = false,
  placeholder,
  description,
  required = false,
  onUpdate,
  showHistory = true,
}: FieldEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newValue, setNewValue] = useState(value || '');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);

  // Buscar histórico do campo
  const { data: history, isLoading: isLoadingHistory } = useQuery({
    queryKey: ['field-history', credentialId, fieldName],
    queryFn: async () => {
      const result = await SupabaseCredentialsService.getFieldHistory(credentialId, fieldName);
      if (!result.success) {
        throw new Error(result.error);
      }
      return result.data || [];
    },
    enabled: showHistoryDialog && !!credentialId,
  });

  const handleEdit = () => {
    setNewValue(value || '');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setNewValue(value || '');
  };

  const handleSaveClick = () => {
    if (newValue === value) {
      setIsEditing(false);
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirmSave = async () => {
    setIsSaving(true);
    try {
      const result = await SupabaseCredentialsService.updateField(
        credentialId,
        fieldName,
        newValue || null,
        isEncrypted
      );

      if (!result.success) {
        throw new Error(result.error || 'Erro ao atualizar campo');
      }

      toast.success(`${label} atualizado com sucesso!`);
      setIsEditing(false);
      setShowConfirmDialog(false);
      onUpdate?.();
    } catch (error: unknown) {
      toast.error(`Erro ao atualizar ${label}: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  };

  const displayValue = value || '';
  const hasValue = !!displayValue;
  const isSensitive = isPassword || isEncrypted;

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor={fieldName} className="text-sm font-semibold flex items-center gap-2">
            {label}
            {required && <span className="text-red-500">*</span>}
          </Label>
          <div className="flex items-center gap-1">
            {showHistory && hasValue && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={() => setShowHistoryDialog(true)}
                title="Ver histórico"
              >
                <History className="h-3 w-3" />
              </Button>
            )}
            {!isEditing && hasValue && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={() => copyToClipboard(displayValue)}
                title="Copiar"
              >
                <Copy className="h-3 w-3" />
              </Button>
            )}
            {!isEditing && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={handleEdit}
                title="Editar"
              >
                <Edit2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <div className="relative">
              <Input
                id={fieldName}
                type={isPassword && !showPassword ? 'password' : 'text'}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={placeholder}
                className={`pr-10 font-mono text-sm ${isPassword ? 'pr-20' : ''}`}
              />
              {isPassword && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-10 top-1/2 -translate-y-1/2 h-7 px-2"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2"
                onClick={() => copyToClipboard(newValue)}
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleSaveClick}
                disabled={isSaving}
                className="flex-1"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  'Salvar'
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCancel}
                disabled={isSaving}
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className="relative">
            <Input
              id={fieldName}
              type={isPassword && !showPassword ? 'password' : 'text'}
              value={displayValue}
              readOnly
              placeholder={placeholder || 'Não definido'}
              className={`pr-10 font-mono text-sm ${!hasValue ? 'text-muted-foreground' : ''}`}
            />
            {isPassword && hasValue && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-10 top-1/2 -translate-y-1/2 h-7 px-2"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              </Button>
            )}
            {hasValue && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2"
                onClick={() => copyToClipboard(displayValue)}
              >
                <Copy className="h-3 w-3" />
              </Button>
            )}
          </div>
        )}

        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        {isSensitive && (
          <Badge variant="outline" className="text-xs">
            {isEncrypted ? 'Criptografado' : 'Senha'}
          </Badge>
        )}
      </div>

      {/* Diálogo de Confirmação */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Confirmar Alteração
            </DialogTitle>
            <DialogDescription>
              Você está prestes a alterar o campo <strong>{label}</strong>. Esta ação será registrada no histórico.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Alert>
              <AlertDescription className="text-sm">
                Esta é uma alteração importante. O histórico completo será salvo automaticamente.
              </AlertDescription>
            </Alert>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground">Valor Anterior</Label>
                <div className="p-3 rounded-lg bg-muted border border-border/50">
                  <p className="text-sm font-mono break-all">
                    {value || <span className="text-muted-foreground">(vazio)</span>}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground">Novo Valor</Label>
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-sm font-mono break-all">
                    {newValue || <span className="text-muted-foreground">(vazio)</span>}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmSave}
              disabled={isSaving}
              className="min-w-[100px]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Confirmar Alteração'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo de Histórico */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Histórico de Alterações: {label}
            </DialogTitle>
            <DialogDescription>
              Histórico completo de todas as alterações deste campo
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {isLoadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : !history || history.length === 0 ? (
              <Alert>
                <AlertDescription>
                  Nenhuma alteração registrada para este campo ainda.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-3">
                {history.map((log: unknown) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-lg border border-border/50 bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs">
                            {log.action === 'updated' ? 'Atualizado' : log.action}
                          </Badge>
                          {log.user_email && (
                            <span className="text-xs text-muted-foreground">
                              por {log.user_email}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(log.created_at), {
                            addSuffix: true,
                            locale: ptBR,
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-muted-foreground">Valor Anterior</Label>
                        <div className="p-2 rounded bg-muted border border-border/50">
                          <p className="text-xs font-mono break-all">
                            {log.old_value || <span className="text-muted-foreground">(vazio)</span>}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-muted-foreground">Novo Valor</Label>
                        <div className="p-2 rounded bg-primary/5 border border-primary/20">
                          <p className="text-xs font-mono break-all">
                            {log.new_value || <span className="text-muted-foreground">(vazio)</span>}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowHistoryDialog(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

