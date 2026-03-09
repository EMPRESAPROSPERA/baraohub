import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateProposalDto,
  CreateProposalItemDto,
} from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { QuoteStatus } from './enums/quote-status.enum';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProposalDto, user: unknown, companyId?: string) {
    const targetCompanyId = String(
      companyId || (user as Record<string, unknown>)?.user_metadata?.company_id || '',
    );

    if (!targetCompanyId && (user as Record<string, unknown>)?.role !== 'service_role') {
      throw new Error('Company ID is required');
    }

    this.logger.log('Criando novo orçamento via Transação...', {
      targetCompanyId,
      type: dto.quote_type,
    });

    return this.prisma.$transaction(async (tx) => {
      // 1. Insert Proposal via View using queryRaw (triggers will handle routing)
      // RLS: filtrado por hub_company_id do JWT
      const result: unknown[] = await tx.$queryRaw`
        INSERT INTO public.vw_mod_crm_proposals (
          customer_id, 
          hub_company_id, 
          company_id,
          status, 
          total, 
          gross_amount,
          discount_amount,
          notes, 
          quote_type, 
          payment_terms,
          payment_method_id,
          customer_name,
          customer_phone,
          customer_email,
          document_number,
          valid_until,
          delivery_forecast,
          salesperson_id
        ) VALUES (
          ${dto.customer_id}::uuid, 
          ${targetCompanyId}::uuid, 
          ${targetCompanyId}::uuid,
          ${dto.status || 'draft'}, 
          ${dto.total || 0}, 
          ${dto.gross_amount || dto.total || 0},
          ${dto.discount_amount || 0},
          ${dto.notes}, 
          ${dto.quote_type || 'furniture'}, 
          ${dto.payment_terms},
          ${dto.payment_method_id}::uuid,
          ${dto.customer_name},
          ${dto.customer_phone},
          ${dto.customer_email},
          ${dto.document_number},
          ${dto.valid_until ? new Date(dto.valid_until) : null},
          ${dto.delivery_forecast ? new Date(dto.delivery_forecast) : null},
          ${dto.salesperson_id}::uuid
        ) RETURNING id;
      `;

      const proposalId = (result[0] as Record<string, unknown>).id;

      // 2. Create Items if provided
      if (dto.items && dto.items.length > 0) {
        for (const item of dto.items) {
          await tx.$executeRaw`
            INSERT INTO public.vw_mod_crm_quote_items (
              quote_id,
              product_id,
              product_name,
              product_code,
              quantity,
              unit_price,
              total_price,
              unit,
              description,
              dof_lote_id,
              calc_snapshot
            ) VALUES (
              ${proposalId}::uuid,
              ${item.product_id || null}::uuid,
              ${item.product_name || null},
              ${item.product_code || null},
              ${item.quantity || 1},
              ${item.unit_price || 0},
              ${item.total_price || Number(item.quantity || 1) * Number(item.unit_price || 0)},
              ${item.unit || 'UN'},
              ${item.description || null},
              ${item.dof_lote_id || null}::uuid,
              ${JSON.stringify({
                width: item.width || null,
                height: item.height || null,
                length: item.length || null,
                essence: item.essence || null,
                caliber: item.caliber || null,
                category_name: item.category_name || null,
              })}::jsonb
            )
          `;
        }
      }

      // Return the complete object
      const proposals: unknown[] = await tx.$queryRaw`
        SELECT * FROM public.vw_mod_crm_proposals WHERE id = ${proposalId}::uuid
      `;
      const proposal = proposals[0] as Record<string, unknown>;

      const items: unknown[] = await tx.$queryRaw`
        SELECT * FROM public.vw_mod_crm_quote_items WHERE quote_id = ${proposalId}::uuid
      `;

      return {
        ...proposal,
        quote_items: items,
        orcamento_itens: items,
      };
    });
  }

  async findAll(query: Record<string, unknown>, user?: unknown) {
    const { companyId, page = 1, pageSize = 20, search, type } = query;
    const skip = (Number(page) - 1) * Number(Number(pageSize));
    const take = Number(pageSize);
    const normalizedType = type ? String(type) : null;

    const targetCompanyId = String(
      companyId || (user as Record<string, unknown>)?.user_metadata?.company_id || '',
    );

    if (!targetCompanyId && (user as Record<string, unknown>)?.role !== 'service_role') {
      throw new Error('Company ID is required');
    }

    this.logger.log('Buscando orçamentos via backend...', {
      targetCompanyId,
      page,
      pageSize,
      search,
      type,
    });

    try {
      const searchPattern = search ? `%${search}%` : null;

      // RLS: filtrado por hub_company_id do JWT
      const counts: unknown[] = await this.prisma.$queryRaw`
            SELECT COUNT(*)::int as count
            FROM public.vw_mod_crm_proposals
            WHERE hub_company_id = ${targetCompanyId}::uuid
            AND (${normalizedType}::text IS NULL OR quote_type = ${normalizedType}::text)
            AND (${searchPattern}::text IS NULL OR customer_name ILIKE ${searchPattern}::text OR document_number ILIKE ${searchPattern}::text)
        `;
      const countsData = counts[0] as Record<string, unknown>;
      const total = countsData?.count || 0;

      // RLS: filtrado por hub_company_id do JWT
      const items: unknown[] = await this.prisma.$queryRaw`
            SELECT *
            FROM public.vw_mod_crm_proposals
            WHERE hub_company_id = ${targetCompanyId}::uuid
            AND (${normalizedType}::text IS NULL OR quote_type = ${normalizedType}::text)
            AND (${searchPattern}::text IS NULL OR customer_name ILIKE ${searchPattern}::text OR document_number ILIKE ${searchPattern}::text)
            ORDER BY created_at DESC
            LIMIT ${take} OFFSET ${skip}
        `;

      if (items.length === 0) {
        return { items: [], total: 0 };
      }

      const quoteIds = items.map((q) => {
        const qData = q as Record<string, unknown>;
        return qData.id;
      });

      const allItems: unknown[] = await this.prisma.$queryRaw`
            SELECT * FROM public.vw_mod_crm_quote_items
            WHERE quote_id = ANY(${quoteIds}::uuid[])
        `;

      const itemsMap = allItems.reduce(
        (acc, item) => {
          const itemData = item as Record<string, unknown>;
          const qId = itemData.quote_id;
          if (!acc[qId]) acc[qId] = [];
          acc[qId].push(itemData);
          return acc;
        },
        {} as Record<string, unknown[]>,
      );

      const formattedItems = items.map((item) => {
        const itemData = item as Record<string, unknown>;
        return {
          ...itemData,
          number:
            itemData.document_number ||
            `ORC-${new Date(itemData.created_at).getFullYear()}-${itemData.id.slice(0, 4).toUpperCase()}`,
          customer_name: itemData.customer_name || 'Cliente (Não identificado)',
          quote_items: itemsMap[itemData.id] || [],
          subtotal: Number(itemData.gross_amount || itemData.total || 0),
          total: Number(itemData.total || 0),
          discount: Number(itemData.discount_amount || 0),
          status: itemData.status || 'draft',
          created_at: itemData.created_at || new Date().toISOString(),
        };
      });

      return { items: formattedItems, total };
    } catch (e) {
      this.logger.error('Erro no findAll de orçamentos:', e);
      throw e;
    }
  }

  async findOne(
    id: string,
    user: unknown,
    companyId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const targetCompanyId = String(
      companyId || (user as Record<string, unknown>)?.user_metadata?.company_id || '',
    );

    // RLS: filtrado por hub_company_id do JWT
    const proposals: unknown[] = await client.$queryRaw`
      SELECT * FROM public.vw_mod_crm_proposals
      WHERE id = ${id}::uuid
      AND hub_company_id = ${targetCompanyId}::uuid
    `;

    if (proposals.length === 0) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    const proposal = proposals[0] as Record<string, unknown>;

    const items: unknown[] = await client.$queryRaw`
      SELECT * FROM public.vw_mod_crm_quote_items
      WHERE quote_id = ${id}::uuid
    `;

    return {
      ...proposal,
      number: proposal.document_number,
      quote_items: items,
      orcamento_itens: items,
    };
  }

  async update(
    id: string,
    dto: UpdateProposalDto,
    user: unknown,
    companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || (user as Record<string, unknown>)?.user_metadata?.company_id || '',
    );

    return this.prisma.$transaction(async (tx) => {
      // 0. Validate status transition if status is being changed
      if (dto.status !== undefined) {
        const current = await this.findOne(id, user, targetCompanyId);
        const currentStatus = current?.status;
        const validTransitions: Record<string, string[]> = {
          draft: ['sent', 'cancelled', 'draft'], // Allow self-transition for drafts since DTO defaults to draft
          sent: ['accepted', 'cancelled'],
          accepted: ['completed', 'cancelled'],
          completed: [],
          cancelled: [],
        };
        const allowed = validTransitions[currentStatus] || [];
        if (!allowed.includes(dto.status)) {
          throw new ConflictException(
            `Invalid status transition: ${currentStatus} → ${dto.status}. Allowed: ${allowed.join(', ') || 'none'}`,
          );
        }
      }

      // 1. Update Proposal (only fields provided) using Prisma.sql to avoid injection
      const updateFields: Prisma.Sql[] = [];

      if (dto.customer_id !== undefined) updateFields.push(dto.customer_id ? Prisma.sql`customer_id = ${dto.customer_id}::uuid` : Prisma.sql`customer_id = NULL`);
      if (dto.status !== undefined) updateFields.push(dto.status ? Prisma.sql`status = ${dto.status}` : Prisma.sql`status = NULL`);
      if (dto.notes !== undefined) updateFields.push(dto.notes ? Prisma.sql`notes = ${dto.notes}` : Prisma.sql`notes = NULL`);
      if (dto.total !== undefined) updateFields.push(dto.total !== null ? Prisma.sql`total = ${dto.total}` : Prisma.sql`total = NULL`);
      if (dto.gross_amount !== undefined) updateFields.push(dto.gross_amount !== null ? Prisma.sql`gross_amount = ${dto.gross_amount}` : Prisma.sql`gross_amount = NULL`);
      if (dto.discount_amount !== undefined) updateFields.push(dto.discount_amount !== null ? Prisma.sql`discount_amount = ${dto.discount_amount}` : Prisma.sql`discount_amount = NULL`);
      if (dto.payment_terms !== undefined) updateFields.push(dto.payment_terms ? Prisma.sql`payment_terms = ${dto.payment_terms}` : Prisma.sql`payment_terms = NULL`);
      if (dto.payment_method_id !== undefined) updateFields.push(dto.payment_method_id ? Prisma.sql`payment_method_id = ${dto.payment_method_id}::uuid` : Prisma.sql`payment_method_id = NULL`);
      if (dto.customer_name !== undefined) updateFields.push(dto.customer_name ? Prisma.sql`customer_name = ${dto.customer_name}` : Prisma.sql`customer_name = NULL`);
      if (dto.customer_phone !== undefined) updateFields.push(dto.customer_phone ? Prisma.sql`customer_phone = ${dto.customer_phone}` : Prisma.sql`customer_phone = NULL`);
      if (dto.customer_email !== undefined) updateFields.push(dto.customer_email ? Prisma.sql`customer_email = ${dto.customer_email}` : Prisma.sql`customer_email = NULL`);
      if (dto.valid_until !== undefined) updateFields.push(dto.valid_until ? Prisma.sql`valid_until = ${new Date(dto.valid_until)}::timestamptz` : Prisma.sql`valid_until = NULL`);
      if (dto.delivery_forecast !== undefined) updateFields.push(dto.delivery_forecast ? Prisma.sql`delivery_forecast = ${new Date(dto.delivery_forecast)}::timestamptz` : Prisma.sql`delivery_forecast = NULL`);
      if (dto.salesperson_id !== undefined) updateFields.push(dto.salesperson_id ? Prisma.sql`salesperson_id = ${dto.salesperson_id}::uuid` : Prisma.sql`salesperson_id = NULL`);

      if (updateFields.length > 0) {
        const query = Prisma.sql`
          UPDATE public.vw_mod_crm_proposals
          SET ${Prisma.join(updateFields, ', ')}
          WHERE id = ${id}::uuid
          AND hub_company_id = ${targetCompanyId}::uuid
        `;
        await tx.$executeRaw(query);
      }

      // 2. Sync Items (Delete and Insert)
      if (dto.items) {
        await tx.$executeRaw`
          DELETE FROM public.vw_mod_crm_quote_items
          WHERE quote_id = ${id}::uuid
        `;

        if (dto.items.length > 0) {
          for (const item of dto.items) {
            await tx.$executeRaw`
              INSERT INTO public.vw_mod_crm_quote_items (
                quote_id,
                product_id,
                product_name,
                product_code,
                quantity,
                unit_price,
                total_price,
                unit,
                description,
                dof_lote_id,
                calc_snapshot
              ) VALUES (
                ${id}::uuid,
                ${item.product_id || null}::uuid,
                ${item.product_name || null},
                ${item.product_code || null},
                ${item.quantity || 1},
                ${item.unit_price || 0},
                ${item.total_price || Number(item.quantity || 1) * Number(item.unit_price || 0)},
                ${item.unit || 'UN'},
                ${item.description || null},
                ${item.dof_lote_id || null}::uuid,
                ${JSON.stringify({
                  width: item.width || null,
                  height: item.height || null,
                  length: item.length || null,
                  essence: item.essence || null,
                  caliber: item.caliber || null,
                  category_name: item.category_name || null,
                })}::jsonb
              )
            `;
          }
        }
      }

      return this.findOne(id, user, targetCompanyId, tx);
    });
  }

  async remove(id: string, user: unknown, companyId?: string) {
    const targetCompanyId = String(
      companyId || (user as Record<string, unknown>)?.user_metadata?.company_id || '',
    );

    // 1. Check status before delete
    const proposal = await this.prisma.$queryRaw`
      SELECT status FROM public.vw_mod_crm_proposals 
      WHERE id = ${id}::uuid AND hub_company_id = ${targetCompanyId}::uuid
    `;

    if (!proposal || (proposal as Record<string, unknown>[]).length === 0) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    const status = (proposal as Record<string, unknown>).status;
    if (status === QuoteStatus.ACCEPTED || status === 'IN_PAYMENT') {
      throw new ConflictException(
        `Não é possível excluir um orçamento com status ${status}`,
      );
    }

    // 2. Perform delete
    const result = await this.prisma.$executeRaw`
      DELETE FROM public.vw_mod_crm_proposals
      WHERE id = ${id}::uuid
      AND hub_company_id = ${targetCompanyId}::uuid
    `;

    return { success: result > 0 };
  }
}
