# Componentes UI - WhatsApp Integration

## 📋 Visão Geral

Documentação completa dos componentes React para integração WhatsApp no Baron Uni Nexus.

---

## 🧩 Componente: WhatsAppIntegrationConfig

### Localização
`src/modules/sistema/integracoes/components/whatsapp/WhatsAppIntegrationConfig.tsx`

### Propósito
Configuração e gerenciamento de instâncias WhatsApp, incluindo:
- Conexão/desconexão
- Configuração de escopo
- Visualização de contatos
- Gerenciamento de webhooks

### Props

```typescript
interface WhatsAppIntegrationConfigProps {
  // Nenhuma prop externa necessária
  // Componente gerencia próprio estado
}
```

### Estado Principal

```typescript
// Integrations
const [integrations, setIntegrations] = useState<WhatsAppInstance[]>([])
const [selectedIntegration, setSelectedIntegration] = useState<WhatsAppInstance | null>(null)

// Configuration
const [name, setName] = useState<string>('')
const [apiKey, setApiKey] = useState<string>('')
const [apiUrl, setApiUrl] = useState<string>('')
const [webhookUrl, setWebhookUrl] = useState<string>('')
const [status, setStatus] = useState<'active' | 'inactive' | 'pending'>('pending')

// Novo Sistema de Escopo
const [scopeSetId, setScopeSetId] = useState<string | null>(null)
const [isGlobal, setIsGlobal] = useState<boolean>(true)

// Contacts
const [contacts, setContacts] = useState<WhatsAppContact[]>([])
const [contactsLoading, setContactsLoading] = useState(false)

// UI State
const [qrCode, setQrCode] = useState<string>('')
const [activeTab, setActiveTab] = useState<string>('config')
```

### Funções Principais

#### 1. Carregar Integrações

```typescript
const loadIntegrations = async () => {
  const { data, error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_instances')
    .select('*')
    .order('ev_created_at', { ascending: false })
  
  if (!error && data) {
    setIntegrations(data)
    
    // Auto-selecionar primeira integração
    if (data.length > 0 && !selectedIntegration) {
      handleSelectIntegration(data[0].id)
    }
  }
}
```

#### 2. Selecionar Integração

```typescript
const handleSelectIntegration = async (integrationId: string) => {
  const integration = integrations.find(i => i.id === integrationId)
  
  if (integration) {
    setSelectedIntegration(integration)
    
    // Sincronizar estado com integração selecionada
    setName(integration.ev_name)
    setApiKey(integration.ev_api_key || '')
    setApiUrl(integration.ev_api_url || '')
    setWebhookUrl(integration.ev_webhook_url || '')
    setStatus(integration.ev_status as any)
    setIsGlobal(integration.is_global ?? true)
    setScopeSetId(integration.scope_set_id ?? null)
    
    // Carregar contatos desta integração
    await loadContactsForInstance(integrationId)
  }
}
```

#### 3. Salvar Configuração

```typescript
const handleSaveConfig = async () => {
  if (!selectedIntegration) return
  
  const updates = {
    ev_name: name,
    ev_api_key: apiKey,
    ev_api_url: apiUrl,
    ev_webhook_url: webhookUrl,
    ev_status: status,
    is_global: isGlobal,
    scope_set_id: isGlobal ? null : scopeSetId,
    effective_scope: isGlobal ? 'global' : `scopeset:${scopeSetId}`,
    ev_updated_at: new Date().toISOString()
  }
  
  const { error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_instances')
    .update(updates)
    .eq('id', selectedIntegration.id)
  
  if (!error) {
    toast.success('Configuração salva!')
    loadIntegrations()
  }
}
```

#### 4. Carregar Contatos

```typescript
const loadContactsForInstance = async (instanceId: string) => {
  setContactsLoading(true)
  
  const { data, error } = await supabase
    .from('vw_whatsapp_contacts_with_scope')
    .select('*')
    .eq('instance_id', instanceId)
    .order('ev_last_seen', { ascending: false })
  
  if (!error && data) {
    setContacts(data)
  }
  
  setContactsLoading(false)
}
```

#### 5. Deletar Contato

```typescript
const deleteContact = async (contactId: string) => {
  const { error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_contacts')
    .delete()
    .eq('id', contactId)
  
  if (!error) {
    toast.success('Contato deletado')
    if (selectedIntegration) {
      loadContactsForInstance(selectedIntegration.id)
    }
  }
}
```

#### 6. Deletar Todos os Contatos

```typescript
const deleteAllContactsFromInstance = async (instanceId: string) => {
  const { error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_contacts')
    .delete()
    .eq('instance_id', instanceId)
  
  if (!error) {
    toast.success('Todos os contatos deletados')
    loadContactsForInstance(instanceId)
  }
}
```

### Estrutura UI

```tsx
<div className="flex h-full">
  {/* Sidebar - Lista de Instâncias */}
  <div className="w-80 border-r">
    {integrations.map(integration => (
      <Card 
        key={integration.id}
        onClick={() => handleSelectIntegration(integration.id)}
      >
        {integration.ev_name}
        <Badge>{integration.ev_status}</Badge>
      </Card>
    ))}
  </div>
  
  {/* Main Content - Tabs */}
  <div className="flex-1">
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      {/* Tab: Configuração */}
      <TabsContent value="config">
        <Input value={name} onChange={e => setName(e.target.value)} />
        <Input value={apiUrl} onChange={e => setApiUrl(e.target.value)} />
        <Input value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} />
        
        {/* Novo: Sistema de Escopo Unificado */}
        <div>
          <Label>Instância Global</Label>
          <Switch 
            checked={isGlobal} 
            onCheckedChange={setIsGlobal} 
          />
        </div>
        
        {!isGlobal && (
          <div>
            <Label>Conjunto de Escopo</Label>
            <Select 
              value={scopeSetId || ''} 
              onValueChange={setScopeSetId}
            >
              {/* Scope sets disponíveis */}
            </Select>
          </div>
        )}
        
        <Button onClick={handleSaveConfig}>Salvar</Button>
      </TabsContent>
      
      {/* Tab: Conexão */}
      <TabsContent value="connection">
        {qrCode && <QRCodeDisplay data={qrCode} />}
        <Button onClick={handleConnect}>Conectar</Button>
      </TabsContent>
      
      {/* Tab: Contatos */}
      <TabsContent value="contacts">
        {contactsLoading ? (
          <Loader />
        ) : (
          <>
            <div>Total: {contacts.length}</div>
            {contacts.map(contact => (
              <Card key={contact.id}>
                <Avatar>
                  {contact.ev_profile_pic_url ? (
                    <img 
                      src={contact.ev_profile_pic_url}
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <AvatarFallback>
                    <User />
                  </AvatarFallback>
                </Avatar>
                <div>{contact.ev_name || contact.ev_phone}</div>
                <Button onClick={() => deleteContact(contact.id)}>
                  Deletar
                </Button>
              </Card>
            ))}
            
            <Button onClick={() => deleteAllContactsFromInstance(selectedIntegration.id)}>
              Deletar Todos
            </Button>
          </>
        )}
      </TabsContent>
    </Tabs>
  </div>
</div>
```

### Hooks de Ciclo de Vida

```typescript
// Carregar integrações ao montar
useEffect(() => {
  loadIntegrations()
}, [])

// Auto-selecionar primeira integração
useEffect(() => {
  if (integrations.length > 0 && !selectedIntegration) {
    handleSelectIntegration(integrations[0].id)
  }
}, [integrations, selectedIntegration])

// Sincronizar estado ao selecionar integração
useEffect(() => {
  if (selectedIntegration) {
    setName(selectedIntegration.ev_name)
    setIsGlobal(selectedIntegration.is_global ?? true)
    setScopeSetId(selectedIntegration.scope_set_id ?? null)
    // ... outros campos
  }
}, [selectedIntegration])
```

---

## 🧩 Componente: WhatsAppContactsList

### Localização
`src/modules/crm/comercial/atendimento/components/WhatsAppContactsList.tsx`

### Propósito
Exibição e gerenciamento de contatos WhatsApp com:
- Estatísticas (total, indivíduos, grupos, ativos)
- Busca
- Filtros (tipo, status)
- Separação visual (indivíduos vs grupos)
- Avatares com fallback robusto

### Props

```typescript
interface WhatsAppContactsListProps {
  // Nenhuma prop externa necessária
  // Componente gerencia próprio estado
}
```

### Query Principal

```typescript
const { data: contacts, isLoading } = useQuery({
  queryKey: ['whatsapp-contacts'],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('vw_whatsapp_contacts_with_scope') // ✅ View com escopo
      .select('*')
      .order('ev_last_seen', { ascending: false })
    
    if (error) throw error
    return data
  },
  refetchInterval: 30000 // Atualizar a cada 30s
})
```

### Estado de Filtros

```typescript
const [searchTerm, setSearchTerm] = useState('')
const [filterType, setFilterType] = useState<'all' | 'individual' | 'group'>('all')
const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all')
```

### Lógica de Filtragem

```typescript
const filteredContacts = useMemo(() => {
  if (!contacts) return []
  
  return contacts.filter(contact => {
    // Filtro de busca
    const matchesSearch = 
      searchTerm === '' ||
      contact.ev_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.ev_phone?.toLowerCase().includes(searchTerm.toLowerCase())
    
    // Filtro de tipo
    const matchesType = 
      filterType === 'all' ||
      (filterType === 'individual' && !contact.ev_is_group) ||
      (filterType === 'group' && contact.ev_is_group)
    
    // Filtro de status
    const matchesStatus = 
      filterStatus === 'all' ||
      contact.ev_status === filterStatus
    
    return matchesSearch && matchesType && matchesStatus
  })
}, [contacts, searchTerm, filterType, filterStatus])
```

### Estatísticas

```typescript
const stats = useMemo(() => {
  if (!contacts) return { total: 0, individuals: 0, groups: 0, active: 0 }
  
  return {
    total: contacts.length,
    individuals: contacts.filter(c => !c.ev_is_group).length,
    groups: contacts.filter(c => c.ev_is_group).length,
    active: contacts.filter(c => c.ev_status === 'active').length
  }
}, [contacts])
```

### Estrutura UI

```tsx
<div className="h-full overflow-auto p-6">
  {/* Header com Estatísticas */}
  <div className="flex justify-between items-start mb-6">
    <div>
      <h2>Contatos WhatsApp</h2>
      <p>{stats.total} contatos encontrados</p>
    </div>
    
    <div className="grid grid-cols-2 gap-4">
      <Card>
        <Users />
        <div>Total</div>
        <div>{stats.total}</div>
      </Card>
      <Card>
        <User />
        <div>Indivíduos</div>
        <div>{stats.individuals}</div>
      </Card>
      <Card>
        <UsersIcon />
        <div>Grupos</div>
        <div>{stats.groups}</div>
      </Card>
      <Card>
        <CheckCircle />
        <div>Ativos</div>
        <div>{stats.active}</div>
      </Card>
    </div>
  </div>
  
  {/* Barra de Busca e Filtros */}
  <div className="flex gap-4 mb-6">
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2" />
      <Input
        placeholder="Buscar por nome ou telefone..."
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
        className="pl-10"
      />
    </div>
    
    <Select value={filterType} onValueChange={setFilterType}>
      <SelectTrigger className="w-40">
        <SelectValue placeholder="Tipo" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todos</SelectItem>
        <SelectItem value="individual">Indivíduos</SelectItem>
        <SelectItem value="group">Grupos</SelectItem>
      </SelectContent>
    </Select>
    
    <Select value={filterStatus} onValueChange={setFilterStatus}>
      <SelectTrigger className="w-40">
        <SelectValue placeholder="Status" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todos</SelectItem>
        <SelectItem value="active">Ativos</SelectItem>
        <SelectItem value="inactive">Inativos</SelectItem>
      </SelectContent>
    </Select>
    
    {(searchTerm || filterType !== 'all' || filterStatus !== 'all') && (
      <Button 
        variant="outline"
        onClick={() => {
          setSearchTerm('')
          setFilterType('all')
          setFilterStatus('all')
        }}
      >
        <X className="mr-2" />
        Limpar
      </Button>
    )}
  </div>
  
  {/* Lista de Contatos */}
  {isLoading ? (
    <div>Carregando...</div>
  ) : filteredContacts.length === 0 ? (
    <Card>
      <MessageCircle className="mx-auto" />
      <h3>Nenhum contato encontrado</h3>
      <p>Os contatos do WhatsApp aparecerão aqui automaticamente</p>
    </Card>
  ) : (
    <>
      {/* Seção: Contatos Individuais */}
      {filteredContacts.filter(c => !c.ev_is_group).length > 0 && (
        <div className="mb-8">
          <h3 className="flex items-center gap-2 mb-4">
            <User />
            Contatos Individuais ({filteredContacts.filter(c => !c.ev_is_group).length})
          </h3>
          
          <div className="grid gap-4">
            {filteredContacts
              .filter(c => !c.ev_is_group)
              .map(contact => (
                <ContactCard key={contact.id} contact={contact} />
              ))}
          </div>
        </div>
      )}
      
      {/* Seção: Grupos */}
      {filteredContacts.filter(c => c.ev_is_group).length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 mb-4">
            <UsersIcon />
            Grupos ({filteredContacts.filter(c => c.ev_is_group).length})
          </h3>
          
          <div className="grid gap-4">
            {filteredContacts
              .filter(c => c.ev_is_group)
              .map(contact => (
                <ContactCard key={contact.id} contact={contact} />
              ))}
          </div>
        </div>
      )}
    </>
  )}
</div>
```

### Sub-Componente: ContactCard

```tsx
interface ContactCardProps {
  contact: WhatsAppContact
}

function ContactCard({ contact }: ContactCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          {/* Avatar com Fallback Robusto */}
          <div className="flex items-start gap-3">
            <Avatar className="h-10 w-10">
              {contact.ev_profile_pic_url ? (
                <img 
                  src={contact.ev_profile_pic_url}
                  alt={contact.ev_name || 'Sem nome'}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer" // ✅ Corrige CORS
                  onError={(e) => {
                    // Esconde imagem se falhar
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : null}
              <AvatarFallback>
                {contact.ev_is_group ? (
                  <UsersIcon className="h-4 w-4" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </AvatarFallback>
            </Avatar>
            
            <div>
              <CardTitle className="text-base">
                {contact.ev_name || 'Sem nome'}
              </CardTitle>
              <CardDescription className="text-xs">
                {contact.ev_phone}
              </CardDescription>
            </div>
          </div>
          
          {/* Badge de Status */}
          <Badge variant={contact.ev_status === 'active' ? 'default' : 'secondary'}>
            {contact.ev_status}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="flex gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Eye className="h-3 w-3" />
            <span>
              Visto: {contact.ev_last_seen 
                ? formatDistanceToNow(new Date(contact.ev_last_seen), { 
                    addSuffix: true, 
                    locale: ptBR 
                  })
                : 'Nunca'}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span>
              Cadastrado: {format(new Date(contact.ev_created_at), 'dd/MM/yyyy')}
            </span>
          </div>
        </div>
        
        {/* Informações de Escopo (herdado da instância) */}
        {!contact.is_global && (
          <div className="mt-2 text-xs text-muted-foreground">
            <Badge variant="outline">
              {contact.effective_scope}
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
```

---

## 🎨 Componentes UI Reutilizáveis

### Avatar com Fallback

```tsx
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { User, UsersIcon } from 'lucide-react'

<Avatar className="h-10 w-10">
  {imageUrl ? (
    <img 
      src={imageUrl}
      alt={name}
      className="h-full w-full object-cover"
      referrerPolicy="no-referrer"
      onError={(e) => {
        e.currentTarget.style.display = 'none'
      }}
    />
  ) : null}
  <AvatarFallback>
    {isGroup ? (
      <UsersIcon className="h-4 w-4" />
    ) : (
      <User className="h-4 w-4" />
    )}
  </AvatarFallback>
</Avatar>
```

### Badge de Status

```tsx
<Badge 
  variant={status === 'active' ? 'default' : 'secondary'}
  className={cn(
    'transition-colors',
    status === 'active' && 'bg-green-500 hover:bg-green-600',
    status === 'inactive' && 'bg-gray-500 hover:bg-gray-600',
    status === 'pending' && 'bg-yellow-500 hover:bg-yellow-600'
  )}
>
  {status}
</Badge>
```

### Card de Estatística

```tsx
<Card className="p-4">
  <div className="flex items-center gap-3">
    <div className="p-2 bg-primary/10 rounded-full">
      <Icon className="h-5 w-5 text-primary" />
    </div>
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  </div>
</Card>
```

---

## 📚 Melhores Práticas

### 1. Sempre Use a View

```typescript
// ✅ CORRETO
const { data } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')

// ❌ ERRADO
const { data } = await supabase
  .from('mod_comercial_atendimento_whatsapp_contacts')
  .select('*')
```

### 2. Implemente Fallback para Imagens

```tsx
// ✅ CORRETO - Com fallback
<Avatar>
  {imageUrl && <img src={imageUrl} referrerPolicy="no-referrer" />}
  <AvatarFallback><User /></AvatarFallback>
</Avatar>

// ❌ ERRADO - Sem fallback
<img src={imageUrl} />
```

### 3. Use React Query para Cache

```typescript
// ✅ CORRETO - Com cache e refetch
useQuery({
  queryKey: ['contacts', instanceId],
  queryFn: fetchContacts,
  refetchInterval: 30000,
  staleTime: 10000
})

// ❌ ERRADO - Fetch manual sem cache
useEffect(() => {
  fetchContacts()
}, [])
```

### 4. Forneça Feedback Visual

```tsx
// ✅ CORRETO
{isLoading ? <Spinner /> : <ContactsList />}

// ❌ ERRADO
{contacts && <ContactsList />}
```

---

## 🔗 Referências

- [Shadcn/ui Components](https://ui.shadcn.com/)
- [React Query](https://tanstack.com/query/latest)
- [Lucide Icons](https://lucide.dev/)

---

**Última atualização:** 04/12/2025  
**Versão:** 1.0.0

