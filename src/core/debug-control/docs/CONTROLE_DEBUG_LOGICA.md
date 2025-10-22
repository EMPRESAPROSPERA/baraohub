# 🎛️ LÓGICA DO SISTEMA DE CONTROLE DE DEBUG

## 📋 **HIERARQUIA E FUNCIONAMENTO**

### 🏗️ **ESTRUTURA DE 3 NÍVEIS:**

```
🎯 MASTER GLOBAL
├── 📂 CATEGORIA (ex: Mensagens & API)
│   ├── 🎛️ Switch Master da Categoria [ON/OFF]
│   ├── 🔄 Switch "Todos" [ON/OFF]
│   ├── 🔘 Subitem 1 [ON/OFF]
│   ├── 🔘 Subitem 2 [ON/OFF]
│   └── 🔘 Subitem N [ON/OFF]
└── 📂 OUTRAS CATEGORIAS...
```

## 🎯 **REGRAS DE FUNCIONAMENTO:**

### 1️⃣ **MASTER GLOBAL (debugEnabled)**
- **OFF**: Bloqueia TODAS as categorias e subitens
- **ON**: Permite que categorias funcionem independentemente

### 2️⃣ **SWITCH MASTER DA CATEGORIA (ex: messageDebugEnabled)**
- **OFF**: Bloqueia TODA a categoria (mesmo que subitens estejam ON)
- **ON**: Permite que subitens funcionem conforme configuração

### 3️⃣ **SWITCH "TODOS" (novo comportamento)**
- **OFF**: Subitens funcionam individualmente conforme estado
- **ON**: 
  - ✅ Força TODOS os subitens como ativos (override)
  - 🔒 Bloqueia controles individuais dos subitens
  - 💾 Preserva estado anterior dos subitens para restaurar depois

### 4️⃣ **SUBITENS INDIVIDUAIS**
- **Quando "Todos" está OFF**: Funcionam conforme toggle individual
- **Quando "Todos" está ON**: São forçados como ativos e ficam bloqueados

## 🔄 **FLUXO DE ESTADOS:**

### Cenário A: Switch "Todos" é ATIVADO
```
ANTES (estado preservado):
- Subitem A: [ON]
- Subitem B: [OFF] 
- Subitem C: [OFF]

DURANTE ("Todos" ON):
- Switch "Todos": [ON]
- Subitem A: [ON] 🔒 (forçado + bloqueado)
- Subitem B: [ON] 🔒 (forçado + bloqueado)
- Subitem C: [ON] 🔒 (forçado + bloqueado)
- Estado anterior salvo em memória

DEPOIS ("Todos" desativado):
- Switch "Todos": [OFF]
- Subitem A: [ON]  (restaurado)
- Subitem B: [OFF] (restaurado)
- Subitem C: [OFF] (restaurado)
```

## 📊 **INDICADORES VISUAIS:**

### 🎨 **Estado da Categoria:**
- **Master OFF**: `🔴 Bloqueado`
- **Master ON + nenhum ativo**: `⚪ 0/N`
- **Master ON + alguns ativos**: `🟢 X/N`
- **"Todos" ativo**: `🟢 N/N 🔒`

### 🔒 **Estados dos Subitens:**
- **Normal**: Toggle normal
- **Bloqueado por "Todos"**: Toggle desabilitado + ícone 🔒
- **Forçado ativo**: Background diferenciado

## 💡 **EXEMPLO PRÁTICO:**

```
📤 Mensagens & API                [ON]  🟢 2/3
   ├─ 🔄 Todos                    [OFF]
   ├─ 📋 Controles em Lote: [Ativar] [Desativar]
   ├─ 🌐 Chamadas da API          [ON]
   ├─ 📊 Respostas da API         [OFF]
   └─ 💾 Operações de Cache       [ON]

USUÁRIO ATIVA "Todos":

📤 Mensagens & API                [ON]  🟢 3/3 🔒
   ├─ 🔄 Todos                    [ON]  ← ATIVADO
   ├─ 🌐 Chamadas da API          [ON] 🔒 ← BLOQUEADO
   ├─ 📊 Respostas da API         [ON] 🔒 ← FORÇADO + BLOQUEADO  
   └─ 💾 Operações de Cache       [ON] 🔒 ← BLOQUEADO
```

## ⚠️ **IMPORTANTE - NÃO MODIFICAR SEM COMPREENSÃO:**

Esta lógica foi cuidadosamente projetada para:
1. **Hierarquia clara**: Master > Categoria > "Todos" > Subitens
2. **Preservação de estado**: Não perde configurações do usuário
3. **Controle granular**: Permite desde controle global até item específico
4. **UX intuitiva**: Bloqueios visuais e indicadores claros

⚡ **REGRA DE OURO**: 
Sempre verificar a hierarquia completa:
`debugEnabled` → `categoryEnabled` → `todosEnabled` → `subitemEnabled`

Um log só aparece se TODOS os níveis superiores permitirem!
