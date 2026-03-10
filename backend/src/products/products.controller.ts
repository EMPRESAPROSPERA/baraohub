import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { PricingAnalysisService } from './services/pricing-analysis.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateVariationDto } from './dto/create-variation.dto';
import {
  PricingAnalysisDto,
  PricingAnalysisResponseDto,
} from './dto/pricing-analysis.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';
import type { JwtPayload } from '@/common/types/jwt-payload.type';

@ApiTags('Products')
@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly pricingAnalysisService: PricingAnalysisService,
  ) {}

  @Post()
  create(
    @Body() createProductDto: CreateProductDto,
    @UserPayload() user: JwtPayload | undefined,
  ): Promise<any> {
    // Inject hub_company_id from JWT if not provided in body
    if (!createProductDto.hub_company_id && user?.user_metadata?.company_id) {
      createProductDto.hub_company_id = String(user.user_metadata.company_id);
    }
    return this.productsService.create(createProductDto);
  }

  @Get()
  findAll(
    @Query() query: Record<string, unknown>,
    @UserPayload() user: JwtPayload | undefined,
  ): Promise<any> {
    return this.productsService.findAll(query, user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    // Inject hub_company_id from JWT if not provided in body
    if (!updateProductDto.hub_company_id && user?.user_metadata?.company_id) {
      interface UpdateDtoWithCompany {
        hub_company_id?: string;
      }

      const dtoWithCompany = updateProductDto as any as UpdateDtoWithCompany;
      dtoWithCompany.hub_company_id = String(user.user_metadata.company_id);
    }
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }

  // ========== Product Variations Endpoints ==========

  @Get(':id/variations')
  findVariations(@Param('id') id: string) {
    return this.productsService.findVariations(id);
  }

  @Post(':id/variations')
  createVariation(
    @Param('id') id: string,
    @Body() createVariationDto: CreateVariationDto,
  ) {
    return this.productsService.createVariation(id, createVariationDto);
  }

  @Delete(':id/variations/:varId')
  deleteVariation(@Param('varId') varId: string) {
    return this.productsService.deleteVariation(varId);
  }

  @Post(':id/initial-stock')
  setInitialStock(
    @Param('id') productId: string,
    @Body() body: { entries: unknown[] },
    @UserPayload() user: JwtPayload | undefined,
  ) {
    interface ControllerStockEntry {
      quantity: number;
      variation_id: string;
      length: number;
      unit_price?: number;
    }

    const typedEntries = (body.entries || []) as ControllerStockEntry[];
    return this.productsService.setInitialStock(productId, typedEntries, user);
  }

  /**
   * Analyze pricing strategy with AI
   *
   * Provides strategic pricing analysis including viability assessment,
   * recommendations, and optimization strategy based on product costs,
   * margins, and market channel.
   *
   * **Analysis includes**:
   * - Viability: Is the price sustainable?
   * - Recommendations: What adjustments are suggested?
   * - Strategy: Long-term pricing optimization approach
   *
   * @param dto Pricing calculation and context
   * @param user Current user
   * @returns AI-generated pricing strategy analysis
   */
  @Post('analysis/pricing')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Analyze pricing strategy',
    description:
      'Gets AI-powered strategic analysis of product pricing with viability, recommendations, and optimization strategy',
  })
  @ApiResponse({
    status: 200,
    description: 'Pricing analysis completed successfully',
    type: PricingAnalysisResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid pricing data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 402,
    description: 'Insufficient credits',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to analyze pricing',
  })
  async analyzePricing(
    @Body() dto: PricingAnalysisDto,
    @UserPayload() user: JwtPayload | undefined,
  ): Promise<PricingAnalysisResponseDto> {
    try {
      return await this.pricingAnalysisService.analyzePricing(dto);
    } catch (error) {
      if (error instanceof Error && error.message) {
        // Re-throw known exceptions
        if (error.message.includes('Limite de requisições')) {
          throw error;
        }
        if (error.message.includes('Créditos insuficientes')) {
          throw error;
        }
        if (error.message.includes('não autorizado')) {
          throw error;
        }
      }

      throw new InternalServerErrorException(
        `Failed to analyze pricing: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
