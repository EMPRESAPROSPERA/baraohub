import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Separator } from "@/core/ui/library/separator";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import styles from './CreateClientDialog.module.css';

export interface CreateClientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
  mode: 'pf' | 'pj';
  defaultName?: string;
  defaultEmail?: string;
  onSuccess: (clientData: any) => void;
}

export const CreateClientDialog: React.FC<CreateClientDialogProps> = ({
  isOpen,
  onClose,
  conversationId,
  mode,
  defaultName = '',
  defaultEmail = '',
  onSuccess,
}) => {
  const [clientForm, setClientForm] = useState({
    name: defaultName,
    email: defaultEmail,
    document: ''
  });

  const [companyForm, setCompanyForm] = useState({
    name: '',
    document: '',
    phone: '',
    email: ''
  });

  React.useEffect(() => {
    if (isOpen) {
      setClientForm({
        name: defaultName,
        email: defaultEmail,
        document: ''
      });
      setCompanyForm({
        name: '',
        document: '',
        phone: '',
        email: ''
      });
    }
  }, [isOpen, defaultName, defaultEmail]);

  const handleCreate = async () => {
    const pfFlag = mode === 'pf';
    const pjFlag = mode === 'pj';

    if (!clientForm.name.trim()) {
      toast.error('Informe o Nome para criar o cadastro.');
      return;
    }

    try {
      // Obter user_id
      const { data: auth } = await supabase.auth.getUser();
      const currentUserId = auth?.user?.id || null;
      
      const { data: integration } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('user_id')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
        
      const userId = currentUserId || integration?.user_id;

      // Criar cliente
      const { data: inserted, error } = await supabase
        .from('mod_comercial_atendimento_clients')
        .insert({
          user_id: userId,
          name: clientForm.name.trim(),
          email: clientForm.email?.trim() || null,
          document: clientForm.document?.trim() || null,
          pf: pfFlag,
          pj: pjFlag,
        })
        .select('id, name, email, document, pf, pj')
        .single();

      if (error) throw error;

      // Vincular à conversa
      await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          client_id: inserted.id, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', conversationId);

      // Se for PJ e tem dados da empresa, criar empresa também
      if (pjFlag && companyForm.name.trim()) {
        await supabase.schema('mod_crm').from('clientes').insert({
          name: companyForm.name.trim(),
          document: companyForm.document?.trim() || null,
          phone: companyForm.phone?.trim() || null,
          email: companyForm.email?.trim() || null,
          customer_type: 'business',
          // user_id removed as it doesn't exist in mod_crm.clientes
        });
      }

      toast.success(`${pfFlag ? 'Pessoa Física' : 'Pessoa Jurídica'} criada com sucesso!`);
      onSuccess(inserted);
      onClose();
      
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
      toast.error('Não foi possível criar o cadastro.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.dialog}>
        <DialogHeader>
          <DialogTitle className={styles.headerTitle}>
            Cadastrar {mode === 'pf' ? 'Pessoa Física' : 'Pessoa Jurídica'}
          </DialogTitle>
        </DialogHeader>
        
        <div className={styles.form}>
          {/* Dados do Cliente */}
          <Input 
            placeholder="Nome *" 
            value={clientForm.name} 
            onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })} 
            autoFocus
            className={styles.input}
          />
          <Input 
            placeholder={mode === 'pf' ? 'CPF' : 'CNPJ'} 
            value={clientForm.document} 
            onChange={(e) => setClientForm({ ...clientForm, document: e.target.value })} 
            className={styles.input}
          />
          <Input 
            placeholder="E-mail" 
            type="email"
            value={clientForm.email} 
            onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })} 
            className={styles.input}
          />

          {/* Dados opcionais da Empresa (só para PJ) */}
          {mode === 'pj' && (
            <>
              <Separator />
              <div className={styles.companySection}>
                <div className={styles.companySectionTitle}>
                  Dados opcionais da Empresa
                </div>
                <Input 
                  placeholder="Nome da Empresa (opcional)" 
                  value={companyForm.name} 
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} 
                  className={styles.input}
                />
                <Input 
                  placeholder="CNPJ (opcional)" 
                  value={companyForm.document} 
                  onChange={(e) => setCompanyForm({ ...companyForm, document: e.target.value })} 
                  className={styles.input}
                />
                <Input 
                  placeholder="Telefone Comercial (opcional)" 
                  value={companyForm.phone} 
                  onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })} 
                  className={styles.input}
                />
                <Input 
                  placeholder="E-mail Comercial (opcional)" 
                  type="email"
                  value={companyForm.email} 
                  onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })} 
                  className={styles.input}
                />
              </div>
            </>
          )}

          {/* Ações */}
          <div className={styles.actions}>
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} className={styles.submitButton}>
              Salvar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

