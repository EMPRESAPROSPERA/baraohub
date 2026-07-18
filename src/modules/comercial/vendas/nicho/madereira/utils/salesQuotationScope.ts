type CompanyScopeOption = {
  id: string;
  code?: string | null;
};

export const resolveSalesQuotationCompanyId = (
  activeCompanyCode: string | undefined,
  companies: CompanyScopeOption[] | undefined,
  scopedCompanyId: string | undefined,
) => {
  if (!companies) return scopedCompanyId;

  const companyByCode = companies?.find(
    (company) => (company.code || '').toUpperCase() === activeCompanyCode,
  );

  return companyByCode?.id;
};

type SalesQuotationDialogScope = {
  isOpen: boolean;
  isFurniture: boolean;
  resolvedCompanyId?: string;
  scopedCompanyId?: string;
};

export const shouldOpenSalesQuotationDialog = ({
  isOpen,
  isFurniture,
  resolvedCompanyId,
  scopedCompanyId,
}: SalesQuotationDialogScope) => {
  if (!isOpen) return false;
  if (isFurniture) return Boolean(resolvedCompanyId);

  const legacyScopeMismatch = Boolean(
    scopedCompanyId
    && resolvedCompanyId
    && scopedCompanyId !== resolvedCompanyId,
  );

  return !legacyScopeMismatch;
};
