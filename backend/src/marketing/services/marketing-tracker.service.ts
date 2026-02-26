import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  TrackMarketingEventDto,
  TrackMarketingEventResponseDto,
} from '../dto/marketing-tracker.dto';

/**
 * Marketing Tracker Service
 *
 * Handles marketing event tracking refactored from Supabase Edge Function:
 * - Track page views, form submissions, clicks
 * - Create/update leads from form submissions
 * - Update landing page statistics
 * - UTM parameter tracking
 */
@Injectable()
export class MarketingTrackerService {
  private readonly logger = new Logger(MarketingTrackerService.name);

  constructor(private readonly supabaseAdmin: SupabaseClient) {}

  /**
   * Track marketing event
   *
   * Records marketing events from landing pages and campaigns.
   * Automatically creates or updates leads from form submissions.
   * Updates landing page statistics.
   *
   * @param dto Track event request
   * @param ipAddress Client IP address
   * @param userAgent Client user agent
   * @returns Track event response
   */
  async trackEvent(
    dto: TrackMarketingEventDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<TrackMarketingEventResponseDto> {
    const {
      eventType,
      source,
      landingPageId,
      campaignId,
      pageUrl,
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      utmTerm,
      conversionValue = 0,
      email,
      name,
      phone,
      metadata = {},
    } = dto;

    try {
      this.logger.log(`Tracking event: ${eventType}`);

      // Step 1: Resolve company_id from landing page or campaign
      let companyId = null;

      if (landingPageId) {
        const { data: landingPage } = await this.supabaseAdmin
          .from('marketing_landing_pages')
          .select('company_id')
          .eq('id', landingPageId)
          .maybeSingle();

        companyId = landingPage?.company_id;
      } else if (campaignId) {
        const { data: campaign } = await this.supabaseAdmin
          .from('marketing_campaigns')
          .select('company_id')
          .eq('id', campaignId)
          .maybeSingle();

        companyId = campaign?.company_id;
      }

      if (!companyId) {
        throw new BadRequestException('Invalid landing page or campaign');
      }

      this.logger.debug(`Resolved company ID: ${companyId}`);

      // Step 2: Generate session ID from IP and user agent
      const sessionId = this.generateSessionId(ipAddress, userAgent);

      let leadId = null;

      // Step 3: Handle form submission with email
      if (eventType === 'form_submit' && email) {
        this.logger.debug(`Processing form submission for email: ${email}`);

        leadId = await this.processFormSubmission(
          email,
          name,
          phone,
          companyId,
          campaignId,
          landingPageId,
          utmSource,
          utmMedium,
          utmCampaign,
          utmContent,
          utmTerm,
          conversionValue,
          source
        );
      }

      // Step 4: Create tracking event
      const eventId = this.generateUUID();

      const { error: eventError } = await this.supabaseAdmin
        .from('marketing_tracking_events')
        .insert({
          id: eventId,
          company_id: companyId,
          campaign_id: campaignId,
          event_type: eventType,
          source: source || 'Landing Page',
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
          utm_content: utmContent,
          utm_term: utmTerm,
          page_url: pageUrl,
          referrer,
          user_agent: userAgent || 'unknown',
          ip_address: ipAddress || 'unknown',
          session_id: sessionId,
          lead_id: leadId,
          conversion_value: Number(conversionValue),
          metadata: {
            ...metadata,
            timestamp: new Date().toISOString(),
          },
          created_at: new Date().toISOString(),
        });

      if (eventError) {
        throw new InternalServerErrorException(
          `Failed to track event: ${eventError.message}`
        );
      }

      // Step 5: Update landing page statistics
      if (landingPageId) {
        await this.updateLandingPageStats(landingPageId, eventType);
      }

      this.logger.log(`Event tracked successfully: ${eventType}`);

      return {
        success: true,
        eventId,
        leadId: leadId || undefined,
        message: 'Event tracked successfully',
      };
    } catch (error) {
      this.logger.error(`Track event error: ${error.message}`);

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to track event: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Process form submission
   *
   * Creates or updates lead with form data
   *
   * @param email Lead email
   * @param name Lead name
   * @param phone Lead phone
   * @param companyId Company ID
   * @param campaignId Campaign ID
   * @param landingPageId Landing page ID
   * @param utmSource UTM source
   * @param utmMedium UTM medium
   * @param utmCampaign UTM campaign
   * @param utmContent UTM content
   * @param utmTerm UTM term
   * @param conversionValue Conversion value
   * @param source Event source
   * @returns Lead ID
   */
  private async processFormSubmission(
    email: string,
    name: string | undefined,
    phone: string | undefined,
    companyId: string,
    campaignId: string | undefined,
    landingPageId: string | undefined,
    utmSource: string | undefined,
    utmMedium: string | undefined,
    utmCampaign: string | undefined,
    utmContent: string | undefined,
    utmTerm: string | undefined,
    conversionValue: number,
    source: string | undefined
  ): Promise<string | null> {
    try {
      // Check if lead already exists
      const { data: existingLead } = await this.supabaseAdmin
        .from('marketing_leads')
        .select('id')
        .eq('company_id', companyId)
        .eq('email', email)
        .maybeSingle();

      if (existingLead) {
        this.logger.debug(`Updating existing lead: ${existingLead.id}`);

        // Update existing lead with new information
        const updateData: any = {};
        if (name) updateData.name = name;
        if (phone) updateData.phone = phone;
        if (utmSource) updateData.utm_source = utmSource;
        if (utmMedium) updateData.utm_medium = utmMedium;
        if (utmCampaign) updateData.utm_campaign = utmCampaign;
        if (utmContent) updateData.utm_content = utmContent;
        if (utmTerm) updateData.utm_term = utmTerm;

        if (Object.keys(updateData).length > 0) {
          await this.supabaseAdmin
            .from('marketing_leads')
            .update(updateData)
            .eq('id', existingLead.id);
        }

        return existingLead.id;
      } else {
        this.logger.debug(`Creating new lead for email: ${email}`);

        // Create new lead
        const { data: newLead, error: leadError } = await this.supabaseAdmin
          .from('marketing_leads')
          .insert({
            company_id: companyId,
            campaign_id: campaignId,
            landing_page_id: landingPageId,
            name: name || email.split('@')[0],
            email,
            phone: phone || null,
            source: source || 'Landing Page',
            utm_source: utmSource,
            utm_medium: utmMedium,
            utm_campaign: utmCampaign,
            utm_content: utmContent,
            utm_term: utmTerm,
            conversion_value: conversionValue,
            status: 'new',
            created_at: new Date().toISOString(),
          })
          .select('id')
          .single();

        if (leadError) {
          this.logger.warn(`Failed to create lead: ${leadError.message}`);
          return null;
        }

        this.logger.log(`Created new lead: ${newLead?.id}`);
        return newLead?.id || null;
      }
    } catch (error) {
      this.logger.error(
        `Error processing form submission: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return null;
    }
  }

  /**
   * Update landing page statistics
   *
   * Increments visit or conversion counters
   *
   * @param landingPageId Landing page ID
   * @param eventType Event type
   */
  private async updateLandingPageStats(
    landingPageId: string,
    eventType: string
  ): Promise<void> {
    try {
      if (eventType === 'page_view') {
        this.logger.debug(`Incrementing visits for landing page: ${landingPageId}`);

        const { data: landingPage } = await this.supabaseAdmin
          .from('marketing_landing_pages')
          .select('total_visits')
          .eq('id', landingPageId)
          .maybeSingle();

        if (landingPage) {
          await this.supabaseAdmin
            .from('marketing_landing_pages')
            .update({
              total_visits: (landingPage.total_visits || 0) + 1,
              updated_at: new Date().toISOString(),
            })
            .eq('id', landingPageId);
        }
      } else if (eventType === 'form_submit') {
        this.logger.debug(`Incrementing conversions for landing page: ${landingPageId}`);

        const { data: landingPage } = await this.supabaseAdmin
          .from('marketing_landing_pages')
          .select('total_conversions')
          .eq('id', landingPageId)
          .maybeSingle();

        if (landingPage) {
          await this.supabaseAdmin
            .from('marketing_landing_pages')
            .update({
              total_conversions: (landingPage.total_conversions || 0) + 1,
              updated_at: new Date().toISOString(),
            })
            .eq('id', landingPageId);
        }
      }
    } catch (error) {
      this.logger.warn(
        `Failed to update landing page stats: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      // Don't throw - non-critical operation
    }
  }

  /**
   * Generate session ID from IP and user agent
   */
  private generateSessionId(ipAddress?: string, userAgent?: string): string {
    const input = `${ipAddress || 'unknown'}-${userAgent || 'unknown'}`;
    return Buffer.from(input).toString('base64').substring(0, 32);
  }

  /**
   * Generate UUID
   */
  private generateUUID(): string {
    return crypto.randomUUID?.() ?? this.generateFallbackUUID();
  }

  /**
   * Fallback UUID generation for older Node versions
   */
  private generateFallbackUUID(): string {
    const chars = '0123456789abcdef';
    let uuid = '';

    for (let i = 0; i < 36; i++) {
      if (i === 8 || i === 13 || i === 18 || i === 23) {
        uuid += '-';
      } else if (i === 14) {
        uuid += '4';
      } else {
        uuid += chars[Math.floor(Math.random() * chars.length)];
      }
    }

    return uuid;
  }
}
