# 📋 PLANO DE REORGANIZAÇÃO DA RAIZ DO PROJETO

**Data**: 06/11/2025  
**Status**: Proposto  
**Arquivos na Raiz**: 150+ arquivos soltos

---

## 🎯 OBJETIVO

Organizar todos os arquivos da raiz em uma estrutura profissional, separando:
- Documentação do Core → `src/core/docs/`
- Documentação do Projeto → `docs/`
- Scripts → `scripts/`
- Arquivos temporários/debug → `scripts/debug/` ou deletar
- Relatórios antigos → `docs/archive/`

---

## 📊 ANÁLISE DOS ARQUIVOS

### Categoria 1: Documentação do Core ⭐

**Devem ir para `src/core/docs/`**:

```
✅ GUIA_CORE_INTEGRATION.md      → docs/guides/INTEGRACAO_CORE.md
✅ CORE_QUICK_START.md            → docs/guides/ (já existe QUICKSTART.md, verificar duplicação)
✅ DATABASE_SYSTEMS.md            → docs/guides/DATABASE_SYSTEMS.md
✅ README_DATABASE.md             → docs/guides/ (ou integrar em DATABASE_SYSTEMS.md)
```

### Categoria 2: Relatórios de Auditoria Antigos 📊

**Devem ir para `docs/archive/auditoria/`**:

```
📁 Criar: docs/archive/auditoria/

Mover:
- AUDITORIA_100_COMPLETA_FINAL.md
- AUDITORIA_ARQUITETURA_COMPLETA.md
- AUDITORIA_BACKUPS_COMPLETA_20251030.md
- AUDITORIA_COMPLETA_FINAL.md
- AUDITORIA_COMPLETA_RELATORIO_FINAL.md
- AUDITORIA_COMPLETA_RESULTADO.md
- AUDITORIA_COMPLETA_SISTEMA.md
- AUDITORIA_E_CORRECAO_FINAL.md
- AUDITORIA_ESTADO_ATUAL_SISTEMA_20251030.md
- AUDITORIA_FINAL_BUILD_COMPLETA.md
- AUDITORIA_FINAL_EMPRESAS.md
- AUDITORIA_FINAL_REORGANIZACAO_CORE.md
- AUDITORIA_FLUXO_MIGRATIONS.md
- AUDITORIA_INSTALACAO_COMPLETA.md
- AUDITORIA_INSTALACAO_CORE_PREFIX.md
- AUDITORIA_INSTALADOR_COMPLETA.md
- AUDITORIA_MCP_COMPLETA.md
- AUDITORIA_MODULO_COMERCIAL.md
- AUDITORIA_MODULO_PRECIFICACAO.md
- AUDITORIA_MULTI_TENANT_FINAL.md
- AUDITORIA_POS_IMPLEMENTACAO_2025-01-22.md
- AUDITORIA_PROFUNDA_FINAL.md
- AUDITORIA_PROFUNDA_RH_FINAL.md
- AUDITORIA_RELATORIO.md
- AUDITORIA_REORGANIZACAO_CORE.md
- RELATORIO_AUDITORIA_FINAL_COMPLETA.md
- RELATORIO_DIAGNOSTICO_MCP.md
- RELATORIO_FINAL_CORRECOES.md
- RELATORIO_FINAL_INSTALADOR.md
- RELATORIO_FINAL_MULTI_TENANCY.md
- RELATORIO_FINAL_TODAS_CORRECOES.md
- RESUMO_AUDITORIA_VISUAL.md
- SUMARIO_AUDITORIA_REORGANIZACAO.md
- TESTE_AUDITORIA_INTEGRACAO.md
```

**Total**: ~35 arquivos de auditoria antigos

### Categoria 3: Scripts SQL 🔧

**Devem ir para `scripts/sql/`**:

```
📁 Criar: scripts/sql/

Mover:
- CORRIGIR_EXEC_SQL.sql
- CRIAR_FUNCAO_EXEC_SQL.sql
- DIAGNOSTICO_EXEC_SQL.sql
- EXEC_SQL_SIMPLES.sql
- EXECUTAR_AGORA_PARA_FAZER_LOGIN.sql
- TESTAR_EXEC_SQL.sql
- VERIFICAR_RENAME.sql
- VERIFICAR_TABELAS_SIMPLES.sql
- TESTE_SISTEMA_ROLES.sql
- MIGRATION_RENAME_CORE_TABLES.sql
- SCRIPT_1_ANALISE_BANCO_ATUAL.sql
- SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql
- SCRIPT_3_VALIDAR_MIGRACAO.sql
- SCRIPT_4_LIMPEZA_FINAL.sql
- DIAGNOSTICO_TABELAS.sql
```

**Total**: ~15 arquivos SQL

### Categoria 4: Scripts PowerShell 🔧

**Devem ir para `scripts/powershell/`**:

```
📁 Criar: scripts/powershell/

Mover:
- ATUALIZAR_MCP_NOVA_VERSAO.ps1
- AUDITORIA_FINAL_COMPLETA.ps1
- AUDITORIA_MIGRATIONS_FINAL.ps1
- CORRIGIR_MCP.ps1
- RELATORIO_MIGRACAO_COMPLETA.ps1
- REVERTER_CODIGO_PARA_CORE.ps1
- RESTART_DEV_LIMPO.ps1
- TESTAR_TOKEN_BARAO.ps1
- TESTE_MCP_COMPLETO.ps1
```

**Total**: ~9 arquivos PowerShell

### Categoria 5: Scripts JavaScript (Debug/Teste) 🐛

**Devem ir para `scripts/debug/` ou deletar se temporários**:

```
📁 Criar: scripts/debug/

Mover (se úteis):
- DEBUG_TABELAS_FIXAS.js
- LIMPAR_CACHE_ANTIGO.js
- LIMPAR_CACHE_APOS_RENAME.js
- LIMPAR_CACHE_COMPLETO.js
- LIMPAR_CACHE_PARA_LOGIN.js
- migrate-to-hub-company-id.js
- TESTE_CONSOLE_NAVEGADOR.js
- TESTE_DIRETO_SETTINGS.js
- TESTE_EXEC_SQL_NAVEGADOR.js
- VALIDACAO_FINAL.js
- VALIDACAO_SISTEMA_ROLES_FRONTEND.js
- VERIFICAR_CACHE_FUNCIONANDO.js

Deletar (se temporários/testes):
- (avaliar cada um)
```

**Total**: ~12 arquivos JS

### Categoria 6: Documentação de Migrações/Correções 📝

**Devem ir para `docs/migrations/`**:

```
📁 Criar: docs/migrations/

Mover:
- AJUSTE_INSTALADORES_MODULOS_COMPLETO.md
- CHECKLIST_INSTALACAO_COMPLETA.md
- CHECKLIST_TESTE_INSTALACAO.md
- CORRECAO_DADOS_ZERADOS_COMPLETO.md
- CORRECAO_IMPORTS_DATABASE_PLUS.md
- CORRECOES_APLICADAS.md
- CORRECOES_COMPLETAS_APLICADAS.md
- CORRECOES_DASHBOARD.md
- CORRECOES_HOOKS_ERROR.md
- FASE_2_REORGANIZACAO.md
- FASE_3_CONCLUIDA.md
- GUIA_MIGRACAO_MULTI_TENANT.md
- GUIA_MIGRACAO_PASSO_A_PASSO.md
- MIGRACAO_COMPLETA_RESUMO.md
- MIGRACAO_CONCLUIDA_20251030.md
- MIGRACAO_MODULAR_ROLLBACK.md
- MIGRATION_009_ADICIONADA.md
- MIGRATION_015_COMPLETE.md
- MIGRATION_015_INDEX.md
- PLANO_EXCLUSAO_TABELAS_DEPRECATED.md
- PLANO_MIGRACAO_DADOS.md
- PLANO_MIGRACAO_DUPLA_ESTRUTURA.md
- RENOMEACAO_CONCLUIDA.md
- RENOMEACAO_NAMESPACE_CORE_COMPLETA.md
- RESUMO_MIGRACAO_MULTI_TENANT.md
- STATUS_ARQUIVOS_INSTALACAO.md
- STATUS_CODIGO_AJUSTADO.md
- STATUS_FINAL_ROLES.md
- STATUS_FINAL_TUDO_FUNCIONANDO.md
- SUCESSO_MULTI_TENANT_COMPLETO.md
- TODAS_CORRECOES_APLICADAS_FINAL.md
- VERIFICACAO_4_MODULOS.md
- VERIFICACAO_COMPLETA.md
- VERIFICACAO_FINAL_MULTI_TENANT.md
```

**Total**: ~35 arquivos de migração

### Categoria 7: Guias e Tutoriais 📚

**Devem ir para `docs/guides/`**:

```
📁 Usar: docs/guides/ (já existe)

Mover:
- GUIA_MCP_ATUALIZADO_2025.md
- GUIA_RAPIDO_EMPRESAS.md
- GUIA_IMPORTACAO_BARAO_MOVEIS.md
- NOMENCLATURA_GUIA.md
- LIMPAR_CACHE_NAVEGADOR.md
- DESREGISTRAR_SERVICE_WORKER.md
- TROUBLESHOOTING_VERIFICACAO.md
```

**Total**: ~7 guias

### Categoria 8: Relatórios de Implementação 📊

**Devem ir para `docs/implementations/`**:

```
📁 Criar: docs/implementations/

Mover:
- CNPJ_E_TIPOS_IMPLEMENTADOS.md
- CRUD_COMPLETO_EMPRESAS.md
- FILTRAGEM_FUNIS_POR_EMPRESA.md
- FUNIS_CRM_ATRIBUICAO.md
- IMPLEMENTACAO_COMPLETA_100_PORCENTO.md
- IMPLEMENTACAO_COMPLETA_ESCOPO_FUNIS.md
- IMPLEMENTACAO_MULTI_TENANCY_SCOPES_COMPLETA.md
- IMPLEMENTACAO_SISTEMA_ROLES.md
- IMPLEMENTACAO_WIKI_SCRIPTS.md
- INTEGRACAO_ESTOQUE_TAMANHO.md
- MELHORIA_UI_CONTATOS.md
- MELHORIAS_FUNIS_CRM.md
- MULTIPLOS_GRUPOS_EXPLICACAO.md
- OTIMIZACOES_BARAO_MOVEIS.md
- P0_PRECIFICACAO_STATUS.md
- REDESIGN_EMPRESAS_COMPLETO.md
- RESUMO_MELHORIAS_FUNIS.md
- SISTEMA_PREFIXOS_TABELAS_COMPLETO.md
- SISTEMA_ROLES_IMPLEMENTADO.md
- SOLUCAO_CACHE_DEFINITIVA.md
- SOLUCAO_DEFINITIVA_CARACTERES.md
- SOLUCAO_PROBLEMA_FUNIL_ETAPAS.md
- SOLUCAO_RAPIDA_MCP.md
- SUPER_ADMIN_PADRAO.md
- SUMARIO_FINAL_COMPLETO.md
```

**Total**: ~25 arquivos de implementação

### Categoria 9: Diagnósticos e Debug 🐛

**Devem ir para `docs/debug/`**:

```
📁 Criar: docs/debug/

Mover:
- DEBUG_PERMISSIONGUARD.md
- DEBUG_VERIFICACAO_PROFILES.md
- DIAGNOSTICO_ERRO_APROVACAO.md
- FIX_USUARIO_EMPRESA_ORCAMENTOS.md
- FIXPACK_V1_REPORT.md
- PROBLEMAS_CRITICOS_ENCONTRADOS.md
- RELATORIO_CORRECAO_RLS_COMPLETO.md
- RELATORIO_FINAL_CORRECOES.md
- RELATORIO_MIGRACAO_MCP_COMPLETO.md
- RESUMO_ATUALIZACAO_MCP.md
- RESUMO_CORRECOES_FINAL.md
- RESUMO_SESSAO_27_10_2025.md
```

**Total**: ~12 arquivos de debug

### Categoria 10: Arquivos HTML de Teste 🌐

**Deletar ou mover para `scripts/debug/`**:

```
- teste-profiles-settings.html
```

---

## 📁 ESTRUTURA PROPOSTA

```
baron-uni-nexus/
├── README.md                    ← Manter (README principal do projeto)
├── CHANGELOG.md                 ← Manter
├── package.json                 ← Manter
├── tsconfig.json                ← Manter
├── vite.config.ts               ← Manter
├── tailwind.config.ts            ← Manter
├── components.json              ← Manter
├── index.html                   ← Manter
│
├── src/                         ← Manter
│   └── core/
│       └── docs/                ← JÁ EXISTE (bem organizado)
│
├── docs/                        ← CRIAR (documentação do projeto)
│   ├── README.md                ← Índice da documentação do projeto
│   ├── guides/                  ← Guias do projeto
│   ├── migrations/              ← Histórico de migrações
│   ├── implementations/          ← Relatórios de implementação
│   ├── debug/                   ← Diagnósticos e debug
│   └── archive/                 ← Arquivos antigos
│       └── auditoria/           ← Auditorias antigas
│
└── scripts/                     ← CRIAR (scripts organizados)
    ├── README.md                ← Documentação dos scripts
    ├── sql/                     ← Scripts SQL
    ├── powershell/              ← Scripts PowerShell
    └── debug/                   ← Scripts JS de debug/teste
```

---

## ✅ CHECKLIST DE EXECUÇÃO

### Fase 1: Criar Estrutura
- [ ] Criar `docs/` na raiz
- [ ] Criar `docs/guides/`
- [ ] Criar `docs/migrations/`
- [ ] Criar `docs/implementations/`
- [ ] Criar `docs/debug/`
- [ ] Criar `docs/archive/auditoria/`
- [ ] Criar `scripts/`
- [ ] Criar `scripts/sql/`
- [ ] Criar `scripts/powershell/`
- [ ] Criar `scripts/debug/`

### Fase 2: Mover Documentação do Core
- [ ] Mover `GUIA_CORE_INTEGRATION.md` → `src/core/docs/guides/`
- [ ] Mover `CORE_QUICK_START.md` → `src/core/docs/guides/` (verificar duplicação)
- [ ] Mover `DATABASE_SYSTEMS.md` → `src/core/docs/guides/`
- [ ] Mover `README_DATABASE.md` → `src/core/docs/guides/` (ou integrar)

### Fase 3: Mover Relatórios Antigos
- [ ] Mover ~35 arquivos de auditoria → `docs/archive/auditoria/`
- [ ] Criar `docs/archive/README.md` explicando o conteúdo

### Fase 4: Mover Scripts
- [ ] Mover ~15 SQL → `scripts/sql/`
- [ ] Mover ~9 PowerShell → `scripts/powershell/`
- [ ] Mover ~12 JS → `scripts/debug/` (ou deletar temporários)

### Fase 5: Mover Documentação do Projeto
- [ ] Mover ~35 migrações → `docs/migrations/`
- [ ] Mover ~7 guias → `docs/guides/`
- [ ] Mover ~25 implementações → `docs/implementations/`
- [ ] Mover ~12 debug → `docs/debug/`

### Fase 6: Criar Índices
- [ ] Criar `docs/README.md` com navegação
- [ ] Criar `scripts/README.md` documentando scripts
- [ ] Atualizar `README.md` principal com links

### Fase 7: Limpeza
- [ ] Deletar arquivos temporários/testes
- [ ] Verificar se há duplicações
- [ ] Validar que nada quebrou

---

## 🎯 RESULTADO ESPERADO

### Antes ❌
```
baron-uni-nexus/
├── 150+ arquivos soltos na raiz
├── Difícil encontrar coisas
├── Mistura de tudo
└── Sem organização
```

### Depois ✅
```
baron-uni-nexus/
├── ~10 arquivos essenciais na raiz
├── docs/ (organizado por categoria)
├── scripts/ (organizado por tipo)
└── src/core/docs/ (já organizado)
```

---

## ⚠️ AVISOS IMPORTANTES

1. **Backup**: Fazer backup antes de mover arquivos
2. **Verificar Imports**: Alguns scripts podem ter imports relativos
3. **Git**: Commitar mudanças incrementalmente
4. **Documentação**: Atualizar links em outros arquivos

---

## 📝 PRÓXIMOS PASSOS

1. **Revisar** este plano
2. **Aprovar** estrutura proposta
3. **Executar** reorganização fase por fase
4. **Validar** que tudo funciona
5. **Documentar** nova estrutura

---

**Criado**: 06/11/2025  
**Status**: Aguardando Aprovação






