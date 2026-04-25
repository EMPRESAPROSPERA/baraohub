
import React, { useEffect } from 'react';
import { WoodQuotationCustomerStep } from "../WoodQuotationCustomerStep";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useCustomers } from "@/modules/comercial/crm/nicho/madereira/hooks/useCustomers";

export function WoodCustomerStepAdapter({ data, onUpdate }: unknown) {
  const { data: companyData } = useCompanyScope();
  const effectiveCompanyId = data?.hub_company_id || companyData?.companyId || '';
  const { data: customers = [] } = useCustomers(effectiveCompanyId);

  const handleSelect = (customerId: string) => {
      const customer = customers.find(c => c.id === customerId);
      if (customer) {
          onUpdate(customer);
      } else {
          onUpdate({ id: customerId });
      }
  };

  return (
    <WoodQuotationCustomerStep
        selectedCustomerId={data?.customer?.id}
        onSelectCustomer={handleSelect}
        userCompany={effectiveCompanyId}
    />
  );
}
