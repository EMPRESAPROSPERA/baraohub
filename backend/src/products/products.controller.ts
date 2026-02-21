import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateVariationDto } from './dto/create-variation.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';

@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() createProductDto: CreateProductDto, @UserPayload() user: any) {
    // Inject hub_company_id from JWT if not provided in body
    if (!createProductDto.hub_company_id && user?.user_metadata?.company_id) {
      createProductDto.hub_company_id = user.user_metadata.company_id;
    }
    return this.productsService.create(createProductDto);
  }

  @Get()
  findAll(@Query() query: any, @UserPayload() user: any) {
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
    @UserPayload() user: any,
  ) {
    // Inject hub_company_id from JWT if not provided in body
    if (!updateProductDto.hub_company_id && user?.user_metadata?.company_id) {
      (updateProductDto as any).hub_company_id = user.user_metadata.company_id;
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
    @Body() body: { entries: any[] },
    @UserPayload() user: any,
  ) {
    return this.productsService.setInitialStock(productId, body.entries, user);
  }
}
