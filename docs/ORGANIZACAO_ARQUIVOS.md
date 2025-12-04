# 📂 Organização de Arquivos - Baron Hub

**Atualizado**: 04/12/2025

---

## 🎯 Regra Fundamental

**NUNCA deixe arquivos soltos na raiz do projeto!**

Cada arquivo tem seu lugar apropriado na estrutura.

---

## 📋 ONDE COLOCAR CADA TIPO DE ARQUIVO

### 📄 Arquivos de Documentação (.md)

| Tipo de Arquivo | Onde Colocar | Exemplo |
|----------------|--------------|---------|
| README principal | `/README.md` | ✅ Único .md permitido na raiz |
| Auditoria | `/docs/auditorias/` | `AUDITORIA_2025-12-04.md` |
| Relatório | `/docs/auditorias/` | `RELATORIO_*.md` |
| Design System | `/docs/sistema-de-design/` | `DESIGN_*.md` |
| Correção | `/docs/correcoes/` | `CORRECAO_*.md` |
| Migração | `/docs/migracao/` | `MIGRACAO_*.md` |
| Plano | `/docs/planos/` | `PLANO_*.md` |
| Debug | `/docs/debug/` | `DEBUG_*.md` |
| Guia | `/docs/guides/` | `GUIA_*.md` |
| Implementação | `/docs/implementations/` | `IMPL_*.md` |
| Resumo | `/docs/auditorias/` | `RESUMO_*.md` |

### 🔧 Arquivos de Configuração

| Arquivo | Localização | Pode ficar na raiz? |
|---------|-------------|---------------------|
| `package.json` | `/` | ✅ Sim (padrão) |
| `tsconfig.json` | `/` | ✅ Sim (padrão) |
| `vite.config.ts` | `/` | ✅ Sim (padrão) |
| `tailwind.config.ts` | `/` | ✅ Sim (padrão) |
| `.env` | `/` | ✅ Sim (padrão) |
| `.gitignore` | `/` | ✅ Sim (padrão) |
| `.cursorrules` | `/` | ✅ Sim (padrão) |
| `.cursorignore` | `/` | ✅ Sim (padrão) |
| `README.md` | `/` | ✅ Sim (único .md) |

### 📜 Scripts

| Tipo | Onde Colocar |
|------|-------------|
| Script PowerShell | `/scripts/powershell/` |
| Script Bash | `/scripts/` |
| Script SQL | `/scripts/sql/` ou `/supabase/migrations/` |
| Script Debug | `/scripts/debug/` |
| Script Node.js | `/scripts/` |

### 🗄️ Migrations SQL

| Tipo | Onde Colocar |
|------|-------------|
| Migration Supabase | `/supabase/migrations/` |
| Script SQL debug | `/scripts/sql/` |

---

## ❌ ARQUIVOS QUE ESTAVAM SOLTOS (Corrigidos Agora)

### Movidos para Local Correto:

| Arquivo | Era (Raiz) | Agora (Correto) |
|---------|------------|-----------------|
| `AUDITORIA_RESUMO.md` | ❌ `/` | ✅ `/docs/auditorias/` |
| `RELATORIO_FINAL_DESIGN_SYSTEM.md` | ❌ `/` | ✅ `/docs/sistema-de-design/` |
| `SISTEMA_DESIGN_INSTALADO.md` | ❌ `/` | ✅ `/docs/sistema-de-design/` |

### Removidos (Arquivos de Erro):

| Arquivo | Motivo |
|---------|--------|
| ` --all  Select-String -Pattern` | Erro de comando PowerShell |

---

## 🛡️ PROTEÇÃO AUTOMÁTICA

### .gitignore Atualizado

O `.gitignore` já está configurado para **prevenir** arquivos temporários na raiz:

```gitignore
# Arquivos temporários de auditoria e relatórios (root)
/AUDITORIA*.md
/RELATORIO*.md
/RESULTADO*.md
/MELHORIAS*.md
/RESUMO*.md
/IMPLEMENTACAO*.md
/CORRECAO*.md
/*_20*.md
```

**Isso significa**:
- ❌ Esses arquivos **não sobem** para o Git se criados na raiz
- ⚠️ Mas ainda aparecem localmente (poluem workspace)
- ✅ **Solução**: Criar direto no local correto

---

## 🎯 REGRAS DE CRIAÇÃO DE ARQUIVOS

### Para AI (Regras Automáticas)

Quando criar documentação, SEMPRE verificar:

```
1. É auditoria/relatório? → docs/auditorias/
2. É sobre design? → docs/sistema-de-design/
3. É correção? → docs/correcoes/
4. É migração? → docs/migracao/
5. É plano? → docs/planos/
6. É guia? → docs/guides/
7. É debug? → docs/debug/

NUNCA criar .md na raiz (exceto README.md principal)
```

### Para Desenvolvedores

**Checklist antes de criar arquivo**:

```markdown
- [ ] Identifiquei o tipo de arquivo
- [ ] Sei onde deve ficar
- [ ] NÃO vou criar na raiz (exceto configs padrão)
- [ ] Vou usar path completo: docs/[categoria]/[arquivo]
```

---

## 📁 ESTRUTURA CORRETA DA RAIZ

### ✅ O Que DEVE Ficar na Raiz

**Apenas configurações essenciais do projeto**:

```
baron-uni-nexus/
├── package.json              ✅ Gerenciamento de deps
├── tsconfig.json             ✅ Config TypeScript
├── vite.config.ts            ✅ Config Vite
├── tailwind.config.ts        ✅ Config Tailwind
├── .env                      ✅ Variáveis de ambiente
├── .env.example              ✅ Template de .env
├── .gitignore                ✅ Config Git
├── .cursorignore             ✅ Config Cursor indexing
├── .cursorrules              ✅ Config Cursor rules
├── .editorconfig             ✅ Config Editor
├── .prettierrc               ✅ Config Prettier
├── README.md                 ✅ Documentação principal
├── components.json           ✅ Config shadcn/ui
├── eslint.config.js          ✅ Config ESLint
├── playwright.config.ts      ✅ Config Playwright
├── postcss.config.js         ✅ Config PostCSS
├── vitest.config.ts          ✅ Config Vitest
├── index.html                ✅ Entry HTML
└── limpar-cache-vite.bat     ✅ Script utilitário
```

### ❌ O Que NÃO Deve Ficar na Raiz

```
❌ AUDITORIA*.md           → docs/auditorias/
❌ RELATORIO*.md           → docs/auditorias/
❌ RESUMO*.md              → docs/auditorias/
❌ DESIGN*.md              → docs/sistema-de-design/
❌ IMPLEMENTACAO*.md       → docs/implementations/
❌ CORRECAO*.md            → docs/correcoes/
❌ MIGRACAO*.md            → docs/migracao/
❌ [qualquer-doc].md       → docs/[categoria]/
❌ Scripts .ps1/.sh        → scripts/
❌ Arquivos temporários    → _lab/temp/
```

---

## 🔧 COMO CRIAR ARQUIVOS NO LOCAL CORRETO

### Para AI:

```typescript
// ✅ CORRETO - Especificar path completo
"Crie um relatório em docs/auditorias/NOME.md"

// ❌ ERRADO - Sem especificar path
"Crie um relatório NOME.md"  // → Vai para raiz ❌
```

### Para Desenvolvedores:

```bash
# ✅ CORRETO - Path completo
touch docs/auditorias/AUDITORIA_2025-12-05.md

# ❌ ERRADO - Na raiz
touch AUDITORIA_2025-12-05.md  # → Polui raiz ❌
```

---

## 🛡️ PREVENÇÃO AUTOMÁTICA

### 1. .gitignore (Já Configurado) ✅

```gitignore
# Arquivos temporários de auditoria e relatórios (root)
/AUDITORIA*.md
/RELATORIO*.md
/RESULTADO*.md
/MELHORIAS*.md
/RESUMO*.md
/IMPLEMENTACAO*.md
/CORRECAO*.md
/*_20*.md
```

**Efeito**: Esses arquivos não sobem pro Git mesmo se criados na raiz

### 2. .cursorignore (Atualizado) ✅

```
# Documentos temporários da raiz
/AUDITORIA*.md
/RELATORIO*.md
/RESULTADO*.md
/RESUMO*.md
/*_20*.md
```

**Efeito**: AI não indexa esses arquivos se criados na raiz

### 3. .cursorrules (Criar Regra Nova)

Vou adicionar uma regra para prevenir:

<function_calls>
<invoke name="search_replace">
<parameter name="file_path">.cursorrules
