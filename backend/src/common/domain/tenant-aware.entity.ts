
export interface TenantAwareEntityProps {
  hub_company_id: string;
}

export abstract class TenantAwareEntity {
  hub_company_id: string;

  constructor(props: TenantAwareEntityProps) {
    if (!props.hub_company_id) {
      throw new Error('TenantAwareEntity: hub_company_id is required');
    }
    this.hub_company_id = props.hub_company_id;
  }
}
