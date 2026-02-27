
import React, { useEffect } from 'react';
import { WoodQuotationCustomerStep } from "../WoodQuotationCustomerStep";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useCustomers } from "@/modules/comercial/crm/nicho/madereira/hooks/useCustomers";

export function WoodCustomerStepAdapter({ data, onUpdate }: unknown) {
  const { data: companyData } = useCompanyScope();
  const { data: customers = [] } = useCustomers(data.hub_company_id);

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
        selectedCustomerId={data.customer?.id}
        onSelectCustomer={handleSelect}
        userCompany={companyData?.companyId || ''}
    />
  );
}
