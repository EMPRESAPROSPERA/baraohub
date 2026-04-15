

# Auditoria: Módulos Visíveis — Produção vs Preview

## Problema Raiz Identificado

O sistema tem **dois mecanismos de registro de módulos**:

1. **`moduleRegistry.ts`** (manual) — Precificação Madeiras e Móveis estão **comentados** ✅
2. **`registerModules.ts`** (auto-discovery via `import.meta.glob`) — Descobre **TODOS** os `module.config.ts` automaticamente, **incluindo os de Precificação** ❌

O auto-discovery ignora completamente o que está comentado no `moduleRegistry.ts`. Como os arquivos `module.config.ts` da Precificação ainda existem no disco, eles são registrados, e seus menus (`Precificação` e `Precificação Loja de Móveis`) aparecem no sidebar.

```text
FLUXO ATUAL:
  import.meta.glob("src/modules/**/config/module.config.ts")
    → Encontra 30 módulos (incluindo 2 de Precificação)
    → Registra TODOS
    → Menu sidebar exibe "Precificação" e "Precificação Loja de Móveis"
    → Mas as ROTAS estão comentadas no AppShell.tsx
    → Resultado: menu aparece, mas clicar leva a 404
```

## Inventário Completo de Módulos

| Módulo | Auto-Discovery | Rota (AppShell) | Home Card | Status |
|--------|---------------|-----------------|-----------|--------|
| Home/Dashboard | ✅ registrado | ✅ `/` | — | ✅ OK |
| Marketing | ✅ registrado | ✅ `/marketing` | ✅ | ✅ OK |
| Comercial (CRM) | ✅ registrado | ✅ `/comercial` | ✅ | ✅ OK |
| Financeiro | ✅ registrado | ✅ `/financeiro` | ✅ | ✅ OK |
| Catálogo | ✅ registrado | ✅ `/produtos/catalogo` | ✅ | ✅ OK |
| Estoque | ✅ registrado | ✅ `/produtos/estoque` | ✅ | ✅ OK |
| Produção | ✅ registrado | ✅ `/producao` | ✅ | ✅ OK |
| Fornecedores | ✅ registrado | ✅ `/fornecedores` | ✅ | ✅ OK |
| RH | ✅ registrado | ✅ `/rh` | ✅ | ✅ OK |
| Logística | ✅ registrado | ✅ `/logistica` | ✅ | ✅ OK |
| Relatórios | ✅ registrado | ✅ `/relatorios` | ✅ | ✅ OK |
| Configurações | ✅ registrado | ✅ `/configuracoes` | — | ✅ OK |
| **Precificação Madeiras** | ✅ registrado | ❌ comentado | ❌ comentado | **⚠️ MENU FANTASMA** |
| **Precificação Móveis** | ✅ registrado | ❌ comentado | ❌ comentado | **⚠️ MENU FANTASMA** |

## Plano de Correção

### Opção escolhida: Excluir módulos de Precificação do auto-discovery

**Arquivo**: `src/core/systems/bootstrap/registerModules.ts`

Adicionar um filtro na função `autoRegisterModules` para ignorar módulos que devem ficar ocultos:

```typescript
// Lista de módulos explicitamente ocultos
const HIDDEN_MODULE_IDS = ['precificacao', 'precificacao-moveis'];

// Dentro do loop de registro:
if (HIDDEN_MODULE_IDS.includes(config.id)) {
  console.log(`[Bootstrap] 🚫 Módulo oculto ignorado: ${config.name}`);
  continue;
}
```

### Por que NÃO deletar os arquivos
- Regra de memória: **módulos nunca devem ser deletados** (`mem://constraints/module-deletion-forbidden`)
- Os módulos de Precificação são features futuras que serão reativados

### Resultado esperado
- Menu "Precificação" e "Precificação Loja de Móveis" desaparecem do sidebar
- Nenhuma rota quebrada (já estavam comentadas)
- Cards da Home já estavam comentados
- Após republicar, produção ficará sincronizada com preview

## Arquivos Alterados
1. `src/core/systems/bootstrap/registerModules.ts` — filtro de módulos ocultos

## Garantias
- Zero alteração de funcionalidade dos demais módulos
- Arquivos de Precificação permanecem intactos no disco
- Fácil reativar no futuro (remover ID da lista `HIDDEN_MODULE_IDS`)

