
import React from 'react';

import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { 
  AlertCircle, Loader2, RefreshCw, Search, Trash2, Users, X 
} from 'lucide-react';
import { Contact, ContactData } from '../../types/whatsapp.types';

interface ContactsTabProps {
  contactsData: ContactData | null;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterType: 'all' | 'individual' | 'group';
  setFilterType: (type: 'all' | 'individual' | 'group') => void;
  filterStatus: 'all' | 'active' | 'inactive';
  setFilterStatus: (status: 'all' | 'active' | 'inactive') => void;
  onImport: () => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
  onViewDetails: (contact: Contact) => void;
  isImporting: boolean;
  setupId: string | null;
  n8nWebhookUrl: string | null;
}

export const ContactsTab: React.FC<ContactsTabProps> = ({
  contactsData,
  searchTerm,
  setSearchTerm,
  filterType,
  setFilterType,
  filterStatus,
  setFilterStatus,
  onImport,
  onDelete,
  onDeleteAll,
  onViewDetails,
  isImporting,
  setupId,
  n8nWebhookUrl
}) => {
  if (!contactsData || !contactsData.contacts) {
    return (
      <div className="space-y-3">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {!setupId || !n8nWebhookUrl ? (
              <div className="space-y-2">
                <p>Nenhum dado de contatos disponível.</p>
                {!setupId && <p className="text-xs text-muted-foreground">⚠️ Setup incompleto.</p>}
                {!n8nWebhookUrl && <p className="text-xs text-muted-foreground">⚠️ Webhook não configurado.</p>}
              </div>
            ) : (
              'Nenhum contato importado ainda.'
            )}
          </AlertDescription>
        </Alert>
        <Button onClick={onImport} disabled={isImporting || !setupId || !n8nWebhookUrl} className="w-full">
          {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Users className="h-4 w-4 mr-2" />}
          Importar Contatos
        </Button>
      </div>
    );
  }

  const filteredContacts = contactsData.contacts.filter(contact => {
    const matchesSearch = 
      (contact.ev_push_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contact.ev_remote_jid || '').includes(searchTerm);
    
    const matchesType = 
      filterType === 'all' || 
      (filterType === 'individual' && !contact.ev_is_group) || 
      (filterType === 'group' && contact.ev_is_group);
    
    const matchesStatus = 
      filterStatus === 'all' || 
      (filterStatus === 'active' && contact.is_active) || 
      (filterStatus === 'inactive' && !contact.is_active);
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const individualContacts = filteredContacts.filter(c => !c.ev_is_group);
  const groupContacts = filteredContacts.filter(c => c.ev_is_group);

  const renderContactList = (list: Contact[], title: string, icon: React.ReactNode) => (
    <div className="space-y-2 border rounded-md p-3">
      <div className="flex items-center gap-2 mb-2">
        <div className="h-px flex-1 bg-border" />
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
          {icon} {title} ({list.length})
        </h4>
        <div className="h-px flex-1 bg-border" />
      </div>
      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
        {list.map((contact, idx) => (
          <div 
            key={idx} 
            className="flex items-center space-x-3 p-2 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
            onClick={() => onViewDetails(contact)}
          >
            {contact.ev_profile_pic_url ? (
              <img src={contact.ev_profile_pic_url} className="h-8 w-8 rounded-full object-cover" alt="" />
            ) : (
              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{contact.ev_push_name || 'Sem nome'}</p>
              <p className="text-xs text-muted-foreground truncate">{contact.ev_remote_jid?.split('@')[0]}</p>
            </div>
            <Button 
              variant="ghost" size="sm" 
              onClick={(e) => { e.stopPropagation(); onDelete(contact.id); }}
              className="text-destructive hover:bg-destructive/10 h-7 w-7 p-0"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-muted/30 p-3 rounded-lg border">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-full text-primary">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Base de Contatos</h3>
            <p className="text-xs text-muted-foreground">
              {contactsData.imported} de {contactsData.total} contatos importados
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onImport} disabled={isImporting}>
            {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Sincronizar
          </Button>
          <Button size="sm" variant="destructive" onClick={onDeleteAll}>
            <Trash2 className="h-4 w-4 mr-2" />
            Limpar Tudo
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar contatos..." 
            className="pl-9" 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && <X className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 cursor-pointer" onClick={() => setSearchTerm('')} />}
        </div>
        <Select value={filterType} onValueChange={(v) => setFilterType(v as 'all' | 'individual' | 'group')}>
          <SelectTrigger className="w-full sm:w-[150px]">
             <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="individual">Individuais</SelectItem>
            <SelectItem value="group">Grupos</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as 'all' | 'active' | 'inactive')}>
          <SelectTrigger className="w-full sm:w-[150px]">
             <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="active">Ativos</SelectItem>
            <SelectItem value="inactive">Inativos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {individualContacts.length > 0 && renderContactList(individualContacts, "Contatos Individuais", "💬")}
      {groupContacts.length > 0 && renderContactList(groupContacts, "Grupos", "👥")}
      
      {filteredContacts.length === 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Nenhum contato encontrado.</AlertDescription>
        </Alert>
      )}
    </div>
  );
};
