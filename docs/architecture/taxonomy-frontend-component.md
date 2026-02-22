# Taxonomy Frontend Components - React Implementation

**Created by:** Aria (Architect)
**Date:** 2026-02-21
**Status:** Ready for Implementation
**Framework:** React 18 + TypeScript + TanStack Query

---

## 📋 Overview

Complete React component library for recursive taxonomy selection and management:
- ✅ Hierarchical tree selector (cascading dropdowns or tree view)
- ✅ Dynamic form based on selected terms
- ✅ Product variations manager
- ✅ Breadcrumb navigation
- ✅ Search and filter

---

## 🏗️ Component Architecture

```
┌─ TaxonomySelector (Main component)
│  ├─ TaxonomyTree (Tree view)
│  │  └─ TaxonomyTreeNode (Recursive node)
│  ├─ TaxonomyCascade (Cascading dropdowns)
│  └─ TaxonomyBreadcrumb (Current selection)
│
├─ DynamicAttributesForm
│  ├─ DynamicFormField
│  ├─ SelectAttributeField
│  ├─ TextAttributeField
│  └─ ValidationErrorMessage
│
├─ ProductVariationsManager
│  ├─ VariationRow
│  └─ VariationForm
│
└─ ProductTaxonomyViewer
   └─ ProductTermBadge
```

---

## 🎯 Component 1: TaxonomySelector

Main component for selecting taxonomy terms (recursive).

```tsx
// src/modules/operacional/catalogo/comum/components/TaxonomySelector.tsx

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/core/ui/utils';
import { ChevronDown, ChevronRight, Search, Check } from 'lucide-react';
import { Input } from '@/core/ui/library/input';
import { ScrollArea } from '@/core/ui/library/scroll-area';

interface TaxonomyTerm {
  id: string;
  name: string;
  slug: string;
  level: number;
  isLeaf: boolean;
  parentTermId: string | null;
  childrenCount: number;
}

interface TaxonomySelectorProps {
  nichoId: string;
  allowMultiple?: boolean;
  requireLeafOnly?: boolean;  // Only allow selecting leaf terms (materials)
  onSelect: (termIds: string | string[]) => void;
  selected?: string | string[];
  displayMode?: 'tree' | 'cascade';  // Tree view or cascading dropdowns
}

export const TaxonomySelector: React.FC<TaxonomySelectorProps> = ({
  nichoId,
  allowMultiple = true,
  requireLeafOnly = false,
  onSelect,
  selected = [],
  displayMode = 'tree'
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedTerms, setExpandedTerms] = useState<Set<string>>(new Set());
  const [selectedTerms, setSelectedTerms] = useState<Set<string>>(
    new Set(Array.isArray(selected) ? selected : selected ? [selected] : [])
  );

  // Fetch root terms
  const { data: rootTerms = [], isLoading } = useQuery({
    queryKey: ['taxonomy-terms', nichoId, 'root'],
    queryFn: async () => {
      const res = await fetch(
        `/api/v1/niches/${nichoId}/terms?parentId=null`,
        {
          headers: { 'X-Company-ID': localStorage.getItem('companyId') || '' }
        }
      );
      return res.json().then((r) => r.data);
    }
  });

  const handleToggleTerm = (termId: string) => {
    const newSelected = new Set(selectedTerms);

    if (!allowMultiple) {
      newSelected.clear();
    }

    if (newSelected.has(termId)) {
      newSelected.delete(termId);
    } else {
      newSelected.add(termId);
    }

    setSelectedTerms(newSelected);
    onSelect(allowMultiple ? Array.from(newSelected) : Array.from(newSelected)[0]);
  };

  const handleExpandTerm = (termId: string) => {
    const newExpanded = new Set(expandedTerms);
    if (newExpanded.has(termId)) {
      newExpanded.delete(termId);
    } else {
      newExpanded.add(termId);
    }
    setExpandedTerms(newExpanded);
  };

  if (displayMode === 'cascade') {
    return (
      <TaxonomyCascade
        nichoId={nichoId}
        selected={selectedTerms}
        onSelect={handleToggleTerm}
        requireLeafOnly={requireLeafOnly}
      />
    );
  }

  return (
    <div className="space-y-4 border rounded-lg p-4 bg-background/50">
      <div className="space-y-2">
        <label className="text-sm font-bold text-muted-foreground uppercase">
          Categorias & Materiais
        </label>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar categoria..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Tree View */}
      <ScrollArea className="h-64 border rounded">
        {isLoading ? (
          <div className="p-4 text-center text-muted-foreground text-sm">
            Carregando categorias...
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {rootTerms.map((term: TaxonomyTerm) => (
              <TaxonomyTreeNode
                key={term.id}
                term={term}
                nichoId={nichoId}
                selected={selectedTerms}
                expanded={expandedTerms}
                requireLeafOnly={requireLeafOnly}
                onToggle={handleToggleTerm}
                onExpand={handleExpandTerm}
              />
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Selected terms display */}
      {selectedTerms.size > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {Array.from(selectedTerms).map((termId) => (
            <SelectedTermBadge
              key={termId}
              termId={termId}
              nichoId={nichoId}
              onRemove={() => {
                const newSelected = new Set(selectedTerms);
                newSelected.delete(termId);
                setSelectedTerms(newSelected);
                onSelect(allowMultiple ? Array.from(newSelected) : Array.from(newSelected)[0]);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================
// Recursive Tree Node Component
// ============================================

interface TaxonomyTreeNodeProps {
  term: TaxonomyTerm;
  nichoId: string;
  selected: Set<string>;
  expanded: Set<string>;
  requireLeafOnly: boolean;
  onToggle: (termId: string) => void;
  onExpand: (termId: string) => void;
}

const TaxonomyTreeNode: React.FC<TaxonomyTreeNodeProps> = ({
  term,
  nichoId,
  selected,
  expanded,
  requireLeafOnly,
  onToggle,
  onExpand
}) => {
  // Fetch children when expanded
  const { data: children = [] } = useQuery({
    queryKey: ['taxonomy-terms', nichoId, term.id],
    queryFn: async () => {
      const res = await fetch(
        `/api/v1/niches/${nichoId}/terms?parentId=${term.id}`,
        {
          headers: { 'X-Company-ID': localStorage.getItem('companyId') || '' }
        }
      );
      return res.json().then((r) => r.data);
    },
    enabled: expanded.has(term.id) && term.childrenCount > 0
  });

  const isExpanded = expanded.has(term.id);
  const isSelected = selected.has(term.id);
  const canSelect = !requireLeafOnly || term.isLeaf;

  return (
    <div className="select-none">
      <div
        className={cn(
          'flex items-center gap-2 p-2 rounded hover:bg-muted/50 cursor-pointer',
          isSelected && 'bg-primary/10 border-l-2 border-primary'
        )}
      >
        {/* Expand toggle */}
        {term.childrenCount > 0 ? (
          <button
            onClick={() => onExpand(term.id)}
            className="p-0 hover:bg-muted rounded"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        ) : (
          <div className="w-5" />
        )}

        {/* Checkbox */}
        {canSelect && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggle(term.id)}
            className="w-4 h-4 cursor-pointer"
          />
        )}

        {/* Label */}
        <span className={cn('flex-1 text-sm', !canSelect && 'text-muted-foreground/50')}>
          {term.name}
        </span>

        {/* Leaf indicator */}
        {term.isLeaf && (
          <span className="text-[10px] text-green-600 font-bold uppercase">
            Material
          </span>
        )}
      </div>

      {/* Render children recursively */}
      {isExpanded && children.length > 0 && (
        <div className="ml-4 space-y-1 border-l border-muted ml-2 pl-2">
          {children.map((child: TaxonomyTerm) => (
            <TaxonomyTreeNode
              key={child.id}
              term={child}
              nichoId={nichoId}
              selected={selected}
              expanded={expanded}
              requireLeafOnly={requireLeafOnly}
              onToggle={onToggle}
              onExpand={onExpand}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================
// Cascading Dropdowns Version
// ============================================

interface TaxonomyCascadeProps {
  nichoId: string;
  selected: Set<string>;
  requireLeafOnly: boolean;
  onSelect: (termId: string) => void;
}

const TaxonomyCascade: React.FC<TaxonomyCascadeProps> = ({
  nichoId,
  selected,
  requireLeafOnly,
  onSelect
}) => {
  const [levels, setLevels] = useState<string[]>(['root']);
  const [selectedPerLevel, setSelectedPerLevel] = useState<Record<string, string>>({});

  const { data: currentLevelTerms = [] } = useQuery({
    queryKey: ['cascade', nichoId, selectedPerLevel],
    queryFn: async () => {
      const parentId = levels[levels.length - 1] === 'root'
        ? null
        : selectedPerLevel[levels[levels.length - 1]];

      const res = await fetch(
        `/api/v1/niches/${nichoId}/terms?parentId=${parentId || 'null'}`,
        {
          headers: { 'X-Company-ID': localStorage.getItem('companyId') || '' }
        }
      );
      return res.json().then((r) => r.data);
    }
  });

  return (
    <div className="space-y-3">
      {currentLevelTerms.map((term: TaxonomyTerm) => (
        <button
          key={term.id}
          onClick={() => {
            setSelectedPerLevel(p => ({ ...p, [levels[levels.length - 1]]: term.id }));
            if (term.isLeaf || !requireLeafOnly) {
              onSelect(term.id);
            }
            if (term.childrenCount > 0) {
              setLevels([...levels, term.id]);
            }
          }}
          className={cn(
            'w-full px-4 py-2 text-left rounded border transition-all',
            selected.has(term.id)
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background border-border hover:border-primary'
          )}
        >
          <div className="flex items-center justify-between">
            <span>{term.name}</span>
            {term.childrenCount > 0 && <ChevronRight className="h-4 w-4" />}
            {selected.has(term.id) && <Check className="h-4 w-4" />}
          </div>
        </button>
      ))}
    </div>
  );
};

// ============================================
// Selected Term Badge
// ============================================

interface SelectedTermBadgeProps {
  termId: string;
  nichoId: string;
  onRemove: () => void;
}

const SelectedTermBadge: React.FC<SelectedTermBadgeProps> = ({
  termId,
  nichoId,
  onRemove
}) => {
  const { data: term } = useQuery({
    queryKey: ['taxonomy-term', nichoId, termId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/niches/${nichoId}/terms/${termId}`);
      return res.json().then((r) => r);
    }
  });

  return (
    <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm border border-primary/20">
      <span className="font-medium">{term?.name}</span>
      <button
        onClick={onRemove}
        className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
      >
        <span className="text-base">×</span>
      </button>
    </div>
  );
};
```

---

## 🔄 Component 2: DynamicAttributesForm

Renders form fields dynamically based on ProductAttribute schema.

```tsx
// src/modules/operacional/catalogo/comum/components/DynamicAttributesForm.tsx

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Label } from '@/core/ui/library/label';
import { Input } from '@/core/ui/library/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/core/ui/library/select';
import { ValidationErrorMessage } from '@/core/ui/components/ValidationErrorMessage';

interface ProductAttribute {
  id: string;
  name: string;
  slug: string;
  type: 'select' | 'text' | 'number' | 'multiselect' | 'date';
  isRequired: boolean;
  options?: Array<{ label: string; value: string }>;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
  position: number;
}

interface DynamicAttributesFormProps {
  nichoId: string;
  values: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
  errors?: Record<string, string>;
}

export const DynamicAttributesForm: React.FC<DynamicAttributesFormProps> = ({
  nichoId,
  values,
  onChange,
  errors = {}
}) => {
  // Fetch attributes for nicho
  const { data: attributes = [], isLoading } = useQuery({
    queryKey: ['product-attributes', nichoId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/niches/${nichoId}/attributes`);
      return res.json();
    }
  });

  // Sort by position
  const sortedAttributes = useMemo(() => {
    return [...attributes].sort((a, b) => a.position - b.position);
  }, [attributes]);

  if (isLoading) return <div className="text-muted-foreground text-sm">Carregando atributos...</div>;

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-sm uppercase tracking-widest text-muted-foreground">
        Atributos do Produto
      </h3>

      {sortedAttributes.map((attr: ProductAttribute) => (
        <DynamicFormField
          key={attr.id}
          attribute={attr}
          value={values[attr.slug] || ''}
          onChange={(value) =>
            onChange({ ...values, [attr.slug]: value })
          }
          error={errors[attr.slug]}
        />
      ))}
    </div>
  );
};

// ============================================
// Dynamic Form Field (switches based on type)
// ============================================

interface DynamicFormFieldProps {
  attribute: ProductAttribute;
  value: any;
  onChange: (value: any) => void;
  error?: string;
}

const DynamicFormField: React.FC<DynamicFormFieldProps> = ({
  attribute,
  value,
  onChange,
  error
}) => {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-bold">
        {attribute.name}
        {attribute.isRequired && <span className="text-red-500 ml-1">*</span>}
      </Label>

      {attribute.type === 'select' && (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger>
            <SelectValue placeholder={`Selecione ${attribute.name.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {attribute.options?.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {attribute.type === 'text' && (
        <Input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Digite ${attribute.name.toLowerCase()}`}
        />
      )}

      {attribute.type === 'number' && (
        <Input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min={attribute.validation?.min}
          max={attribute.validation?.max}
          placeholder={`Digite ${attribute.name.toLowerCase()}`}
        />
      )}

      {attribute.type === 'multiselect' && (
        <div className="space-y-2">
          {attribute.options?.map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Array.isArray(value) && value.includes(opt.value)}
                onChange={(e) => {
                  const arr = Array.isArray(value) ? value : [];
                  if (e.target.checked) {
                    onChange([...arr, opt.value]);
                  } else {
                    onChange(arr.filter((v) => v !== opt.value));
                  }
                }}
              />
              <span className="text-sm">{opt.label}</span>
            </label>
          ))}
        </div>
      )}

      {attribute.type === 'date' && (
        <Input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {error && <ValidationErrorMessage message={error} />}
    </div>
  );
};
```

---

## 📦 Component 3: ProductVariationsManager

Manage product variations with dynamic attributes.

```tsx
// src/modules/operacional/catalogo/comum/components/ProductVariationsManager.tsx

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Card } from '@/core/ui/library/card';
import { Trash2, Plus } from 'lucide-react';

interface ProductVariation {
  id: string;
  attributes: Record<string, any>;
  costPrice: number;
  salePrice: number;
  stockQty: number;
}

interface ProductVariationsManagerProps {
  productId: string;
  nichoId: string;
  variations: ProductVariation[];
  onVariationsChange: (variations: ProductVariation[]) => void;
}

export const ProductVariationsManager: React.FC<ProductVariationsManagerProps> = ({
  productId,
  nichoId,
  variations,
  onVariationsChange
}) => {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newVariation, setNewVariation] = useState<Partial<ProductVariation>>({
    attributes: {},
    costPrice: 0,
    salePrice: 0,
    stockQty: 0
  });

  const createVariation = useMutation({
    mutationFn: async (variation: Partial<ProductVariation>) => {
      const res = await fetch(`/api/v1/products/${productId}/variations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Company-ID': localStorage.getItem('companyId') || ''
        },
        body: JSON.stringify(variation)
      });
      return res.json();
    },
    onSuccess: (data) => {
      onVariationsChange([...variations, data]);
      setNewVariation({ attributes: {}, costPrice: 0, salePrice: 0, stockQty: 0 });
      setIsAddingNew(false);
    }
  });

  const deleteVariation = useMutation({
    mutationFn: async (variationId: string) => {
      await fetch(`/api/v1/products/${productId}/variations/${variationId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      onVariationsChange(variations.filter((v) => v.id !== newVariation.id));
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm uppercase">Variações</h3>
        <Button
          size="sm"
          onClick={() => setIsAddingNew(!isAddingNew)}
          className="gap-2"
        >
          <Plus className="h-4 w-4" /> Nova Variação
        </Button>
      </div>

      {/* New variation form */}
      {isAddingNew && (
        <Card className="p-4 bg-muted/20 border-dashed">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">Custo (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={newVariation.costPrice || ''}
                  onChange={(e) =>
                    setNewVariation({
                      ...newVariation,
                      costPrice: parseFloat(e.target.value)
                    })
                  }
                />
              </div>
              <div>
                <Label className="text-xs font-bold">Venda (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={newVariation.salePrice || ''}
                  onChange={(e) =>
                    setNewVariation({
                      ...newVariation,
                      salePrice: parseFloat(e.target.value)
                    })
                  }
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold">Qtd em Estoque</Label>
              <Input
                type="number"
                value={newVariation.stockQty || ''}
                onChange={(e) =>
                  setNewVariation({
                    ...newVariation,
                    stockQty: parseInt(e.target.value)
                  })
                }
              />
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => createVariation.mutate(newVariation)}
                disabled={createVariation.isPending}
              >
                Criar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsAddingNew(false)}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Variations list */}
      <div className="space-y-2">
        {variations.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground text-sm">
            Nenhuma variação criada
          </div>
        ) : (
          variations.map((variation) => (
            <div
              key={variation.id}
              className="flex items-center justify-between p-3 bg-background border rounded-lg hover:bg-muted/50"
            >
              <div className="flex-1">
                <div className="font-bold text-sm">
                  {Object.entries(variation.attributes)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' | ')}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Custo: R$ {variation.costPrice.toFixed(2)} | Venda: R${' '}
                  {variation.salePrice.toFixed(2)} | Estoque: {variation.stockQty}
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteVariation.mutate(variation.id)}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
```

---

## 🚀 Usage Example

```tsx
// src/modules/operacional/catalogo/nicho/madereira/pages/CatalogForm.tsx

import { TaxonomySelector } from '@/modules/operacional/catalogo/comum/components/TaxonomySelector';
import { DynamicAttributesForm } from '@/modules/operacional/catalogo/comum/components/DynamicAttributesForm';
import { ProductVariationsManager } from '@/modules/operacional/catalogo/comum/components/ProductVariationsManager';

export const CatalogForm = () => {
  const [taxonomyTermIds, setTaxonomyTermIds] = useState<string[]>([]);
  const [attributes, setAttributes] = useState<Record<string, any>>({});

  return (
    <div className="space-y-6">
      {/* Taxonomy Selection */}
      <TaxonomySelector
        nichoId="nicho_wood"
        allowMultiple={true}
        requireLeafOnly={false}
        onSelect={setTaxonomyTermIds}
        displayMode="tree"
      />

      {/* Dynamic Attributes */}
      <DynamicAttributesForm
        nichoId="nicho_wood"
        values={attributes}
        onChange={setAttributes}
      />

      {/* Variations */}
      <ProductVariationsManager
        productId="prod_123"
        nichoId="nicho_wood"
        variations={variations}
        onVariationsChange={setVariations}
      />
    </div>
  );
};
```

---

## 🧪 Testing Checklist

- [ ] TaxonomySelector renders tree correctly
- [ ] Recursive tree nodes expand/collapse
- [ ] Multiple selection works
- [ ] Leaf-only selection enforced
- [ ] DynamicAttributesForm renders all types (select, text, number, etc)
- [ ] Validation errors display correctly
- [ ] ProductVariationsManager creates/deletes variations
- [ ] Cascade view works as alternative to tree
- [ ] Search filters terms correctly

---

**Ready for React implementation!** 🚀

— Aria, arquitetando o futuro 🏗️
