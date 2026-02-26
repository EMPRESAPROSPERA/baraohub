import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  GenerateCreativeDto,
  GenerateCreativeResponseDto,
  GeneratedCreative,
  CreativeType,
} from '../dto/creative-generator.dto';

/**
 * Creative Generator Service
 *
 * Generates AI-powered marketing creatives with images.
 * Supports carousel (5 slides), video thumbnails, and single images.
 * Integrates with Lovable AI for image generation and Supabase storage.
 *
 * Moved from Supabase Edge Function to NestJS backend service
 * to eliminate vendor lock-in and improve type safety.
 */
@Injectable()
export class CreativeGeneratorService {
  private readonly logger = new Logger(CreativeGeneratorService.name);
  private readonly lovableApiKey: string;
  private readonly lovableApiUrl =
    'https://ai.gateway.lovable.dev/v1/chat/completions';

  /**
   * Format to aspect ratio mapping
   */
  private readonly aspectRatioMap: Record<string, string> = {
    feed: 'square 1:1 aspect ratio',
    stories: 'vertical 9:16 aspect ratio for Instagram Stories',
    reels: 'vertical 9:16 aspect ratio for Reels',
    landscape: 'landscape 16:9 aspect ratio',
  };

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.lovableApiKey = this.configService.get<string>(
      'LOVABLE_API_KEY',
      '',
    );

    if (!this.lovableApiKey) {
      this.logger.warn('⚠️ LOVABLE_API_KEY not configured - AI features disabled');
    }
  }

  /**
   * Generate creative with images
   *
   * Creates AI-generated marketing creative with images based on type.
   * Supports carousel (5 slides), video thumbnails, and single images.
   *
   * @param dto Creative generation request
   * @param userId Current user ID
   * @param companyId Current company ID
   * @returns Generated creative with image URLs
   */
  async generateCreative(
    dto: GenerateCreativeDto,
    userId: string,
    companyId: string,
  ): Promise<GenerateCreativeResponseDto> {
    this.logger.log(
      `Generating creative: type=${dto.creativeType}, format=${dto.format}, user=${userId}, company=${companyId}`,
    );

    try {
      // Validate input
      this.validateCreativeData(dto);

      if (!this.lovableApiKey) {
        throw new InternalServerErrorException(
          'Serviço temporariamente indisponível. Entre em contato com o suporte.',
        );
      }

      // Step 1: Generate or use provided headline
      let finalHeadline = dto.headline || 'Premium Quality Creative';
      if (!dto.headline && dto.description) {
        finalHeadline = await this.generateHeadline(
          dto.description,
          dto.creativeType,
        );
      }

      this.logger.debug(`Using headline: ${finalHeadline}`);

      // Step 2: Generate creative based on type
      const creativeData = await this.generateCreativeByType(
        dto,
        finalHeadline,
      );

      // Step 3: Upload images to Supabase storage
      const uploadedUrls = await this.uploadCreativeImages(
        userId,
        creativeData,
      );

      // Step 4: Save creative to database
      const savedCreative = await this.saveCreativeToDB(
        companyId,
        userId,
        dto,
        finalHeadline,
        uploadedUrls,
      );

      const response: GenerateCreativeResponseDto = {
        creative: {
          id: savedCreative.id,
          creativeType: dto.creativeType,
          format: dto.format,
          imageUrl: uploadedUrls.imageUrl,
          headline: finalHeadline,
          carouselImages: uploadedUrls.carouselUrls || undefined,
          videoUrl:
            dto.creativeType === CreativeType.VIDEO
              ? uploadedUrls.imageUrl
              : undefined,
          style: dto.style || 'modern',
          createdAt: savedCreative.created_at,
        },
        generatedHeadline: !dto.headline ? finalHeadline : undefined,
      };

      this.logger.log(`Creative generated successfully: ${savedCreative.id}`);
      return response;
    } catch (error) {
      this.logger.error(
        `Creative generation error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException ||
        error instanceof HttpException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate creative: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Validate creative input data
   */
  private validateCreativeData(dto: GenerateCreativeDto): void {
    if (!dto.creativeType) {
      throw new BadRequestException('creativeType is required');
    }

    if (!dto.format) {
      throw new BadRequestException('format is required');
    }

    if (!dto.description || dto.description.trim().length === 0) {
      throw new BadRequestException('description is required');
    }

    if (dto.description.trim().length < 3) {
      throw new BadRequestException('description must be at least 3 characters');
    }
  }

  /**
   * Generate headline automatically using AI
   */
  private async generateHeadline(
    description: string,
    creativeType: CreativeType,
  ): Promise<string> {
    try {
      this.logger.debug(`Auto-generating headline for ${creativeType}...`);

      const response = await fetch(this.lovableApiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.lovableApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'system',
              content:
                'You are a creative headline generator. Create short, catchy, and impactful headlines for marketing creatives. Keep headlines under 10 words and make them attention-grabbing.',
            },
            {
              role: 'user',
              content: `Based on this description, create a powerful headline for a ${creativeType} creative:\n\n${description}\n\nReturn ONLY the headline text, nothing else.`,
            },
          ],
          max_completion_tokens: 50,
        }),
      });

      if (!response.ok) {
        this.logger.warn(
          `Failed to generate headline, using fallback`,
        );
        return 'Premium Quality Creative';
      }

      const data = await response.json();
      const headline =
        data.choices?.[0]?.message?.content?.trim() ||
        'Premium Quality Creative';

      this.logger.debug(`Generated headline: ${headline}`);
      return headline;
    } catch (error) {
      this.logger.warn(
        `Error generating headline: ${error instanceof Error ? error.message : 'Unknown'}`,
      );
      return 'Premium Quality Creative';
    }
  }

  /**
   * Generate creative based on type
   */
  private async generateCreativeByType(
    dto: GenerateCreativeDto,
    headline: string,
  ): Promise<{
    carouselImages?: string[];
    imageUrl?: string;
  }> {
    if (dto.creativeType === CreativeType.CAROUSEL) {
      return this.generateCarousel(dto, headline);
    } else if (dto.creativeType === CreativeType.VIDEO) {
      return this.generateVideoThumbnail(dto, headline);
    } else {
      return this.generateSingleImage(dto, headline);
    }
  }

  /**
   * Generate carousel with 5 slides
   */
  private async generateCarousel(
    dto: GenerateCreativeDto,
    headline: string,
  ): Promise<{ carouselImages: string[] }> {
    const numSlides = 5;
    const carouselImages: string[] = [];

    this.logger.debug(`Generating carousel with ${numSlides} slides...`);

    for (let i = 0; i < numSlides; i++) {
      const slidePrompt = this.buildImagePrompt(
        dto,
        headline,
        `Slide ${i + 1}`,
      );

      const baseImage = this.selectBaseImage(
        dto,
        i,
      );

      const response = await this.callLovableAiForImage(
        slidePrompt,
        baseImage,
      );

      if (!response.ok) {
        this.logger.warn(`Failed to generate slide ${i + 1}`);
        continue;
      }

      const data = await response.json();
      const imageUrl =
        data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      if (imageUrl) {
        carouselImages.push(imageUrl);
      }
    }

    if (carouselImages.length === 0) {
      throw new InternalServerErrorException(
        'Failed to generate carousel images',
      );
    }

    return { carouselImages };
  }

  /**
   * Generate video thumbnail
   */
  private async generateVideoThumbnail(
    dto: GenerateCreativeDto,
    headline: string,
  ): Promise<{ imageUrl: string }> {
    this.logger.debug(`Generating video thumbnail...`);

    const prompt = this.buildImagePrompt(dto, headline, 'Video thumbnail');
    const baseImage = this.selectBaseImage(dto, 0);

    const response = await this.callLovableAiForImage(
      prompt,
      baseImage,
    );

    if (!response.ok) {
      const errorData = await response.text();
      this.logger.error(`Lovable AI error: ${response.status} - ${errorData}`);
      throw new HttpException(
        `Failed to generate video: ${response.status}`,
        response.status,
      );
    }

    const data = await response.json();
    const imageUrl =
      data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) {
      throw new InternalServerErrorException(
        'API returned empty response for video thumbnail',
      );
    }

    return { imageUrl };
  }

  /**
   * Generate single image
   */
  private async generateSingleImage(
    dto: GenerateCreativeDto,
    headline: string,
  ): Promise<{ imageUrl: string }> {
    this.logger.debug(`Generating single image...`);

    const prompt = this.buildImagePrompt(
      dto,
      headline,
      'Social media post',
    );
    const baseImage = this.selectBaseImage(dto, 0);

    const response = await this.callLovableAiForImage(
      prompt,
      baseImage,
    );

    if (!response.ok) {
      throw new HttpException(
        `Failed to generate image: ${response.status}`,
        response.status,
      );
    }

    const data = await response.json();
    const imageUrl =
      data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) {
      throw new InternalServerErrorException(
        'Failed to generate image',
      );
    }

    return { imageUrl };
  }

  /**
   * Build image generation prompt
   */
  private buildImagePrompt(
    dto: GenerateCreativeDto,
    headline: string,
    context: string,
  ): string {
    if (dto.correctionInstructions) {
      return `CONTEXT - Original Creative:
- Original headline: "${headline}"
- Visual theme: ${dto.description}
- Style: ${dto.style || 'modern'}

USER INSTRUCTIONS - Apply ONLY these specific changes:
${dto.correctionInstructions}

CRITICAL RULES:
1. PRESERVE everything not mentioned in user instructions above
2. Make ONLY the changes explicitly requested
3. DO NOT modify colors, layout, fonts, or any element not mentioned
4. Display ONLY the headline text on the image: "${headline}"
5. NO subtitles, CTAs, descriptions, hashtags, or additional text on the image

Create ${context}. Format: ${this.aspectRatioMap[dto.format] || 'square 1:1'}`;
    }

    return `Create a ${context}.

CRITICAL TEXT RENDERING RULES:
- Display ONLY this exact headline on the image: "${headline}"
- ABSOLUTELY NO other text should appear on the image
- NO subtitles, NO descriptions, NO CTAs, NO hashtags, NO discounts
- The headline "${headline}" is the ONLY text overlay allowed

Visual theme for design (NOT to be rendered as text): ${dto.description}
Style: ${dto.style || 'modern'}
Format: ${this.aspectRatioMap[dto.format] || 'square 1:1'}
Professional, high quality, optimized for social media.`;
  }

  /**
   * Select appropriate base image
   */
  private selectBaseImage(
    dto: GenerateCreativeDto,
    index: number,
  ): string | null {
    if (dto.correctionInstructions && dto.baseImageUrl) {
      return dto.baseImageUrl;
    }

    if (dto.baseImageUrls && dto.baseImageUrls.length > 0) {
      return dto.baseImageUrls[index % dto.baseImageUrls.length];
    }

    return null;
  }

  /**
   * Call Lovable AI for image generation
   */
  private async callLovableAiForImage(
    prompt: string,
    baseImage: string | null,
  ): Promise<Response> {
    const messages = baseImage
      ? [
          {
            role: 'user' as const,
            content: [
              { type: 'text' as const, text: prompt },
              {
                type: 'image_url' as const,
                image_url: { url: baseImage },
              },
            ],
          },
        ]
      : [
          {
            role: 'user' as const,
            content: prompt,
          },
        ];

    return fetch(this.lovableApiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-image-preview',
        messages,
        modalities: ['image', 'text'],
      }),
    });
  }

  /**
   * Upload creative images to Supabase storage
   */
  private async uploadCreativeImages(
    userId: string,
    creativeData: { carouselImages?: string[]; imageUrl?: string },
  ): Promise<{ imageUrl: string; carouselUrls?: string[] }> {
    const result: { imageUrl: string; carouselUrls?: string[] } = {
      imageUrl: '',
    };

    try {
      if (creativeData.carouselImages && creativeData.carouselImages.length > 0) {
        this.logger.debug(`Uploading ${creativeData.carouselImages.length} carousel images...`);
        const uploadedUrls: string[] = [];

        for (let i = 0; i < creativeData.carouselImages.length; i++) {
          const url = await this.uploadImageToStorage(
            userId,
            creativeData.carouselImages[i],
            `slide_${i}`,
          );
          if (url) uploadedUrls.push(url);
        }

        result.carouselUrls = uploadedUrls;
        result.imageUrl = uploadedUrls[0] || '';
      } else if (creativeData.imageUrl) {
        this.logger.debug(`Uploading single image...`);
        const url = await this.uploadImageToStorage(
          userId,
          creativeData.imageUrl,
          'creative',
        );
        result.imageUrl = url || '';
      }

      if (!result.imageUrl) {
        throw new InternalServerErrorException(
          'Failed to upload creative images',
        );
      }

      return result;
    } catch (error) {
      this.logger.error(
        `Upload error: ${error instanceof Error ? error.message : 'Unknown'}`,
      );
      throw new InternalServerErrorException(
        'Failed to upload creative images',
      );
    }
  }

  /**
   * Upload single image to Supabase storage
   */
  private async uploadImageToStorage(
    userId: string,
    base64Image: string,
    suffix: string,
  ): Promise<string | null> {
    try {
      const base64Data = base64Image.split(',')[1] || base64Image;
      const binaryData = Uint8Array.from(atob(base64Data), (c) =>
        c.charCodeAt(0),
      );

      const fileName = `${userId}/${Date.now()}_${suffix}.png`;

      const { error: uploadError } = await this.supabaseAdmin.storage
        .from('marketing-creatives')
        .upload(fileName, binaryData, {
          contentType: 'image/png',
          upsert: false,
        });

      if (uploadError) {
        this.logger.warn(`Upload error for ${suffix}: ${uploadError.message}`);
        return null;
      }

      const { data } = this.supabaseAdmin.storage
        .from('marketing-creatives')
        .getPublicUrl(fileName);

      return data?.publicUrl || null;
    } catch (error) {
      this.logger.warn(
        `Error uploading image: ${error instanceof Error ? error.message : 'Unknown'}`,
      );
      return null;
    }
  }

  /**
   * Save creative to database
   */
  private async saveCreativeToDB(
    companyId: string,
    userId: string,
    dto: GenerateCreativeDto,
    headline: string,
    uploadedUrls: { imageUrl: string; carouselUrls?: string[] },
  ): Promise<any> {
    try {
      this.logger.debug(`Saving creative to database...`);

      const { data: savedCreative, error } = await this.supabaseAdmin
        .from('generated_creatives')
        .insert({
          company_id: companyId,
          user_id: userId,
          creative_type: dto.creativeType,
          format: dto.format,
          description: dto.description,
          headline,
          style: dto.style || 'modern',
          image_url: uploadedUrls.imageUrl,
          carousel_images: uploadedUrls.carouselUrls || null,
          video_url:
            dto.creativeType === CreativeType.VIDEO
              ? uploadedUrls.imageUrl
              : null,
        })
        .select()
        .single();

      if (error) {
        this.logger.error(`Database save error: ${error.message}`);
        throw new InternalServerErrorException(
          'Failed to save creative to database',
        );
      }

      this.logger.log(`Creative saved with ID: ${savedCreative.id}`);
      return savedCreative;
    } catch (error) {
      this.logger.error(
        `Save error: ${error instanceof Error ? error.message : 'Unknown'}`,
      );
      throw error;
    }
  }
}
