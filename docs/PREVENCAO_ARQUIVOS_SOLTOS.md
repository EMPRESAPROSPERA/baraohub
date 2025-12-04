# 🛡️ Prevenção de Arquivos Soltos na Raiz

**Criado**: 04/12/2025  
**Problema**: Arquivos sendo criados na raiz em vez de pastas apropriadas

---

## ❓ POR QUE ISSO ACONTECE?

### Causa 1: AI Cria Sem Path Completo

**Problema**:
```
Usuário: "Crie um relatório de auditoria"
AI: [cria RELATORIO.md na raiz] ❌
```

**Solução**:
```
Usuário: "Crie um relatório em docs/auditorias/RELATORIO.md"
AI: [cria no local correto] ✅
```

### Causa 2: Desenvolvedor Cria Manualmente na Raiz

**Problema**:
```bash
# Desenvolvedor digita:
echo "# Meu Doc" > DOCUMENTO.md  ❌ (na raiz)
```

**Solução**:
```bash
# Sempre especificar pasta:
echo "# Meu Doc" > docs/categoria/DOCUMENTO.md  ✅
```

---

## 🛡️ PROTEÇÕES IMPLEMENTADAS

### 1. **.gitignore** - Não Subir para Git

```gitignore
# Arquivos temporários (root)
/AUDITORIA*.md
/RELATORIO*.md
/RESULTADO*.md
/RESUMO*.md
/*_20*.md
```

**Efeito**: Se criar na raiz, NÃO sobe para Git (segurança)

### 2. **.cursorignore** - Não Indexar

```
# Documentos temporários da raiz
/AUDITORIA*.md
/RELATORIO*.md
/RESULTADO*.md
/RESUMO*.md
```

**Efeito**: AI ignora esses arquivos (não polui contexto)

### 3. **.cursorrules** - AI Segue Automaticamente

```markdown
NUNCA crie arquivos .md na raiz (exceto README.md).
Sempre criar em local apropriado:
- Auditoria → docs/auditorias/
- Design → docs/sistema-de-design/
...
```

**Efeito**: AI sabe onde criar desde o início

---

## 📂 MAPA DE LOCALIZAÇÃO

```
┌─────────────────────────────────────────────────────┐
│  TIPO DE ARQUIVO          │  ONDE COLOCAR           │
├───────────────────────────┼─────────────────────────┤
│  AUDITORIA_*.md           │  docs/auditorias/       │
│  RELATORIO_*.md           │  docs/auditorias/       │
│  RESUMO_*.md              │  docs/auditorias/       │
│  DESIGN_*.md              │  docs/sistema-de-design/│
│  CORRECAO_*.md            │  docs/correcoes/        │
│  MIGRACAO_*.md            │  docs/migracao/         │
│  PLANO_*.md               │  docs/planos/           │
│  GUIA_*.md                │  docs/guides/           │
│  IMPLEMENTACAO_*.md       │  docs/implementations/  │
│  DEBUG_*.md               │  docs/debug/            │
│  [modulo]_README.md       │  src/modules/[modulo]/  │
│  [core]_DOC.md            │  src/core/docs/         │
│  Script .ps1              │  scripts/powershell/    │
│  Script .sh               │  scripts/               │
│  Migration .sql           │  supabase/migrations/   │
│  README.md                │  / (ÚNICO na raiz!)     │
└─────────────────────────────────────────────────────┘
```

---

## ✅ ARQUIVOS PERMITIDOS NA RAIZ

**Lista completa** (apenas estes):

```
/
├── README.md                 ✅ Documentação principal
├── package.json              ✅ Deps e scripts
├── package-lock.json         ✅ Lock de deps
├── tsconfig.json             ✅ Config TypeScript
├── tsconfig.app.json         ✅ Config TS app
├── tsconfig.node.json        ✅ Config TS node
├── vite.config.ts            ✅ Config Vite
├── vitest.config.ts          ✅ Config Vitest
├── tailwind.config.ts        ✅ Config Tailwind
├── postcss.config.js         ✅ Config PostCSS
├── eslint.config.js          ✅ Config ESLint
├── playwright.config.ts      ✅ Config Playwright
├── components.json           ✅ Config shadcn/ui
├── .env                      ✅ Variáveis (gitignored)
├── .env.example              ✅ Template
├── .gitignore                ✅ Git ignore
├── .cursorignore             ✅ Cursor ignore
├── .cursorrules              ✅ Cursor rules
├── .editorconfig             ✅ Editor config
├── .prettierrc               ✅ Prettier config
├── index.html                ✅ HTML entry
├── limpar-cache-vite.bat     ✅ Script útil
└── bun.lockb                 ✅ Lock Bun (se usar)
```

**Total**: ~20-25 arquivos (apenas configs padrão)

---

## 🚨 AÇÃO CORRETIVA AUTOMÁTICA

### Script de Limpeza (Criar se Necessário)

```bash
# scripts/organizar-raiz.ps1

# Move arquivos .md soltos (exceto README.md)
Get-ChildItem -Path . -File -Filter "*.md" | 
  Where-Object { $_.Name -ne "README.md" } | 
  ForEach-Object {
    $name = $_.Name
    
    if ($name -match "^AUDITORIA|RELATORIO|RESUMO") {
      Move-Item $_ "docs/auditorias/" -Force
    }
    elseif ($name -match "DESIGN|TEMA") {
      Move-Item $_ "docs/sistema-de-design/" -Force
    }
    elseif ($name -match "CORRECAO|FIX") {
      Move-Item $_ "docs/correcoes/" -Force
    }
    else {
      Write-Host "Arquivo desconhecido: $name"
    }
  }
```

---

## 💡 BOAS PRÁTICAS

### Para AI

```
✅ BOM: "Crie auditoria em docs/auditorias/NOME.md"
❌ RUIM: "Crie auditoria NOME.md"

✅ BOM: write_file("docs/auditorias/NOME.md", content)
❌ RUIM: write_file("NOME.md", content)
```

### Para Desenvolvedores

```bash
# ✅ BOM - Path completo
touch docs/auditorias/AUDITORIA_2025-12-05.md

# ❌ RUIM - Na raiz
touch AUDITORIA_2025-12-05.md
```

---

## 🎯 CHECKLIST DE CRIAÇÃO

Antes de criar qualquer arquivo, pergunte-se:

```markdown
- [ ] Qual o tipo deste arquivo?
- [ ] Onde ele deve ficar? (veja mapa acima)
- [ ] É um arquivo de config padrão? (pode ficar na raiz)
- [ ] É documentação? (deve ir para docs/[categoria]/)
- [ ] É código? (deve ir para src/[camada]/)
- [ ] É script? (deve ir para scripts/)
- [ ] É migration? (deve ir para supabase/migrations/)
```

---

## 📊 RESULTADO DA LIMPEZA

### ANTES (Auditoria)
```
Raiz:
├── README.md                         ✅ OK
├── AUDITORIA_RESUMO.md               ❌ Solto
├── RELATORIO_FINAL_DESIGN_SYSTEM.md  ❌ Solto
├── SISTEMA_DESIGN_INSTALADO.md       ❌ Solto
└── [configs padrão]                  ✅ OK
```

### DEPOIS (Organizado)
```
Raiz:
├── README.md                         ✅ OK
└── [configs padrão]                  ✅ OK

docs/auditorias/:
├── AUDITORIA_RESUMO.md               ✅ Movido
└── [outras auditorias]

docs/sistema-de-design/:
├── RELATORIO_FINAL_DESIGN_SYSTEM.md  ✅ Movido
├── SISTEMA_DESIGN_INSTALADO.md       ✅ Movido
└── [outros docs design]
```

---

## 🎯 REGRA FINAL

### 🏆 **"Raiz Limpa, Projeto Organizado"**

**Mantra**: 
> "Se não é config padrão, não fica na raiz!"

**Exceções** (ÚNICOS .md permitidos):
- ✅ `README.md` - Documentação principal do projeto

**Todo o resto vai para subpastas apropriadas!**

---

## 📖 DOCUMENTOS RELACIONADOS

- [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md) - Estrutura geral
- [AI_CONTEXT.md](./AI_CONTEXT.md) - Contexto para AI
- [ORGANIZACAO_ARQUIVOS.md](./ORGANIZACAO_ARQUIVOS.md) - Este documento

---

**Status**: ✅ Raiz organizada  
**Proteções**: ✅ Configuradas  
**Prevenção**: ✅ Automática

