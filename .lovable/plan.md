## Problema

Hoje, na tela de cadastro/edição de produto (Barão das Madeiras), a seção **2. Classificação** tem apenas: Categorias, Tipo de Material (Base) e Etiquetas. O campo **Essência** (espécie de madeira) só aparece em outra etapa (`AttributesStep`) e somente quando `is_wood = true`. Quando o usuário marca um produto como madeira mas o DOF não é exigido (ou vice-versa), a Essência fica "escondida" e o usuário reclama que falta o campo.

## Solução

Adicionar um seletor de **Essência** dentro da própria seção **2. Classificação** do `IdentificationStep.tsx`, ao lado de "Tipo de Material (Base)". O campo será exibido sempre que o produto for de madeira **OU** exigir DOF — exatamente a mesma regra já usada no `AttributesStep` (`is_wood || requires_dof`), garantindo consistência total e zero impacto no Móveis (alteração restrita ao nicho `madereira`).

### Regra de negócio (alinhada à existente)

- Se `is_wood = true` **OU** `dof_required = true` → exibe o seletor de Essência (campo `madeira_id` / `species_id`).
- Caso contrário → o campo fica oculto (não obriga essência em produto unitário comum).
- O campo é opcional por padrão. Marcação visual de obrigatoriedade só quando `dof_required = true` (DOF exige rastreabilidade da espécie).

### Mudanças (1 arquivo)

**`src/modules/operacional/catalogo/nicho/madereira/components/steps/IdentificationStep.tsx`**

1. Adicionar query (com `useQuery`) para buscar espécies de `TABLES.SPECIES_CATALOG`, filtradas por `hub_company_id` e `base_material_id` (mesma query já usada em `AttributesStep`, garantindo paridade).
2. Renderizar dentro do grid da seção "2. Classificação" um novo bloco condicional:
   - Visível quando `data.is_wood || data.dof_required`.
   - Componente: `Select` (ShadCN) listando `popular_name` das espécies.
   - `value`: `data.madeira_id` (com fallback para `data.species_id` na edição).
   - `onChange`: `onChange('madeira_id', val)`.
   - Label: "Essência" + asterisco vermelho quando `dof_required` for true.
   - Estado vazio: "Nenhuma essência cadastrada — cadastre em Espécies".
3. Manter o seletor existente em `AttributesStep` intacto (sincronizado pelo mesmo campo `madeira_id`), para não quebrar o fluxo de variações por essência.

### Garantias de não-regressão

- Nenhuma alteração em Móveis (arquivo está em `nicho/madereira`).
- Nenhuma alteração em DB / RLS / migrações.
- Nenhuma mudança em `CatalogForm.tsx` (campo `madeira_id` já é persistido — linha 244 e 356).
- Nenhuma alteração em `requires_dof`/`is_wood` (apenas leitura para condição de exibição).
- Compatível tanto com criação quanto com edição (já existe `editingProduct.species_id || editingProduct.madeira_id`).

## Resultado esperado

Na seção **Classificação**, ao marcar uma categoria de madeira (que deriva `is_wood=true`) ou ao marcar manualmente "Exige DOF" no widget dimensional, aparecerá imediatamente o seletor **Essência** ao lado de "Tipo de Material", com lista vinda do cadastro de Espécies da empresa atual. O valor selecionado é gravado em `species_id` ao salvar (já implementado).
