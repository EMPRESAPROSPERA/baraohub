import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SupabaseClient, createClient } from '@supabase/supabase-js';

@Injectable()
export class ProductImageService {
  private readonly logger = new Logger(ProductImageService.name);
  private supabase: SupabaseClient;

  constructor(private readonly prisma: PrismaService) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      this.logger.warn(
        'Supabase URL or Key is missing. Product images will not work correctly.',
      );
    }

    this.supabase = createClient(
      supabaseUrl || 'http://localhost:54321',
      supabaseKey || 'dummy',
    );
  }

  /**
   * Upload an image for a specific product
   */
  async uploadProductImage(
    productId: string,
    file: unknown, // Multer.File
    companyId: string,
    userId?: string,
  ) {
    // 1. Validate File
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Invalid image type. Only JPG, PNG, and WebP are allowed.',
      );
    }

    const maxSizeBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSizeBytes) {
      throw new BadRequestException('File too large. Maximum size is 5MB.');
    }

    // 2. Verify Product Ownership
    const product = await this.prisma.catalog_items.findFirst({
      where: {
        id: productId,
        hub_company_id: companyId,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found or access denied');
    }

    // 3. Upload to Supabase Storage
    // Use timestamp and sanitize filename
    const safeFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `${companyId}/${productId}/${Date.now()}-${safeFilename}`;

    const { data: uploadData, error: uploadError } = await this.supabase.storage
      .from('product-images')
      .upload(path, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      this.logger.error(
        `Failed to upload image to Supabase: ${uploadError.message}`,
        uploadError.stack,
      );
      throw new InternalServerErrorException(
        'Failed to upload image to storage',
      );
    }

    // 4. Get Public URL
    const { data: publicUrlData } = this.supabase.storage
      .from('product-images')
      .getPublicUrl(path);

    // 5. Check if it's the first image to set as main
    const existingImagesCount = await this.prisma.product_images.count({
      where: { product_id: productId },
    });

    // 6. Save to Database
    const imageRecord = await this.prisma.product_images.create({
      data: {
        product_id: productId,
        hub_company_id: companyId,
        image_url: publicUrlData.publicUrl,
        storage_path: path,
        file_name: file.originalname,
        file_size: file.size,
        is_main: existingImagesCount === 0,
        created_by: userId,
      },
    });

    return imageRecord;
  }

  /**
   * Delete a product image
   */
  async deleteProductImage(
    imageId: string,
    productId: string,
    companyId: string,
  ) {
    // 1. Find image record
    const image = await this.prisma.product_images.findFirst({
      where: {
        id: imageId,
        product_id: productId,
        hub_company_id: companyId,
      },
    });

    if (!image) {
      throw new NotFoundException('Image not found or access denied');
    }

    // 2. Delete from Supabase Storage
    const { error: deleteError } = await this.supabase.storage
      .from('product-images')
      .remove([image.storage_path]);

    if (deleteError) {
      this.logger.error(
        `Failed to delete image from Supabase: ${deleteError.message}`,
        deleteError.stack,
      );
      // We still proceed to delete from DB to maintain consistency if the file was already deleted manually
    }

    // 3. Delete from Database
    await this.prisma.product_images.delete({
      where: { id: imageId },
    });

    // 4. If the deleted image was main, set a new main image if available
    if (image.is_main) {
      const remainingImage = await this.prisma.product_images.findFirst({
        where: { product_id: productId },
        orderBy: { created_at: 'asc' },
      });

      if (remainingImage) {
        await this.prisma.product_images.update({
          where: { id: remainingImage.id },
          data: { is_main: true },
        });
      }
    }
  }

  /**
   * Set an image as the main product image
   */
  async setMainImage(imageId: string, productId: string, companyId: string) {
    // 1. Verify existence and ownership
    const image = await this.prisma.product_images.findFirst({
      where: {
        id: imageId,
        product_id: productId,
        hub_company_id: companyId,
      },
    });

    if (!image) {
      throw new NotFoundException('Image not found or access denied');
    }

    // Run transaction to unset old main and set new main
    await this.prisma.$transaction(async (prisma) => {
      // Unset all
      await prisma.product_images.updateMany({
        where: { product_id: productId },
        data: { is_main: false },
      });

      // Set new main
      await prisma.product_images.update({
        where: { id: imageId },
        data: { is_main: true },
      });
    });

    return { success: true };
  }
}
