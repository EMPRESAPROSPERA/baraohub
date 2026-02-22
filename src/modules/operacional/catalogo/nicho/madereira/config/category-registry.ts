import React from 'react';
import { CatalogForm } from '../components/CatalogForm';

// Assuming CatalogFormProps will be expanded or imported from CatalogForm
// Currently extracting it from the component or defining a base version if needed.
// For now, importing directly from CatalogForm if it exports it, or we define it:
import type { CatalogFormProps } from '../components/CatalogForm';

export type ProductType = 'WOOD' | 'FURNITURE' | 'MATERIAL' | 'GENERAL';

export interface CategoryTypeConfig {
  formComponent: React.ComponentType<CatalogFormProps>;
  defaultValues: Partial<Record<string, string | number | boolean>>;
  requiredFields: readonly string[];
  visibleTabs: readonly string[];
  visibleFields?: readonly string[];
}

export const CATEGORY_TYPE_REGISTRY: Record<ProductType, CategoryTypeConfig> = {
  WOOD: {
    formComponent: CatalogForm,
    defaultValues: {
      is_wood: true
    },
    requiredFields: ['name', 'base_material_id'],
    visibleTabs: ['geral', 'variacoes', 'fiscal'],
    visibleFields: ['base_material_id']
  },
  FURNITURE: {
    formComponent: CatalogForm,
    defaultValues: {
      is_wood: false
    },
    requiredFields: ['name', 'material'],
    visibleTabs: ['geral', 'dimensoes', 'fiscal'],
    visibleFields: ['material']
  },
  MATERIAL: {
    formComponent: CatalogForm,
    defaultValues: {
      is_wood: false
    },
    requiredFields: ['name', 'material'],
    visibleTabs: ['geral', 'dimensoes', 'fiscal'],
    visibleFields: ['material']
  },
  GENERAL: {
    formComponent: CatalogForm,
    defaultValues: {
      is_wood: false
    },
    requiredFields: ['name'],
    visibleTabs: ['geral', 'dimensoes', 'fiscal'],
    visibleFields: ['base_material_id', 'material']
  }
} as const;
