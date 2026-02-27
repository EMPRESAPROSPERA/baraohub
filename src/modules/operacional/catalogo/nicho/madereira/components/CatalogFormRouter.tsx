import React from 'react';
import { CatalogForm, CatalogFormProps } from './CatalogForm';
import { useCategoryType } from '../hooks/useCategoryType';
import { CATEGORY_TYPE_REGISTRY, ProductType } from '../config/category-registry';

export type CatalogItem = {
  id?: string;
  name: string;
  categoryIds?: string[];
  is_wood?: boolean;
  base_material_id?: string;
  material?: string;
  [key: string]: unknown;
};

export interface CatalogFormRouterProps {
  data: Partial<CatalogItem> & { categoryIds?: string[] };
  onChange: (field: string, value: unknown) => void;
  onCancel?: () => void;
  title?: string;
  mode: 'create' | 'edit';
  // Props pass-through
  isOpen: boolean;
  onClose: () => void;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
}

function validateRegistryConfig(productType: ProductType): void {
  const config = CATEGORY_TYPE_REGISTRY[productType];
  const validTabs = ['geral', 'variacoes', 'dimensoes', 'fiscal'];

  config.visibleTabs.forEach(tab => {
    if (!validTabs.includes(tab)) {
      console.error(`Invalid tab in ${productType}: ${tab}`);
    }
  });
}

export function CatalogFormRouter({
  data,
  onChange,
  onCancel,
  title,
  mode,
  ...restProps
}: CatalogFormRouterProps): JSX.Element {
  const { productType, config, isDetected } = useCategoryType(
    data.categoryIds || []
  );

  // Validation step (dev environment safety)
  if (process.env.NODE_ENV !== 'production') {
    validateRegistryConfig(productType);
  }

  // Generate a composite title if none is provided
  const computedTitle = title || `${mode === 'create' ? 'Novo' : 'Editar'} ${productType}`;

  const enrichedFormProps: Partial<CatalogFormProps> & unknown = {
    ...restProps,
    editingProduct: data,
    title: computedTitle,
    productType,
    visibleTabs: config.visibleTabs,
    requiredFields: config.requiredFields,
    visibleFields: config.visibleFields,
    defaultValues: { ...config.defaultValues, ...data },
  };

  if (!isDetected && mode === 'create') {
    console.warn(`Category not detected properly, using fallback GENERAL config`);
  }

  return (
    <CatalogForm
      {...enrichedFormProps}
      onCancel={onCancel}
    />
  );
}
