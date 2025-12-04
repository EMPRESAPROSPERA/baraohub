# 📖 Sobre a Documentação do Baron Hub

**Última Atualização**: 04/12/2025

---

## 🎯 Propósito

Este projeto possui **documentação estruturada e organizada** em múltiplas camadas para diferentes propósitos e audiências.

---

## 📂 ESTRUTURA DE DOCUMENTAÇÃO

### 1. **`docs/`** - Documentação do Projeto

**Localização**: `/docs/`  
**Escopo**: Projeto Baron Hub completo  
**Portável**: ❌ Não (específico deste projeto)  
**No Git**: ✅ Sim

**Conteúdo**:
- Auditorias e relatórios do projeto
- Histórico de mudanças (CHANGELOG)
- Reorganizações estruturais
- Integrações específicas (WhatsApp, N8N)
- Design system do projeto
- **Workflow e estrutura** (como trabalhamos)
- **Contexto para AI**

**Documentos-chave**:
- `_COMECE_AQUI.md` - Ponto de entrada
- `AI_CONTEXT.md` - Contexto para AI
- `WORKFLOW_E_ESTRUTURA.md` - Estrutura e padrões
- `INDEX.md` - Índice completo

---

### 2. **`src/core/docs/`** - Documentação do Core

**Localização**: `/src/core/docs/`  
**Escopo**: Core portável (biblioteca)  
**Portável**: ✅ Sim (copiado com o core)  
**No Git**: ✅ Sim

**Conteúdo**:
- Guias de instalação do core em outros projetos
- Arquitetura e decisões técnicas do core
- API e referências do core
- Como contribuir para o core
- Quick start para usar o core

**Documentos-chave**:
- `README.md` - Visão geral do core
- `guides/QUICKSTART.md` - Instalação rápida
- `guides/COMO_USAR.md` - Guia de uso
- `architecture/` - Decisões arquiteturais

---

### 3. **`src/modules/[modulo]/README.md`** - Docs de Módulos

**Localização**: `/src/modules/[sistema]/[area]/[modulo]/README.md`  
**Escopo**: Módulo específico  
**Portável**: ⚠️ Parcial (com o módulo)  
**No Git**: ✅ Sim

**Conteúdo**:
- Descrição do módulo
- Como usar o módulo
- Configurações específicas
- Exemplos de uso
- Dependências

**Exemplo**: `src/modules/crm/comercial/atendimento/README.md`

---

### 4. **`_lab/`** - Documentação de Estudos

**Localização**: `/_lab/`  
**Escopo**: Estudos e experimentações  
**Portável**: ❌ Não  
**No Git**: ❌ Não (local only)

**Conteúdo**:
- Sistemas de referência para estudar
- Experimentos e testes
- Protótipos de funcionalidades
- Aprendizados pessoais
- Arquivos temporários

**Documentos-chave**:
- `README.md` - Visão geral do lab
- `QUICK_START.md` - Como usar o lab
- `aprendizados/notas.md` - Anotações

---

## 🗺️ QUANDO USAR CADA UMA

### Use **`docs/`** quando:
- ✅ Documentar decisões do projeto Baron Hub
- ✅ Criar auditorias e relatórios
- ✅ Registrar mudanças estruturais
- ✅ Documentar integrações específicas
- ✅ Fornecer contexto para AI/desenvolvedores
- ✅ Manter histórico do projeto

### Use **`src/core/docs/`** quando:
- ✅ Documentar funcionalidades do core
- ✅ Criar guias de instalação do core
- ✅ Explicar arquitetura do core
- ✅ Documentar API do core
- ✅ Guiar contribuições ao core

### Use **`src/modules/[modulo]/README.md`** quando:
- ✅ Documentar módulo específico
- ✅ Explicar como usar o módulo
- ✅ Listar configurações do módulo
- ✅ Fornecer exemplos de uso

### Use **`_lab/`** quando:
- ✅ Estudar sistemas externos
- ✅ Experimentar novas ideias
- ✅ Criar protótipos
- ✅ Documentar aprendizados pessoais
- ✅ Fazer testes descartáveis

---

## 📊 HIERARQUIA DE DOCUMENTAÇÃO

```
┌─────────────────────────────────────────────────────┐
│  NÍVEL 1: Projeto (Baron Hub)                       │
│  📁 docs/                                            │
│  ├─ Workflow e estrutura                            │
│  ├─ Contexto para AI                                │
│  ├─ Auditorias e histórico                          │
│  └─ Decisões do projeto                             │
└─────────────────────────────────────────────────────┘
                      ↓ contém
┌─────────────────────────────────────────────────────┐
│  NÍVEL 2: Core (Biblioteca Portável)                │
│  📁 src/core/docs/                                   │
│  ├─ Como usar o core                                │
│  ├─ API do core                                     │
│  ├─ Arquitetura do core                             │
│  └─ Guias de instalação                             │
└─────────────────────────────────────────────────────┘
                      ↓ usa
┌─────────────────────────────────────────────────────┐
│  NÍVEL 3: Módulos (Negócio)                         │
│  📁 src/modules/[modulo]/README.md                   │
│  ├─ Descrição do módulo                             │
│  ├─ Como usar                                       │
│  └─ Configurações                                   │
└─────────────────────────────────────────────────────┘
                      ↓ referencia
┌─────────────────────────────────────────────────────┐
│  NÍVEL 4: Lab (Estudos Pessoais)                    │
│  📁 _lab/                                            │
│  ├─ Sistemas de referência                          │
│  ├─ Experimentos                                    │
│  └─ Aprendizados                                    │
└─────────────────────────────────────────────────────┘
```

---

## 🔄 MANUTENÇÃO

### Documentação Viva

Estes documentos devem ser **atualizados continuamente**:

- `WORKFLOW_E_ESTRUTURA.md` - Ao mudar estrutura/workflow
- `AI_CONTEXT.md` - Ao adicionar contexto importante
- `CHANGELOG.md` - A cada release
- `INDEX.md` - Ao adicionar novos documentos

### Responsabilidade

**Quem**: Desenvolvedor que faz a mudança  
**Quando**: Junto com o código  
**Como**: Editar Markdown diretamente

---

## 📚 DOCUMENTOS ESPECIAIS

### Para AI 🤖

1. **[AI_CONTEXT.md](./AI_CONTEXT.md)** - Contexto completo
2. **[GUIA_RAPIDO_AI.md](./GUIA_RAPIDO_AI.md)** - Início rápido
3. **[WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)** - Referência principal

### Para Desenvolvedores 👨‍💻

1. **[_COMECE_AQUI.md](./_COMECE_AQUI.md)** - Ponto de entrada
2. **[WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)** - Referência principal
3. **[README.md](./README.md)** - Visão geral

### Para Arquitetos 🏗️

1. **[src/core/docs/architecture/](../src/core/docs/architecture/)** - Arquitetura do core
2. **[auditorias/](./auditorias/)** - Auditorias técnicas
3. **[WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)** - Decisões estruturais

---

## 🎯 NAVEGAÇÃO RÁPIDA

| Preciso... | Documento |
|------------|-----------|
| 🆕 Começar | [_COMECE_AQUI.md](./_COMECE_AQUI.md) |
| 🤖 Contexto AI | [AI_CONTEXT.md](./AI_CONTEXT.md) |
| 🏗️ Estrutura | [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md) |
| 📋 Índice | [INDEX.md](./INDEX.md) |
| 📖 Visão geral | [README.md](./README.md) |
| 🔧 Core | [src/core/README.md](../src/core/README.md) |
| 🧪 Lab | [_lab/QUICK_START.md](../_lab/QUICK_START.md) |

---

**Criado**: 04/12/2025  
**Versão**: 1.0  
**Tipo**: Meta-documentação (documentação sobre documentação)

