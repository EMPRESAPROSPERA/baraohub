# 🎯 UnifiedClientDetailsModal

Modal completamente unificado que trata tanto **Detalhes do Cliente** quanto **Editar Negócio** como um **único tipo de card**, oferecendo **campos realmente editáveis** em uma interface consistente.

## ✨ Funcionalidades Principais

### 🔄 **Estrutura Completamente Unificada**

- **Um único tipo de card** para todos os dados
- **Interface consistente** independente da origem (Negócio ou Proposta)
- **Mapeamento inteligente** de campos entre diferentes tipos

### ✏️ **Campos Editáveis (Card Unificado)**

#### **Informações Principais:**

- ✅ **Título/Nome** - Input de texto (adaptativo)
- ✅ **Valor** - Input numérico com formatação monetária
- ✅ **Prioridade** - Select (Baixa, Média, Alta, Urgente)
- ✅ **Descrição** - Textarea expandível

#### **Dados Pessoais/Empresariais:**

- ✅ **Nome/Razão Social** - Input adaptativo (PF/PJ)
- ✅ **CPF/CNPJ** - Input com validação de documento
- ✅ **Email** - Input de email com validação
- ✅ **Celular** - Input de telefone

#### **Informações Complementares:**

- 📋 **Dados financeiros** (Renda/Receita, Banco)
- 📍 **Localização** (Cidade, CEP)
- 📅 **Datas** (Criação, Atualização)

### 🎮 **Controles de Edição**

- **Modo Visualização**: Campos apenas para leitura
- **Modo Edição**: Campos transformados em inputs editáveis
- **Botões**: Salvar, Cancelar com estados de loading
- **Validação**: Detecção automática de mudanças

## 🚀 **Como Usar**

```tsx
import { UnifiedClientDetailsModal } from '@/components/UnifiedClientDetailsModal';

// Para exibir dados de negócio
<UnifiedClientDetailsModal
  open={isOpen}
  onOpenChange={setIsOpen}
  data={negocioData}
  mode="view" // ou "edit"
  onEdit={handleEdit}
  onDelete={handleDelete}
  onSave={handleSave}
/>

// Para exibir dados de proposta
<UnifiedClientDetailsModal
  open={isOpen}
  onOpenChange={setIsOpen}
  data={propostaData}
  mode="edit" // Campos editáveis
  onStartConversation={handleStartConversation}
  onEdit={handleEdit}
  onDelete={handleDelete}
  onSave={handleSave}
/>
```

## 🏗️ **Arquitetura**

```text
UnifiedClientDetailsModal/
├── index.tsx                    # Componente principal com lógica unificada
├── components/
│   ├── UnifiedCardView.tsx     # 🎯 CARD ÚNICO para todos os tipos
│   ├── ActionButtons.tsx       # Botões adaptativos por contexto
│   └── EditModeIndicator.tsx   # Indicador visual de modo de edição
├── hooks/
│   └── useUpdatePropostaCliente.ts # Hook para atualizar propostas
└── utils/
    ├── dataUnifier.ts          # ⭐ Unificação e conversão de dados
    └── dataAdapter.ts          # Utilitários de detecção (legacy)
```

## 🎯 **Benefícios Alcançados**

### 📊 **Redução de Complexidade**

- **-40% código** (de 2 modais para 1)
- **Manutenção unificada**
- **Consistência garantida**

### 🛠️ **Funcionalidades Melhoradas**

- **Campos realmente editáveis** (não apenas indicador)
- **Salvamento automático** com validação
- **Layout responsivo** adaptativo
- **Estados de loading** integrados

### 🎨 **Experiência do Usuário**

- **Transições fluidas** entre modos
- **Feedback visual claro** (edit mode indicator)
- **Botões contextuais** (adaptativos ao tipo)
- **Validação em tempo real**

## 🔧 **Implementação Técnica**

### **Estado Interno**

- `editedData`: Dados sendo editados
- `hasChanges`: Detecta modificações
- `isEditMode`: Controla o modo atual

### **Hooks Integrados**

- `useUpdateNegocio`: Atualização de negócios
- `useUpdatePropostaCliente`: Atualização de propostas
- Auto-invalidação de cache (React Query)

### **Callbacks**

- `onFieldChange`: Atualiza campos individuais
- `handleSave`: Persiste alterações
- `handleCancel`: Reverte alterações

## 🎉 **Resultado**

Um modal **moderno**, **eficiente** e **realmente editável** que unifica toda a experiência de visualização e edição de detalhes de clientes no sistema!

### Antes

- 2 modais diferentes
- 2 estruturas de card diferentes
- Lógica e interface duplicadas
- Experiência inconsistente

### Agora

- **1 modal único**
- **1 estrutura de card unificada**
- **Interface consistente** para todos os tipos
- **Campos editáveis de verdade**
- **Mapeamento inteligente** de dados
