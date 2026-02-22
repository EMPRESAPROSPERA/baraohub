# Arquitetura: Framework de Variações Multi-Nicho

O sistema de variações do Baron Hub utiliza o padrão **Inversão de Controle** através da interface `VariantStepConfig<T>`. Esta abordagem permite que o núcleo do catálogo permaneça genérico enquanto comportamentos específicos de cada setor (Madeira, Móveis, Ferragens) sejam injetados via configuração.

## 1. A Interface `VariantStepConfig<TMasterItem>`

Localizada em: `src/modules/operacional/catalogo/comum/types/VariantStepConfig.ts`

```typescript
export interface VariantStepConfig<TMasterItem> {
  masterEntityLabel: string;      // Ex: "Espécie"
  masterKey: string;              // Ex: "species_id"
  dimensionLabel: string;         // Ex: "Bitola"
  defaultUnit: string;            // Ex: "m³"
  stockPerVariation: boolean;     // Ex: true
  allowDynamicDimensions: boolean; // Ex: true
  
  renderDimensionChip: (item: any, unit: string) => ReactNode;
  generateVariationPayload: (masterItem: TMasterItem, dimItem: any, prices: { cost: number; sale: number }) => any;
}
```

## 2. Como Adicionar um Novo Nicho (Passo a Passo)

### Passo 1: Criar a Configuração
Crie um arquivo de configuração no diretório do seu nicho (ex: `nicho/moveis/config/FurnitureVariantConfig.ts`).

### Passo 2: Definir Labels e payloads
Implemente a interface `VariantStepConfig`. O método `generateVariationPayload` deve retornar o objeto exatamente como o banco de dados espera para aquele nicho.

### Passo 3: Injetar no Componente
Utilize o objeto de configuração nos componentes `AttributesStep` e `ProductVariationsManager`.

## 3. Benefícios
- **Escalabilidade:** Novos nichos podem ser adicionados em menos de 100 linhas de código.
- **Consistência de UX:** Todos os nichos herdam o "Gold Standard" de design matricial e ações em lote.
- **Manutenibilidade:** Lógicas complexas de cálculo dimensional ficam isoladas na configuração, não no componente de UI.
