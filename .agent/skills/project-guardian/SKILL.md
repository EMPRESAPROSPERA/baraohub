---
name: Project Guardian
description: Guardião da arquitetura, padrões e regras do projeto Baron Hub.
---

# 🛡️ Project Guardian - Regras do Projeto

Esta Skill define os padrões **obrigatórios** para o projeto Baron Hub. Ela substitui o antigo `.cursorrules` e adiciona validação ativa.

## 🚨 Regras de Ouro (Validáveis)

### 1. Arquitetura de 3 Camadas
O projeto segue estritamente a hierarquia:
- **Core** (`src/core`): Código 100% portável e agnóstico de negócio. **NUNCA** pode importar de `modules`.
- **Modules** (`src/modules`): Lógica de negócio (CRM, ERP, etc). Pode importar de `core`.
- **Integrations** (`src/integrations`): Adaptadores para APIs externas.

> **Teste Obrigatório**: Execute `scripts/validate-architecture.ps1` antes de finalizar qualquer refatoração no Core.

### 2. Automação e Scripts
- Use **PowerShell (.ps1)** para scripts de automação.
- **Encoding Obrigatório**: Todos os arquivos `.ps1` devem ser salvos em **UTF-8 com BOM** (Byte Order Mark). Isso evita que o Windows/PowerShell interprete erroneamente caracteres especiais (acentos, emojis).
- Armazene novos scripts em `scripts/` ou dentro da pasta `scripts/` desta Skill se forem de uso interno do agente.

### 3. Segurança e Banco de Dados (Gold Standard)
- **Schemas**: Tabelas físicas DEVEM ficar em schemas específicos (`core`, `mod_stock`, etc), **NUNCA** em `public`.
- **Nomenclatura de Tabelas**:
    - Use **Inglês** e **Snake Case** (ex: `species_catalog`, `catalog_items`).
    - Sem prefixos redundantes nas tabelas físicas (ex: `mod_estoque_` dentro do schema `mod_stock` é redundante).
- **Views Públicas**:
    - Crie VIEWS no schema `public` para expor os dados.
    - Use `security_invoker = true` para respeitar RLS.
    - O nome da View pode seguir o legado/português se necessário (ex: `vw_mod_stock_species_catalog`).
- **Frontend**:
    - O Frontend deve apontar **EXCLUSIVAMENTE** para as Views em `public`.
    - Mapeie no `src/core/utils/supabase-tables.ts` apontando a CONSTANTE para o NOME DA VIEW.
- **RLS**: Toda tabela deve ter Row Level Security e política de isolamento `hub_company_id`.

### 4. Padrões de Código
- **Logs**: Use `StructuredLogger` para logs importantes. `console.log` é apenas para debug temporário.
- **Tipagem**: `any` é estritamente proibido.
- **Design**: Nunca hardcode cores. Use `useTheme()` e variáveis CSS (`var(--color-primary)`).

## 📚 Evolução e Histórico
A fonte da verdade para a evolução do projeto é o `docs/CHANGELOG.md`.
- **Sempre** consulte este arquivo para entender o contexto histórico.
- **Sempre** adicione uma entrada na seção *Unreleased* ao completar uma feature ou refatoração significativa.

## 🛠️ Comandos da Skill
- **Validar Arquitetura**: `powershell .agent/skills/project-guardian/scripts/validate-architecture.ps1`
