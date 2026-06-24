export interface DofCatalogProductLike {
  id?: string | null;
  hub_company_id?: string | null;
  name?: string | null;
  sku?: string | null;
  sku_hash?: string | null;
  category_name?: string | null;
  material?: string | null;
  essence_name?: string | null;
  wood_essence?: string | null;
  species_id?: string | null;
  dof_required?: boolean | null;
  is_wood?: boolean | null;
  is_active?: boolean | null;
  status?: string | null;
  width?: number | string | null;
  height?: number | string | null;
  thickness?: number | string | null;
  length?: number | string | null;
}

const PUBLISHED_STATUSES = new Set(['published', 'active', 'ativo', 'aprovado']);

export const normalizeSearchText = (value: unknown) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function isEligibleDofDistributionProduct(
  product: DofCatalogProductLike,
  params: { companyId: string; speciesId?: string | null; speciesName?: string | null }
) {
  const status = normalizeSearchText(product.status);
  const statusAllowsDistribution = !status || PUBLISHED_STATUSES.has(status);
  const hasSpeciesFilter = Boolean(params.speciesId || params.speciesName);
  const matchesSpeciesId = Boolean(params.speciesId && product.species_id === params.speciesId);
  const matchesSpeciesName = Boolean(
    !product.species_id &&
    params.speciesName &&
    buildDofDistributionSearchText(product).includes(normalizeSearchText(params.speciesName))
  );
  const matchesSpecies = !hasSpeciesFilter || matchesSpeciesId || matchesSpeciesName;

  return (
    product.hub_company_id === params.companyId &&
    product.is_active !== false &&
    statusAllowsDistribution &&
    product.is_wood === true &&
    product.dof_required === true &&
    matchesSpecies
  );
}

export function buildDofDistributionSearchText(
  product: DofCatalogProductLike,
  selectedSpeciesName?: string | null
) {
  return normalizeSearchText([
    product.name,
    product.sku,
    product.sku_hash,
    product.category_name,
    product.material,
    product.essence_name,
    product.wood_essence,
    selectedSpeciesName,
    product.width,
    product.height,
    product.thickness,
    product.length,
    `${product.thickness ?? product.height ?? ''}x${product.width ?? ''}`,
    `${product.width ?? ''}x${product.thickness ?? product.height ?? ''}`,
  ].filter(Boolean).join(' '));
}
