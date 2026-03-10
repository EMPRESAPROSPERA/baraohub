import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { JwtPayload } from '@/common/types/jwt-payload.type';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CreateCustomerDto,
    user: JwtPayload | undefined,
    companyId?: string,
  ) {
    const targetCompanyId =
      companyId || (user?.user_metadata?.company_id as string | undefined) || undefined;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    return this.prisma.customers.create({
      data: {
        name: dto.name,
        document: dto.document,
        phone: dto.phone,
        email: dto.email,
        customer_type: dto.customer_type || 'PF',
        zip_code: dto.zip_code,
        street_name: dto.street_name,
        number: dto.number,
        neighborhood: dto.neighborhood,
        city: dto.city,
        state: dto.state,
        complement: dto.complement,
        is_active: dto.is_active !== undefined ? dto.is_active : true,
        hub_company_id: targetCompanyId,
        company_id: targetCompanyId, // Supporting both legacy and new multi-tenancy
      },
    });
  }

  async findAll(query: Record<string, unknown>, user?: JwtPayload) {
    interface QueryParams {
      companyId?: string;
      page?: number | string;
      pageSize?: number | string;
      search?: string;
    }

    const { companyId, page = 1, pageSize = 20, search } = query as QueryParams;
    this.logger.log(`Buscando clientes no backend...`, {
      companyId,
      page,
      pageSize,
      search,
      userId: user?.userId,
    });

    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    // Multi-Tenancy Enforcement
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      // In production, we should probably return empty or throw unauthorized
      this.logger.warn(`Attempt to query customers without companyId`, {
        userId: user?.userId,
      });
    }

    const where: Prisma.customersWhereInput = {
      ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive' as Prisma.QueryMode,
                },
              },
              {
                document: {
                  contains: search,
                  mode: 'insensitive' as Prisma.QueryMode,
                },
              },
              {
                email: {
                  contains: search,
                  mode: 'insensitive' as Prisma.QueryMode,
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.customers.findMany({
        skip,
        take,
        where,
        orderBy: {
          created_at: 'desc',
        },
      }),
      this.prisma.customers.count({ where }),
    ]);

    // Simple Mapping (Entity is already flat)
    const formattedItems = items.map((item) => ({
      id: item.id,
      name: item.name,
      document: item.document,
      phone: item.phone,
      email: item.email,
      address: item.address,
      city: item.city,
      customer_type: item.customer_type,
      hub_company_id: item.hub_company_id,
      // Full address composition if needed later
      full_address: `${item.street_name || ''}, ${item.number || ''} - ${item.neighborhood || ''}, ${item.city || ''}`,
    }));

    this.logger.log(`Encontrados ${items.length} clientes de ${total} totais.`);
    return { items: formattedItems, total };
  }

  findOne(id: string, user: JwtPayload | undefined, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    return this.prisma.customers.findFirst({
      where: {
        id,
        ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      },
    });
  }

  async update(
    id: string,
    dto: UpdateCustomerDto,
    user: JwtPayload | undefined,
    companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    // Verify ownership before update
    const existing = await this.prisma.customers.findFirst({
      where: {
        id,
        ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      },
    });

    if (!existing) {
      throw new UnauthorizedException('Customer not found or access denied');
    }

    return this.prisma.customers.update({
      where: { id },
      data: {
        name: dto.name,
        document: dto.document,
        phone: dto.phone,
        email: dto.email,
        customer_type: dto.customer_type,
        zip_code: dto.zip_code,
        street_name: dto.street_name,
        number: dto.number,
        neighborhood: dto.neighborhood,
        city: dto.city,
        state: dto.state,
        complement: dto.complement,
        is_active: dto.is_active,
        updated_at: new Date(),
      },
    });
  }

  async remove(id: string, user: JwtPayload | undefined, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    // Verify ownership before delete
    const existing = await this.prisma.customers.findFirst({
      where: {
        id,
        ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      },
    });

    if (!existing) {
      throw new UnauthorizedException('Customer not found or access denied');
    }

    return this.prisma.customers.update({
      where: { id },
      data: { is_active: false }, // Soft delete preferred
    });
  }
}
