import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';

@Injectable()
export class CompaniesService {
  private readonly logger = new Logger(CompaniesService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  async lookup(ids: string[]) {
    try {
      // Query the view or table that contains company info
      // According to frontend components, it expects id, legal_name, and trade_name.
      const { data, error } = await this.supabaseService.client
        .from('vw_core_hub_companies')
        .select('id, legal_name, trade_name')
        .in('id', ids);

      if (error) {
        this.logger.error('Failed to lookup companies:', error);
        throw new InternalServerErrorException('Failed to fetch companies');
      }

      return data || [];
    } catch (error) {
      this.logger.error('Error in companies lookup:', error);
      throw new InternalServerErrorException('Failed to lookup companies: ' + error?.message);
    }
  }
}
