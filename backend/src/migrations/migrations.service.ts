import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface MigrationStep {
  name: string;
  sql: string;
  critical: boolean;
}

@Injectable()
export class MigrationsService {
  private readonly logger = new Logger(MigrationsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Execute Story 7.2: Add hub_company_id to product_variations for multi-tenancy
   */
  async executeStory72() {
    this.logger.log(
      '🚀 Iniciando Story 7.2 - Add hub_company_id to product_variations',
    );

    const steps: MigrationStep[] = [
      {
        name: 'PASSO 1: Adicionar coluna hub_company_id (NULLABLE)',
        sql: `ALTER TABLE mod_stock.product_variations ADD COLUMN IF NOT EXISTS hub_company_id UUID;`,
        critical: false,
      },
      {
        name: 'PASSO 2: Popular com dados do produto relacionado',
        sql: `UPDATE mod_stock.product_variations pv
              SET hub_company_id = p.hub_company_id
              FROM mod_stock.catalog_items p
              WHERE pv.product_id = p.id AND pv.hub_company_id IS NULL;`,
        critical: false,
      },
      {
        name: 'PASSO 3: Fazer coluna NOT NULL',
        sql: `ALTER TABLE mod_stock.product_variations ALTER COLUMN hub_company_id SET NOT NULL;`,
        critical: true,
      },
      {
        name: 'PASSO 4: Adicionar Foreign Key constraint',
        sql: `ALTER TABLE mod_stock.product_variations
              ADD CONSTRAINT fk_product_variations_hub_company_id
              FOREIGN KEY (hub_company_id) REFERENCES core.core_hub_companies(id)
              ON DELETE CASCADE;`,
        critical: true,
      },
      {
        name: 'PASSO 5: Criar índice simples',
        sql: `CREATE INDEX IF NOT EXISTS idx_product_variations_hub_company_id
              ON mod_stock.product_variations(hub_company_id);`,
        critical: false,
      },
      {
        name: 'PASSO 6: Criar índice composto',
        sql: `CREATE INDEX IF NOT EXISTS idx_product_variations_product_company
              ON mod_stock.product_variations(product_id, hub_company_id);`,
        critical: false,
      },
      {
        name: 'PASSO 7: Drop RLS Policy (se existir)',
        sql: `DROP POLICY IF EXISTS "product_variations_tenant_isolation" ON mod_stock.product_variations;`,
        critical: false,
      },
      {
        name: 'PASSO 8: Criar RLS Policy para tenant isolation',
        sql: `CREATE POLICY "product_variations_tenant_isolation"
              ON mod_stock.product_variations
              FOR ALL
              USING (
                hub_company_id IN (
                  SELECT hub_company_id
                  FROM core.core_hub_companies
                  WHERE id = (auth.jwt() ->> 'company_id')::uuid
                )
              );`,
        critical: false,
      },
      {
        name: 'PASSO 9: Habilitar RLS',
        sql: `ALTER TABLE mod_stock.product_variations ENABLE ROW LEVEL SECURITY;`,
        critical: false,
      },
    ];

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const stepNum = i + 1;

      try {
        this.logger.log(`⏳ ${step.name}`);

        await this.prisma.$executeRawUnsafe(step.sql);

        this.logger.log(`✅ ${step.name}`);
        successCount++;

        results.push({
          step: stepNum,
          name: step.name,
          success: true,
          error: null,
        });
      } catch (error) {
        const errorMsg = error?.message || String(error);
        this.logger.error(`❌ ${step.name}: ${errorMsg}`);
        errorCount++;

        results.push({
          step: stepNum,
          name: step.name,
          success: false,
          error: errorMsg,
        });

        // Para em erro crítico
        if (step.critical && stepNum <= 4) {
          this.logger.error(`🛑 FALHA CRÍTICA no PASSO ${stepNum}. Abortando.`);
          return {
            success: false,
            message: `Critical error at step ${stepNum}. Migration aborted.`,
            results,
            successCount,
            errorCount,
            timestamp: new Date().toISOString(),
          };
        }
      }
    }

    // Validação final
    this.logger.log('🔍 Executando validação final...');

    try {
      const validation = await this.prisma.$queryRawUnsafe<
        Array<{
          total_records: bigint;
          unique_companies: bigint | null;
          null_records: bigint | null;
        }>
      >(
        `SELECT COUNT(*) as total_records,
                COUNT(DISTINCT hub_company_id) as unique_companies,
                COUNT(CASE WHEN hub_company_id IS NULL THEN 1 END) as null_records
         FROM mod_stock.product_variations;`,
      );

      this.logger.log(`✅ Validação: ${JSON.stringify(validation[0])}`);

      results.push({
        step: 'VALIDATION',
        name: 'Final Validation',
        success: true,
        data: validation[0],
      });
    } catch (error: unknown) {
      this.logger.error(`⚠️ Validation query failed: ${error.message}`);
    }

    const isSuccess = errorCount === 0;

    this.logger.log(
      `📊 RESULTADO: ${successCount} sucessos, ${errorCount} erros`,
    );

    return {
      success: isSuccess,
      message: isSuccess
        ? '✅ Story 7.2 executada com sucesso!'
        : `⚠️ Story 7.2 concluída com ${errorCount} erro(s)`,
      results,
      summary: {
        totalSteps: steps.length,
        successCount,
        errorCount,
        successRate: `${((successCount / steps.length) * 100).toFixed(1)}%`,
      },
      nextSteps: isSuccess
        ? [
            'Atualizar Prisma schema com novo campo hub_company_id',
            'Executar: npx prisma generate',
            'Executar: npm run typecheck',
            'Criar commit com a migração',
          ]
        : [
            'Revisar erros acima',
            'Restaurar do backup se necessário',
            'Tentar novamente',
          ],
      timestamp: new Date().toISOString(),
    };
  }
}
