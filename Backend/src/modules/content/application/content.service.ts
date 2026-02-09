import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import {
  Content,
  ContentFileType,
  ContentModerationStatus,
  ContentVisibility,
} from '../domain/content.entity';
import { NotificationService } from '../../notification/application/notification.service';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
import { ContentAccessResponseDto } from './dto/content-response.dto';
import { PurchasePpvDto } from './dto/purchase-ppv.dto';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';
import { StorageService } from '../../../storage/application/storage.service';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class ContentService {
  private readonly storageMode: 'local' | 's3';
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Content)
    private readonly repository: Repository<Content>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    private readonly notificationService: NotificationService,
    private readonly dataSource: DataSource,
    @Inject(forwardRef(() => StorageService))
    private readonly storageService: StorageService,
  ) {  
    const nodeEnv = this.configService.get('NODE_ENV');
    this.storageMode = nodeEnv === 'production' ? 's3' : 'local';
  }

  async create(userId: string, payload: CreateContentDto): Promise<Content> {
    const existing = await this.repository.findOne({
      where: {
        userId,
        title: payload.title,
      },
    });

    if (existing) {
      throw new ConflictException('Content with this title already exists');
    }

    const content = this.repository.create({
      userId,
      mediaUrl: payload.mediaUrl,
      title: payload.title,
      description: payload.description ?? null,
      fileType: payload.fileType,
      category: payload.category ?? null,
      visibilityFor: payload.visibilityFor,
      priceInUsd:
        payload.priceInUsd !== undefined && payload.priceInUsd !== null
          ? payload.priceInUsd.toString()
          : null,
      priceCrypto:
        payload.priceCrypto !== undefined && payload.priceCrypto !== null
          ? payload.priceCrypto.toString()
          : null,
      currency: payload.currency ?? null,
      tags: this.normalizeTags(payload.tags),
      isDraft: payload.isDraft ?? false,
      // Until moderation workflow is ready, default all new content to approved
      moderationStatus:
        payload.moderationStatus ?? ContentModerationStatus.APPROVED,
    });

    const saved = await this.repository.save(content);
    // Send notification to all subscribers
    await this.notificationService.sendContentUploadNotification(Number(userId), Number(saved.id), saved.title);
    return saved;
  }

  async findById(id: string): Promise<Content> {
    const content = await this.repository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!content) {
      throw new NotFoundException('Content not found');
    }
    return content;
  }

  findByCreator(userId: string): Promise<Content[]> {
    return this.repository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  findApprovedByCreatorForFans(creatorId: string): Promise<Content[]> {
    return this.repository.find({
      where: {
        userId: creatorId,
        moderationStatus: ContentModerationStatus.APPROVED,
        isDraft: false,
      },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  findApprovedPublic(): Promise<Content[]> {
    return this.repository.find({
      where: {
        moderationStatus: ContentModerationStatus.APPROVED,
      },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async delete(userId: string, contentId: string): Promise<void> {
    const content = await this.repository.findOne({
      where: { id: contentId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    if (content.userId !== userId) {
      throw new ForbiddenException('You cannot delete this content');
    }
   
    
    await this.deleteFile(content.mediaUrl);
    await this.repository.delete({ id: contentId });
  }
  private async deleteFile(path: string | null): Promise<void> {
    if (!path) return;
   
    try {
      // Cloud storage - only delete in production
      if (path.startsWith('cloudflare://')) {
        if (this.storageMode === 'local') return;
        const uid = path.replace('cloudflare://', '');
        await this.storageService.deleteFromCloudflare(uid);
        return;
      }
      if (path.startsWith('uploads/') || path.includes('uploads/') ) {
        if (this.storageMode === 'local') return;
        const key = path.split('?')[0];
        await this.storageService.deleteFromS3(key);
        return;
      }
   
      // Local files - delete in local environment
      if (this.storageMode === 'local') {
      const filePath = path.split('?')[0];
      const fullPath = join(process.cwd(), filePath);
      if (existsSync(fullPath)) {
        unlinkSync(fullPath);
      }
    }
    } catch (error) {
      console.error(`Failed to delete file ${path}:`, error);
    }
  }

  async update(
    userId: string,
    contentId: string,
    payload: UpdateContentDto,
  ): Promise<Content> {
    const content = await this.repository.findOne({ where: { id: contentId } });
    if (!content) {
      throw new NotFoundException('Content not found');
    }

    if (content.userId !== userId) {
      throw new ForbiddenException('You cannot update this content');
    }

    if (payload.title !== undefined) {
      if (payload.title !== content.title) {
        const existing = await this.repository.findOne({
          where: { userId, title: payload.title },
        });
        if (existing) {
          throw new ConflictException('Content with this title already exists');
        }
      }
      content.title = payload.title;
    }

    // Only update mediaUrl if a new file was uploaded (payload.mediaUrl is set)
    // If not set, keep the existing mediaUrl
    if (payload.mediaUrl !== undefined) {
      content.mediaUrl = payload.mediaUrl;
    }
    if (payload.description !== undefined) {
      content.description = payload.description ?? null;
    }
    if (payload.fileType !== undefined) {
      content.fileType = payload.fileType;
    }
    if (payload.category !== undefined) {
      content.category = payload.category ?? null;
    }
    if (payload.visibilityFor !== undefined) {
      content.visibilityFor = payload.visibilityFor;
    }
    if (payload.priceInUsd !== undefined) {
      // Handle both null and 0 values correctly
      if (payload.priceInUsd === null) {
        content.priceInUsd = null;
      } else {
        content.priceInUsd = `${payload.priceInUsd}`;
      }
    }
    if (payload.priceCrypto !== undefined) {
      if (payload.priceCrypto === null) {
        content.priceCrypto = null;
      } else {
        content.priceCrypto = `${payload.priceCrypto}`;
      }
    }
    if (payload.currency !== undefined) {
      content.currency = payload.currency ?? null;
    }
    if (payload.tags !== undefined) {
      content.tags = this.normalizeTags(payload.tags);
    }
    if (payload.isDraft !== undefined) {
      content.isDraft = payload.isDraft;
    }
    if (payload.moderationStatus !== undefined) {
      content.moderationStatus = payload.moderationStatus;
    }

    // Explicitly update the updatedAt timestamp
    content.updatedAt = new Date();
    
    return this.repository.save(content);
  }

  async toResponse(
    content: Content,
    viewerId?: string,
  ): Promise<ContentAccessResponseDto> {
    const entity = await this.withUserRelation(content);
    const hasAccess = await this.determineHasAccess(entity, viewerId);

    // Images should not expose view metrics
    const effectiveViewsCount =
      entity.fileType === ContentFileType.IMAGE ? 0 : entity.viewsCount;

    // Restrict mediaUrl based on access
    // For PPV content, only show mediaUrl if user has purchased it
    // For subscriber content, only show if user has active subscription
    let mediaUrl: string | null = entity.mediaUrl;
    if (!hasAccess) {
      // If user doesn't have access, don't expose the mediaUrl
      
      //venkat change
      mediaUrl = entity.mediaUrl;
      //mediaUrl = null;
    }

    // Convert URLs to secure URLs with expiration (1 minute)
    const secureMediaUrl = mediaUrl 
      ? this.storageService.convertToSecureMediaUrl(
          mediaUrl, 
          entity.fileType === ContentFileType.VIDEO ? 'video' : 
          entity.fileType === ContentFileType.AUDIO ? 'audio' : 'image'
        )
      : null;
    
    // Note: lockedPreviewUrl is still used for PPV preview images (non-video content)
    // For videos, Cloudflare Stream provides thumbnails automatically via the media API
    const secureLockedThumbnailUrl = !hasAccess && entity.visibilityFor === ContentVisibility.PPV && entity.fileType !== ContentFileType.VIDEO
      ? (entity.mediaUrl ? this.storageService.convertToSecureMediaUrl(entity.mediaUrl, 'image') : null)
      : null;

    return {
      id: entity.id,
      title: entity.title,
      description: entity.description,
      mediaUrl: secureMediaUrl,
      fileType: entity.fileType,
      category: entity.category,
      visibilityFor: entity.visibilityFor,
      hasAccess,
      lockedPreviewUrl: secureLockedThumbnailUrl,
      priceInUsd: this.parseNumber(entity.priceInUsd),
      priceCrypto: this.parseNumber(entity.priceCrypto),
      currency: entity.currency,
      tags: this.ensureTagsArray(entity.tags),
      moderationStatus: entity.moderationStatus,
      isDraft: entity.isDraft,
      viewsCount: effectiveViewsCount,
      likesCount: entity.likesCount,
      commentCount: entity.commentCount,
      sharesCount: entity.sharesCount,
      rating: this.parseNumber(String(entity.rating ?? 0)) ?? 0,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      creator: {
        id: entity.userId,
        username: entity.user?.username ?? null,
        profileImage: entity.user?.profileImage ?? null,
      },
    };
  }

  async toResponseList(
    contents: Content[],
    viewerId?: string,
  ): Promise<ContentAccessResponseDto[]> {
    const responses = await Promise.all(contents.map((content) => this.toResponse(content, viewerId)));
    return responses;
  }

  private async determineHasAccess(
    content: Content,
    viewerId?: string,
  ): Promise<boolean> {
    if (viewerId && viewerId === content.userId) {
      return true;
    }

    if (content.visibilityFor === ContentVisibility.PUBLIC) {
      return true;
    }

    if (!viewerId) {
      return false;
    }

    if (content.visibilityFor === ContentVisibility.SUBSCRIBERS) {
      return this.hasActiveSubscription(viewerId, content.userId);
    }

    if (content.visibilityFor === ContentVisibility.PPV) {
      return this.hasPurchasedContent(viewerId, content.id);
    }

    return false;
  }

  // Placeholder hooks for subscription / PPV checks.
  // Replace with real implementations once subscription and PPV modules exist.
  protected async hasActiveSubscription(
    _viewerId: string,
    _creatorId: string,
  ): Promise<boolean> {
    return false;
  }

  async hasPurchasedContent(
    viewerId: string,
    contentId: string,
  ): Promise<boolean> {
    // Check if user has a successful PPV transaction for this content
    const purchase = await this.transactionRepo.findOne({
      where: {
        fromId: viewerId,
        referencedContentId: contentId,
        transactionType: TransactionType.PPV,
        status: TransactionStatus.SUCCESS,
      },
    });
    return !!purchase;
  }

  /**
   * Purchase PPV content
   * Creates a Transaction record for the PPV purchase
   */
  async purchasePPVContent(
    userId: number,
    contentId: string,
    dto: PurchasePpvDto,
  ) {
    // Get the content
    const content = await this.repository.findOne({
      where: { id: contentId },
      relations: ['user'],
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    // Verify it's PPV content
    if (content.visibilityFor !== ContentVisibility.PPV) {
      throw new BadRequestException('This content is not available for PPV purchase');
    }

    // Check if already purchased by looking at Transaction table
    const existingPurchase = await this.transactionRepo.findOne({
      where: {
        fromId: userId.toString(),
        referencedContentId: contentId,
        transactionType: TransactionType.PPV,
        status: TransactionStatus.SUCCESS,
      },
    });

    if (existingPurchase) {
      throw new ConflictException('You have already purchased this content');
    }

    // Payment is now handled in frontend via confirm-payment endpoint
    // This method should not be used for new payments
    throw new BadRequestException(
      'Payment must be processed through POST /transactions/confirm-payment endpoint. ' +
      'Please use the payment-info endpoint first to get payment splits, then confirm the payment.'
    );
  }

  private parseNumber(value?: string | null): number | null {
    if (value === undefined || value === null) {
      return null;
    }
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
  }

  /**
   * Normalize tags to ensure they're always stored as a proper array (not a stringified JSON)
   * This prevents storing tags as "[\"tag1\", \"tag2\"]" and ensures proper jsonb storage
   */
  private normalizeTags(
    tags: string[] | Record<string, unknown> | string | null | undefined,
  ): string[] | null {
    if (tags === null || tags === undefined) {
      return null;
    }

    // If it's already a proper array, clean and return it
    if (Array.isArray(tags)) {
      // Check if array contains a single stringified JSON element (incorrectly stored)
      if (tags.length === 1 && typeof tags[0] === 'string' && tags[0].includes('[')) {
        // This is likely a stringified JSON array stored as a single element
        // Recursively parse it
        return this.normalizeTags(tags[0]);
      }
      
      const cleaned = tags
        .filter((tag) => tag !== null && tag !== undefined)
        .map((tag) => {
          // Handle if tag is still a string that needs parsing
          if (typeof tag === 'string') {
            let cleaned = tag.trim();
            // Remove escaped quotes
            cleaned = cleaned.replace(/^\\?"|\\?"$/g, '');
            // Remove brackets if present
            if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
              cleaned = cleaned.slice(1, -1).trim();
            }
            // Remove quotes
            cleaned = cleaned.replace(/^["']+|["']+$/g, '');
            return cleaned;
          }
          return String(tag).trim();
        })
        .filter((tag) => tag.length > 0);
      return cleaned.length > 0 ? cleaned : null;
    }

    // If it's a string, try to parse it
    if (typeof tags === 'string') {
      let cleaned = tags.trim();
      
      // Remove outer quotes if present
      cleaned = cleaned.replace(/^["']+|["']+$/g, '');
      cleaned = cleaned.replace(/^\\?"|\\?"$/g, '');
      
      // Try to parse as JSON first
      try {
        const parsed = JSON.parse(tags);
        if (Array.isArray(parsed)) {
          return parsed
            .map((tag) => String(tag).trim())
            .filter((tag) => tag.length > 0);
        }
      } catch {
        // Not valid JSON, continue with string parsing
      }
      
      // Remove brackets if present
      if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
        cleaned = cleaned.slice(1, -1).trim();
      }
      
      // Handle comma-separated values
      if (cleaned.includes(',')) {
        const parsed = cleaned
          .split(',')
          .map((tag) => {
            let tagCleaned = tag.trim();
            tagCleaned = tagCleaned.replace(/^["']+|["']+$/g, '');
            return tagCleaned;
          })
          .filter((tag) => tag.length > 0);
        return parsed.length > 0 ? parsed : null;
      }
      
      // Single value
      const singleTag = cleaned.replace(/^["']+|["']+$/g, '');
      return singleTag.length > 0 ? [singleTag] : null;
    }

    // If it's an object, convert to array of values
    if (typeof tags === 'object') {
      const values = Object.values(tags)
        .map((v) => String(v).trim())
        .filter((v) => v.length > 0);
      return values.length > 0 ? values : null;
    }

    return null;
  }

  /**
   * Ensure tags are always returned as an array, even if they were previously stored incorrectly as a string
   */
  private ensureTagsArray(
    tags: string[] | Record<string, unknown> | string | null | undefined,
  ): string[] | null {
    if (tags === null || tags === undefined) {
      return null;
    }

    // If already a proper array, check if it contains incorrectly stored data
    if (Array.isArray(tags)) {
      // Check if array contains a single stringified JSON element (incorrectly stored)
      // Example: ["\"[premium, ppv]\""] -> should become ["premium", "ppv"]
      if (tags.length === 1 && typeof tags[0] === 'string') {
        const firstTag = tags[0];
        // Check if it's a stringified JSON array
        if (firstTag.includes('[') && firstTag.includes(']')) {
          // Recursively parse it
          const normalized = this.normalizeTags(firstTag);
          return normalized;
        }
      }
      
      // Clean the array - handle cases where tags might be strings with quotes/brackets
      const cleaned = tags
        .map((tag) => {
          if (typeof tag === 'string') {
            let cleaned = tag.trim();
            // Remove escaped quotes
            cleaned = cleaned.replace(/^\\?"|\\?"$/g, '');
            // Remove brackets if present
            if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
              cleaned = cleaned.slice(1, -1).trim();
            }
            // Remove quotes
            cleaned = cleaned.replace(/^["']+|["']+$/g, '');
            return cleaned;
          }
          return String(tag).trim();
        })
        .filter((tag) => tag.length > 0);
      
      return cleaned.length > 0 ? cleaned : null;
    }

    // If it's a string (incorrectly stored), try to parse it
    if (typeof tags === 'string') {
      // Try to normalize it using the same logic
      const normalized = this.normalizeTags(tags);
      return normalized;
    }

    // If it's an object, convert to array
    if (typeof tags === 'object') {
      return Object.values(tags)
        .map((v) => String(v).trim())
        .filter((v) => v.length > 0);
    }

    return null;
  }

  private async withUserRelation(content: Content): Promise<Content> {
    if (content.user) {
      return content;
    }

    const reloaded = await this.repository.findOne({
      where: { id: content.id },
      relations: ['user'],
    });

    return reloaded ?? content;
  }
}
