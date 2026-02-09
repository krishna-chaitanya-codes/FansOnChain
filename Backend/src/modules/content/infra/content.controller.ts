import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
  UsePipes,
  ValidationPipe,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import type { Multer } from 'multer';
import { ContentService } from '../application/content.service';
import { CreateContentDto } from '../application/dto/create-content.dto';
import { UpdateContentDto } from '../application/dto/update-content.dto';
import { PurchasePpvDto } from '../application/dto/purchase-ppv.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync, renameSync, unlinkSync } from 'fs';
import { join, extname } from 'path';
import { UserService } from '../../user/application/user.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import {
  ContentFileType,
  ContentVisibility,
} from '../domain/content.entity';
import { StorageService } from '../../../storage/application/storage.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

type ContentUploadFiles = {
  media?: Multer.File[];
};
 
const tmpStorage = diskStorage({
  destination: (
    _req: Request,
    _file: Multer.File,
    cb: (error: Error | null, destination: string) => void,
  ) => {
    const tmp = join(process.cwd(), 'uploads', 'tmp');
    if (!existsSync(tmp)) mkdirSync(tmp, { recursive: true });
    cb(null, tmp);
  },
  filename: (
    _req: Request,
    file: Multer.File,
    cb: (error: Error | null, filename: string) => void,
  ) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(
      file?.originalname,
    )}`;
    cb(null, unique);
  },
});
 
const resolveFolderFromFileType = (fileType: ContentFileType): string => {
  switch (fileType) {
    case ContentFileType.VIDEO:
      return 'videos';
    case ContentFileType.IMAGE:
      return 'images';
    case ContentFileType.AUDIO:
      return 'audio';
    case ContentFileType.TEXT:
    default:
      return 'other';
  }
};

const deleteStoredFile = (url?: string | null): void => {
  if (!url) return;
  try {
    const oldUrlPath = url.split('?')[0];
    const absolute = join(process.cwd(), oldUrlPath);
    if (existsSync(absolute)) {
      unlinkSync(absolute);
    }
  } catch (error) {
    console.error('Failed to delete stored file', error);
  }
};
 
@Controller('content')
export class ContentController {
  constructor(
    private configService: ConfigService,
    private readonly contentService: ContentService,
    private readonly userService: UserService,
    private readonly storageService: StorageService,
  ) {}
 
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CREATOR)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'media', maxCount: 1 },
      ],
      {
        storage: tmpStorage,
          limits: {
          fileSize: 100 * 1024 * 1024, // 100MB per file
          fieldSize: 100 * 1024 * 1024, // 100MB for form fields
        },
 
      },
    ),
  )
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async create(
    @Req() req: Request,
    @Body() payload: CreateContentDto,
    @UploadedFiles() files?: ContentUploadFiles,
  ) {
    const jwt = req.user as JwtPayload;
    const media = files?.media?.[0];
    if (!media) {
      throw new BadRequestException('Media file is required for content');
    }
 
    if (payload.visibilityFor !== ContentVisibility.PPV) {
      payload.priceInUsd = null;
      payload.priceCrypto = null;
      payload.currency = null;
    }

    payload.isDraft = false;
 
    const user = await this.userService.findById(jwt.sub);
    const storageId = user?.storageId!;
    const folder = resolveFolderFromFileType(payload.fileType);

    // Upload to S3 first
    const uploadResult = await this.storageService.uploadContentMedia(
      storageId,
      folder,
      media,
    );
    payload.mediaUrl = uploadResult.url;
 
    const created = await this.contentService.create(jwt.sub, payload);
    if (payload.fileType === ContentFileType.VIDEO) {
      this.storageService
        .uploadToCloudflareStream(uploadResult.filename)
        .then(async (cloudflareUid) => {
          const updatePayload = { mediaUrl: `cloudflare://${cloudflareUid}` };
          const updateuploadid = await this.contentService.update(
            jwt.sub,
            created.id,
            updatePayload,
          );
          if (!updateuploadid) {
            console.error(' Unable to update data');
          }
          await this.storageService.deleteFromS3(uploadResult.filename);
        })
        .catch((error) => {
          console.error(
            ' ❌ Background Cloudflare Stream upload failed:',
            error,
          );
        });
    }

    return this.contentService.toResponse(created, jwt.sub);
  }
 
  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CREATOR)
  async getMine(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    const contents = await this.contentService.findByCreator(jwt.sub);
    return this.contentService.toResponseList(contents, jwt.sub);
  }
 
  @Get()
  async getAll() {
    const contents = await this.contentService.findApprovedPublic();
    return this.contentService.toResponseList(contents);
  }
 
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  async getById(@Req() req: Request, @Param('id') id: string) {
    const viewer = req.user as JwtPayload;
    const content = await this.contentService.findById(id);

    if (content.visibilityFor === ContentVisibility.PPV) {
      const hasPurchased = await this.contentService.hasPurchasedContent(
        viewer.sub,
        content.id,
      );

      if (viewer.sub !== content.userId && !hasPurchased) {
        throw new ForbiddenException(
          'You must purchase this content to access it.',
        );
      }
    }
   
    return this.contentService.toResponse(content, viewer.sub);
  }
 
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CREATOR)
 async delete(
  @Req() req: Request,
  @Param('id') id: string,
): Promise<{ success: true }> {
  const jwt = req.user as JwtPayload;
  await this.contentService.delete(jwt.sub, id);
  return { success: true };
}

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CREATOR)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'media', maxCount: 1 },
      ],
      {
        storage: tmpStorage,
          limits: {
          fileSize: 100 * 1024 * 1024, // 100MB per file
          fieldSize: 100 * 1024 * 1024, // 100MB per file
        },
      },
    ),
  )
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() payload: UpdateContentDto,
    @UploadedFiles() files?: ContentUploadFiles,
  ) {
    const jwt = req.user as JwtPayload;

    const existingContent = await this.contentService.findById(id);
    if (!existingContent) {
      throw new BadRequestException('Content not found');
    }
 
    const media = files?.media?.[0];
 
    const user = await this.userService.findById(jwt.sub);
    const storageId = user?.storageId ?? 'public';
 
    const effectiveFileType =
      payload.fileType ?? (existingContent.fileType as ContentFileType);
 
    const effectiveVisibility =
      payload.visibilityFor ??
      (existingContent.visibilityFor as ContentVisibility);

    if (
      payload.visibilityFor &&
      effectiveVisibility !== ContentVisibility.PPV
    ) {
      payload.priceInUsd = null;
      payload.priceCrypto = null;
      payload.currency = null;
    }

    payload.isDraft = false;
 
    if (media && media.size > 0) {
      const folder = resolveFolderFromFileType(effectiveFileType);
      const uploadResult = await this.storageService.uploadContentMedia(
        storageId,
        folder,
        media,
      );
      payload.mediaUrl = uploadResult.url;
      if (effectiveFileType === ContentFileType.VIDEO) {
        if (existingContent.mediaUrl?.startsWith('cloudflare://')) {
          const oldUid = existingContent.mediaUrl.replace('cloudflare://', '');
          try {
            await this.storageService.deleteFromCloudflare(oldUid);
          } catch (error) {
            console.error('Failed to delete old Cloudflare video:', error);
          }
        }
        this.storageService
          .uploadToCloudflareStream(uploadResult.filename)
          .then(async (cloudflareUid) => {
            const updatePayload = {
              mediaUrl: `cloudflare://${cloudflareUid}`,
            };
            const updateuploadid = await this.contentService.update(
              jwt.sub,
              id,
              updatePayload,
            );
            if (!updateuploadid) {
              console.error(' Unable to update data');
            }
            await this.storageService.deleteFromS3(uploadResult.filename);
          })
          .catch((error) => {
            console.error(
              ' ❌ Background Cloudflare Stream upload failed:',
              error,
            );
          });
      }
    }
 
    const updated = await this.contentService.update(jwt.sub, id, payload);
    return this.contentService.toResponse(updated, jwt.sub);
  }
 
  @Post(':id/purchase')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  @UsePipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  )
  async purchasePPV(
    @Req() req: Request,
    @Param('id') contentId: string,
    @Body() dto: PurchasePpvDto,
  ) {
    const jwt = req.user as JwtPayload;
    return this.contentService.purchasePPVContent(
      Number(jwt.sub),
      contentId,
      dto,
    );
  }
  @Get(':id/token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  async getContentMediaToken(
    @Param('id') contentId: string,
    @Req() req: Request,
  ) {
    const jwt = req.user as JwtPayload;
    const viewerId = jwt.sub;
    const content = await this.contentService.findById(contentId);
    if (!content) {
      throw new NotFoundException('Content not found');
    }
    if (content.visibilityFor === ContentVisibility.PPV) {
      const hasPurchased = await this.contentService.hasPurchasedContent(
        viewerId,
        content.id,
      );     
      if (viewerId !== content.userId && !hasPurchased) {
        throw new ForbiddenException(
          'You must purchase this content to access it.',
        );
      }
    }
 

    const targetUrl: string | null = content.mediaUrl;
    const mediaType: 'image' | 'video' | 'audio' =
        content.fileType === ContentFileType.VIDEO
          ? 'video'
          : content.fileType === ContentFileType.AUDIO
            ? 'audio'
            : 'image';
 
    if (!targetUrl) {
      throw new NotFoundException('Media not found for this content');
    }
 
    const urlParts = targetUrl.split('?')[0];
    const filePath = urlParts.startsWith('/uploads/')
      ? urlParts
      : urlParts.replace(/^\/+/, '/uploads/');

    const clientIp = this.getClientIp(req);
    const userAgent = req.headers['user-agent'] || '';
   
    const token = this.storageService.generateImageorvideoToken(
      filePath,
      viewerId,
      clientIp,
      userAgent,
    );

    const baseUrl = this.configService.get('');
    const mediaUrl = `${baseUrl}/content/${contentId}/media`;
    return {
      type: 's3_stream',
      token,
      expiresIn: 60,
      mediaUrl: mediaUrl,
      expiresAt: Date.now() + 60 * 1000,
    };
  }
  @Get(':id/media')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  async getContentMedia(
    @Param('id') contentId: string,
    @Req() req: Request,
    @Headers('referer') referer: string,
    @Headers('x-image-token') token: string,
    @Headers('user-agent') userAgent: string,
    @Headers('range') range: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const jwt = req.user as JwtPayload;
    const viewerId = jwt.sub;
    const clientIp = this.getClientIp(req);
    const allowedOrigins = [this.configService.get('FRONTEND_URL')].filter(
      (origin): origin is string => Boolean(origin),
    );  
    if (
      !referer ||
      !allowedOrigins.some((origin) => referer.startsWith(origin))
    ) {
      throw new ForbiddenException('403 Forbidden');
    }
    if (referer.includes('blob:')) {
      throw new ForbiddenException('Access from blob URLs is not permitted');
    }
    const secFetchDest = req.headers['sec-fetch-dest'] as string;
    const secFetchMode = req.headers['sec-fetch-mode'] as string;
    if (secFetchDest === 'document' || secFetchMode === 'navigate') {
      throw new ForbiddenException('Direct navigation not allowed');
    }
    if (!token) {
      throw new ForbiddenException('Media token required');
    }
    const content = await this.contentService.findById(contentId);
    if (!content) {
      throw new NotFoundException('Content not found');
    }
    if (content.visibilityFor === ContentVisibility.PPV) {
      const hasPurchased = await this.contentService.hasPurchasedContent(
        viewerId,
        content.id,
      ); 
      if (viewerId !== content.userId && !hasPurchased) {
        throw new ForbiddenException(
          'You must purchase this content to access it.',
        );
      }
    }
 
    // Determine which URL to use - only media is supported now (thumbnails are handled by Cloudflare Stream automatically)
    const targetUrl: string | null = content.mediaUrl;
    const fileMediaType: 'image' | 'video' | 'audio' =
        content.fileType === ContentFileType.VIDEO
          ? 'video'
          : content.fileType === ContentFileType.AUDIO
          ? 'audio'
          : 'image';
 
    if (!targetUrl) {
      throw new NotFoundException('Media not found for this content');
    }
    const urlParts = targetUrl.split('?')[0];
    const filePath = urlParts.startsWith('/uploads/')
      ? urlParts
      : urlParts.replace(/^\/+/, '/uploads/');
    if (!filePath.startsWith('cloudflare://')) {
      const imageUrlExpiryCheck =
        this.storageService.verifyImageorvideoUrlExpiry(targetUrl);
      if (!imageUrlExpiryCheck.valid) {
        throw new ForbiddenException(
          `Media URL expired: ${imageUrlExpiryCheck.reason}`,
        );
      }
      const verification = this.storageService.verifyImageorvideoToken(
        filePath,
        token,
        clientIp,
        userAgent,
      );
      if (!verification.valid) {
        throw new ForbiddenException(
          `Token validation failed: ${verification.reason}`,
        );
      }
      const isUsed = await this.storageService.isTokenUsed(token);
      if (isUsed) {
        throw new ForbiddenException('Token has already been used');
      }
      await this.storageService.markTokenAsUsed(token);
    }
    try {
     

      // For Cloudflare videos, check if video is ready BEFORE trying to generate signed URL
      // For newly uploaded videos, Cloudflare might still be processing
      if (filePath.startsWith('cloudflare://')) {
        const cloudflareUid = filePath.replace('cloudflare://', '').split('?')[0].trim();
        try {
          const videoDetails = await this.storageService.getCloudflareVideoDetails(cloudflareUid);
          console.log('[ContentController] Video status check (before streaming):', {
            state: videoDetails.status?.state,
            readyToStream: videoDetails.readyToStream,
            pctComplete: videoDetails.status?.pctComplete,
          });
          
          // If video is not ready, return 202 Accepted with processing status
          if (videoDetails.status?.state !== 'ready' || !videoDetails.readyToStream) {
            const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Access-Control-Allow-Origin': frontendUrl,
              'Access-Control-Allow-Credentials': 'true',
              'X-Processing-Status': videoDetails.status?.state || 'unknown',
              'X-Progress': videoDetails.status?.pctComplete?.toString() || '0',
            };
            
            res.status(202); // Accepted - video is still processing
            res.set(headers);
            
            const processingResponse = {
              status: 'processing',
              message: 'Video is still being processed',
              state: videoDetails.status?.state,
              pctComplete: videoDetails.status?.pctComplete,
              readyToStream: videoDetails.readyToStream,
            };
            
            console.log('[ContentController] ⏳ Video not ready yet, returning processing status:', processingResponse);
            res.send(JSON.stringify(processingResponse));
            return;
          }
        } catch (statusError: any) {
          // If we can't check status (404 = video doesn't exist yet), return processing status
          if (statusError.response?.status === 404 || statusError.response?.status === 400) {
            console.log('[ContentController] ⏳ Video not found in Cloudflare yet (still uploading), returning processing status');
            const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Access-Control-Allow-Origin': frontendUrl,
              'Access-Control-Allow-Credentials': 'true',
              'X-Processing-Status': 'uploading',
            };
            
            res.status(202); // Accepted - video is still uploading/processing
            res.set(headers);
            
            const processingResponse = {
              status: 'processing',
              message: 'Video is still being uploaded and processed',
              state: 'uploading',
              pctComplete: null,
              readyToStream: false,
            };
            
            res.send(JSON.stringify(processingResponse));
            return;
          }
          // For other errors, log but continue to try streaming
          console.warn('[ContentController] ⚠️ Failed to check video status, continuing anyway:', statusError.message);
        }
      }

      const result = await this.storageService.getMediaStream(filePath, range);

     
    
      // ========================================
      if ('playbackUrl' in result && 'dashUrl' in result) {
        
        
        // Instead of returning JSON, stream the HLS manifest directly
        // This hides Cloudflare URLs completely
        const maxRetries = 3;
        
        // Retry logic for expired URLs
        for (let attempt = 0; attempt < maxRetries; attempt++) {
          try {
            // Check if URL is expired
            if (result.expiresAt && Date.now() >= result.expiresAt) {
              console.log('[ContentController] ⚠️ URL expired, regenerating...');
              // Regenerate signed URL
              const newResult = await this.storageService.generateCloudflareSignedUrl(
                filePath,
                3600, // 1 hour expiry
              );
              if ('playbackUrl' in newResult) {
                result.playbackUrl = newResult.playbackUrl;
                result.expiresAt = newResult.expiresAt;
                console.log('[ContentController] Regenerated URL:', result.playbackUrl);
              }
            }

            const manifestResponse = await axios.get(result.playbackUrl, {
              responseType: 'text',
              timeout: 30000,
              headers: {
                'User-Agent': userAgent || 'Mozilla/5.0',
              },
            });
            
            const manifestContent = manifestResponse.data as string;
          
            const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
            
            // Extract base URL from Cloudflare playback URL for constructing variant URLs
            const cloudflareBaseMatch = result.playbackUrl.match(/^(https:\/\/[^\/]+\/[^\/]+)/);
            const cloudflareBase = cloudflareBaseMatch ? cloudflareBaseMatch[1] : '';
            
            // Rewrite manifest URLs to use our proxy endpoints
            const rewrittenManifest = manifestContent
              .split('\n')
              .map(line => {
                const trimmedLine = line.trim();
                
                // Handle EXT-X-MEDIA URI tags (audio track playlists)
                if (trimmedLine.startsWith('#EXT-X-MEDIA') && trimmedLine.includes('URI=')) {
                  // Extract URI from EXT-X-MEDIA tag
                  const uriMatch = trimmedLine.match(/URI="([^"]+)"/);
                  if (uriMatch && uriMatch[1]) {
                    const uriValue = uriMatch[1].trim();
                    // If it's a variant playlist file, rewrite it
                    if (uriValue.endsWith('.m3u8') && uriValue !== 'video.m3u8' && (uriValue.includes('stream_') || uriValue.match(/^stream[^_]/))) {
                      const encodedVariant = encodeURIComponent(uriValue);
                      const newUri = `${frontendUrl}/api/content/${contentId}/stream/hls?variant=${encodedVariant}`;
                      return trimmedLine.replace(/URI="[^"]+"/, `URI="${newUri}"`);
                    }
                  }
                  return line;
                }
                
                // Skip other comments and empty lines
                if (trimmedLine.startsWith('#') || !trimmedLine) {
                  return line;
                }
                
                // Handle absolute URLs (could be variant playlists or segments)
                if (trimmedLine.startsWith('http://') || trimmedLine.startsWith('https://')) {
                  // Check if it's a variant playlist (ends with .m3u8) or segment
                  if (trimmedLine.includes('/manifest/video.m3u8') || trimmedLine.endsWith('.m3u8')) {
                    // It's a variant playlist - extract variant name and rewrite to our HLS proxy with variant param
                    try {
                      const urlObj = new URL(trimmedLine);
                      const pathParts = urlObj.pathname.split('/');
                      // Find variant filename (e.g., stream_t2f896384419f96c87582f258517285dc_r1374435982.m3u8)
                      const variantFile = pathParts[pathParts.length - 1]?.trim();
                      if (variantFile && variantFile.endsWith('.m3u8') && variantFile !== 'video.m3u8') {
                        // It's a specific variant - add variant parameter (trim and encode)
                        const cleanVariant = variantFile.trim();
                        return `${frontendUrl}/api/content/${contentId}/stream/hls?variant=${encodeURIComponent(cleanVariant)}`;
                      }
                      // Master playlist or default - use base HLS endpoint
                      return `${frontendUrl}/api/content/${contentId}/stream/hls`;
                    } catch (urlError) {
                      console.warn('[ContentController] Failed to parse variant URL:', trimmedLine);
                      return `${frontendUrl}/api/content/${contentId}/stream/hls`;
                    }
                  } else {
                    // It's a segment URL - extract path and rewrite to segment proxy
                    try {
                      const urlObj = new URL(trimmedLine);
                      const pathParts = urlObj.pathname.split('/');
                      // Find the segment path (everything after the token)
                      const tokenIndex = pathParts.findIndex(p => p.length > 50); // Token is usually long
                      if (tokenIndex >= 0 && tokenIndex < pathParts.length - 1) {
                        const segmentPath = pathParts.slice(tokenIndex + 1).join('/');
                        return `${frontendUrl}/api/content/${contentId}/stream/segment?path=${encodeURIComponent(segmentPath)}`;
                      }
                    } catch (urlError) {
                      // If URL parsing fails, return original line
                      console.warn('[ContentController] Failed to parse URL:', trimmedLine);
                    }
                  }
                } else if (trimmedLine && !trimmedLine.startsWith('/')) {
                  // Relative URL (segment or variant playlist)
                  // If it ends with .m3u8, it's a variant playlist
                  if (trimmedLine.endsWith('.m3u8')) {
                    // Check if it's a variant (not the master)
                    // Handle both stream_ format and any .m3u8 file that's not video.m3u8
                    if (trimmedLine !== 'video.m3u8' && (trimmedLine.includes('stream_') || trimmedLine.match(/^stream[^_]/))) {
                      // Trim whitespace and properly encode the variant filename
                      const cleanVariant = trimmedLine.trim();
                      const encodedVariant = encodeURIComponent(cleanVariant);
                      return `${frontendUrl}/api/content/${contentId}/stream/hls?variant=${encodedVariant}`;
                    }
                    return `${frontendUrl}/api/content/${contentId}/stream/hls`;
                  } else {
                    // It's a segment - construct proxy URL
                    // Trim whitespace and encode
                    const cleanSegment = trimmedLine.trim();
                    return `${frontendUrl}/api/content/${contentId}/stream/segment?path=${encodeURIComponent(cleanSegment)}`;
                  }
                }
                
                return line;
              })
              .join('\n');
            

            
            // IMPORTANT: Set headers BEFORE sending response
            // Include thumbnailUrl in response header so frontend can extract it
            // Allow short-term caching (5 seconds) for HLS manifests to reduce redundant requests
            // This is safe because manifests don't change frequently, and signed URLs are cached server-side
            const headers: Record<string, string> = {
              'Content-Type': 'application/vnd.apple.mpegurl',
              'Cache-Control': 'private, max-age=5, must-revalidate', // 5 second cache for manifests
              'Access-Control-Allow-Origin': frontendUrl,
              'Access-Control-Allow-Credentials': 'true',
              'X-Content-Type-Options': 'nosniff',
            };
            
            // Add thumbnail URL to header if available
            if (result.thumbnailUrl) {
              headers['X-Thumbnail-Url'] = result.thumbnailUrl;
            }
            
            res.set(headers);

            res.send(rewrittenManifest);
            return; // Return undefined to prevent NestJS from trying to serialize
          } catch (error: any) {
            
            console.error('[ContentController] Error details:', {
              status: error.response?.status,
              statusText: error.response?.statusText,
              data: error.response?.data,
            });
            
            // If it's a 404 (video not ready yet), return processing status
            if (error.response?.status === 404) {
              console.log('[ContentController] ⏳ Video not found in Cloudflare (still processing), returning processing status', {
                attempt: attempt + 1,
                status: error.response?.status,
              });
              
              const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
              const headers: Record<string, string> = {
          'Content-Type': 'application/json',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Access-Control-Allow-Origin': frontendUrl,
          'Access-Control-Allow-Credentials': 'true',
                'X-Processing-Status': 'processing',
              };
              
              res.status(202); // Accepted - video is still processing
              res.set(headers);
              
              const processingResponse = {
                status: 'processing',
                message: 'Video is still being processed by Cloudflare',
                state: 'processing',
                pctComplete: null,
                readyToStream: false,
              };
              
              res.send(JSON.stringify(processingResponse));
              return;
            }
            
            // If it's a 403/401 (expired token), try regenerating
            if (error.response?.status === 403 || error.response?.status === 401) {
              console.log('[ContentController] ⚠️ Token expired, regenerating...', {
                attempt: attempt + 1,
                status: error.response?.status,
              });
              
              if (attempt < maxRetries - 1) {
                // Regenerate signed URL
                try {
                  const newResult = await this.storageService.generateCloudflareSignedUrl(
                    filePath,
                    3600, // 1 hour expiry
                  );
                  if ('playbackUrl' in newResult) {
                    result.playbackUrl = newResult.playbackUrl;
                    result.expiresAt = newResult.expiresAt;
                   
                  }
                } catch (regenerateError) {
                  console.error('[ContentController] Failed to regenerate URL:', regenerateError);
                }
                await new Promise(resolve => setTimeout(resolve, 500));
                continue;
              }
            }
            
            // For other errors or max retries reached
            if (attempt === maxRetries - 1) {
              console.error('[ContentController] ❌ Failed to stream HLS after all retries');
              
              // If it's still a 404, return processing status instead of error
              if (error.response?.status === 404) {
                const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
                const headers: Record<string, string> = {
                  'Content-Type': 'application/json',
                  'Cache-Control': 'no-cache, no-store, must-revalidate',
                  'Access-Control-Allow-Origin': frontendUrl,
                  'Access-Control-Allow-Credentials': 'true',
                  'X-Processing-Status': 'processing',
                };
                
                res.status(202); // Accepted - video is still processing
                res.set(headers);
                
                const processingResponse = {
                  status: 'processing',
                  message: 'Video is still being processed by Cloudflare. Please try again in a few moments.',
                  state: 'processing',
                  pctComplete: null,
                  readyToStream: false,
                };
                
                res.send(JSON.stringify(processingResponse));
                return;
              }
              
              throw new InternalServerErrorException(`Failed to load video stream: ${error.message}`);
            }
          }
        }
        
        throw new InternalServerErrorException('Failed to load video stream after retries');
      }
      const streamResult = result as any;
      if (!streamResult.stream) {
        console.error('[ContentController] ❌ No stream found in result:', streamResult);
        throw new NotFoundException('Media stream not available');
      }
      const headers: Record<string, string> = {
        'Content-Type': streamResult.contentType,
        'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': "default-src 'none'; media-src 'self'; img-src 'self'",
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Content-Disposition': 'inline',
        'Access-Control-Allow-Origin': this.configService.getOrThrow<string>('FRONTEND_URL'),
        'Access-Control-Allow-Credentials': 'true',
        'Vary': 'Referer, User-Agent, Authorization',
      };

      if (fileMediaType === 'video' || fileMediaType === 'audio') {
        headers['Accept-Ranges'] = streamResult.acceptRanges || 'bytes';
        if (range && streamResult.contentRange) {
          res.status(206);
          headers['Content-Range'] = streamResult.contentRange;
        }
      }
      if (
        streamResult.contentLength &&
        !isNaN(streamResult.contentLength) &&
        streamResult.contentLength > 0
      ) {
        headers['Content-Length'] = streamResult.contentLength.toString();
      }
      res.set(headers);
      return new StreamableFile(streamResult.stream);
    } catch (error) {
      console.error('[ContentController] ❌ Error serving content media:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        contentId,
        filePath,
        fileMediaType,
        errorName: error instanceof Error ? error.name : typeof error,
      });
      
      // If it's already a NestJS exception, re-throw it
      if (error && typeof error === 'object' && 'getStatus' in error) {
        throw error;
      }
      
      // Otherwise, wrap it in NotFoundException
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new NotFoundException(`Failed to load media: ${errorMessage}`);
    }
  }
 
 
  @Get(':id/stream/hls')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  @Throttle({ default: { limit: 200, ttl: 60000 } })
  async proxyHlsStream(
    @Param('id') contentId: string,
    @Query('variant') variant: string,
    @Req() req: Request,
    @Headers('referer') referer: string,
    @Res() res: Response,
  ) {
    return this.proxyCloudflareStream(contentId, 'hls', referer, req, res, variant);
  }

  // ========================================
  // Proxy DASH Stream (Hides Cloudflare URLs)
  // ========================================
  @Get(':id/stream/dash')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  @Throttle({ default: { limit: 200, ttl: 60000 } })
  async proxyDashStream(
    @Param('id') contentId: string,
    @Req() req: Request,
    @Headers('referer') referer: string,
    @Res() res: Response,
  ) {
    return this.proxyCloudflareStream(contentId, 'dash', referer, req, res);
  }

  // ========================================
  // Proxy HLS Segment (Hides Cloudflare URLs)
  // ========================================
  @Get(':id/stream/segment')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN, UserRole.CREATOR, UserRole.ADMIN)
  @Throttle({ default: { limit: 500, ttl: 60000 } })
  async proxyHlsSegment(
    @Param('id') contentId: string,
    @Query('path') segmentPath: string,
    @Req() req: Request,
    @Headers('referer') referer: string,
    @Res() res: Response,
  ) {
    const jwt = req.user as JwtPayload;
    const viewerId = jwt.sub;
    const clientIp = this.getClientIp(req);
    const allowedOrigins = [this.configService.get('FRONTEND_URL')].filter(
      (origin): origin is string => Boolean(origin),
    );

    // Security check: Referer
    if (
      !referer ||
      !allowedOrigins.some((origin) => referer.startsWith(origin))
    ) {
      throw new ForbiddenException('403 Forbidden');
    }

    // Get content and verify access
    const content = await this.contentService.findById(contentId);
    if (!content) {
      throw new NotFoundException('Content not found');
    }

    // Verify access for PPV content
    if (content.visibilityFor === ContentVisibility.PPV) {
      const hasPurchased = await this.contentService.hasPurchasedContent(
        viewerId,
        content.id,
      );

      if (viewerId !== content.userId && !hasPurchased) {
        throw new ForbiddenException(
          'You must purchase this content to access it.',
        );
      }
    }

    // Get file path
    const targetUrl = content.mediaUrl;
    if (!targetUrl || !targetUrl.startsWith('cloudflare://')) {
      throw new NotFoundException('Cloudflare stream not found');
    }

    const filePath = targetUrl;
    const maxRetries = 3;

    // Retry logic for expired URLs
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Generate signed URL
        const signedUrls = await this.storageService.generateCloudflareSignedUrl(
          filePath,
          3600, // 1 hour expiry
        );

        // Extract base path from playback URL
        const playbackBaseMatch = signedUrls.playbackUrl.match(/^(https:\/\/[^\/]+\/[^\/]+)/);
        const playbackBase = playbackBaseMatch ? playbackBaseMatch[1] : '';
        
        // Construct segment URL
        const segmentUrl = `${playbackBase}/${segmentPath}`;

        // Check if URL is expired
        if (signedUrls.expiresAt && Date.now() >= signedUrls.expiresAt) {
          console.log('[ContentController] ⚠️ URL expired, regenerating segment...');
          continue;
        }

        // Proxy the segment request
        const response = await axios.get(segmentUrl, {
          responseType: 'stream',
          timeout: 30000,
          headers: {
            'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0',
          },
        });

        // Set appropriate headers
        res.set({
          'Content-Type': 'video/mp2t', // HLS segments are typically MPEG-TS
          'Cache-Control': 'public, max-age=3600',
          'Access-Control-Allow-Origin': this.configService.getOrThrow<string>('FRONTEND_URL'),
          'Access-Control-Allow-Credentials': 'true',
        });

        // Pipe the stream to response
        response.data.pipe(res);

        return;
      } catch (error: any) {
        // If it's a 403/401 (expired token), try regenerating
        if (error.response?.status === 403 || error.response?.status === 401) {
          if (attempt < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
          }
        }

        if (attempt === maxRetries - 1) {
          console.error('[ContentController] ❌ Failed to proxy segment:', error.message);
          throw new InternalServerErrorException('Failed to load video segment');
        }
      }
    }

    throw new InternalServerErrorException('Failed to load video segment after retries');
  }

  // ========================================
  // Helper: Proxy Cloudflare Stream
  // ========================================
  private async proxyCloudflareStream(
    contentId: string,
    streamType: 'hls' | 'dash',
    referer: string,
    req: Request,
    res: Response,
    variant?: string,
  ) {
    console.log('[ContentController] proxyCloudflareStream called:', {
      contentId,
      streamType,
      variant: variant || 'master',
      referer,
    });
    
    const jwt = req.user as JwtPayload;
    const viewerId = jwt.sub;
    const clientIp = this.getClientIp(req);
    const allowedOrigins = [this.configService.get('FRONTEND_URL')].filter(
      (origin): origin is string => Boolean(origin),
    );

    // Security check: Referer
    if (
      !referer ||
      !allowedOrigins.some((origin) => referer.startsWith(origin))
    ) {
      console.error('[ContentController] Referer check failed:', { referer, allowedOrigins });
      throw new ForbiddenException('403 Forbidden');
    }

    // Get content and verify access
    const content = await this.contentService.findById(contentId);
    if (!content) {
      throw new NotFoundException('Content not found');
    }

    // Verify access for PPV content
    if (content.visibilityFor === ContentVisibility.PPV) {
      const hasPurchased = await this.contentService.hasPurchasedContent(
        viewerId,
        content.id,
      );

      if (viewerId !== content.userId && !hasPurchased) {
        throw new ForbiddenException(
          'You must purchase this content to access it.',
        );
      }
    }

    // Get file path
    const targetUrl = content.mediaUrl;
    if (!targetUrl || !targetUrl.startsWith('cloudflare://')) {
      throw new NotFoundException('Cloudflare stream not found');
    }

    const filePath = targetUrl;
    const maxRetries = 3;
    let lastError: any;

    // Retry logic for expired URLs
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Generate signed URL (will regenerate if expired)
        const signedUrls = await this.storageService.generateCloudflareSignedUrl(
          filePath,
          3600, // 1 hour expiry
        );

        const cloudflareUrl = streamType === 'hls' 
          ? signedUrls.playbackUrl 
          : signedUrls.dashUrl;

        // Check if URL is expired
        if (signedUrls.expiresAt && Date.now() >= signedUrls.expiresAt) {
          console.log('[ContentController] ⚠️ URL expired, regenerating...');
          continue; // Retry with new URL
        }

        // For HLS, we need to rewrite the manifest to proxy segment URLs
        if (streamType === 'hls') {
          // If variant is specified, fetch the specific variant playlist
          // Otherwise, fetch the master playlist
          let manifestUrl = cloudflareUrl;
          if (variant) {
            console.log('[ContentController] Processing variant request:', {
              rawVariant: variant,
              contentId,
            });
            
            // Decode the variant parameter (it comes URL-encoded from the query string)
            let decodedVariant: string;
            try {
              decodedVariant = decodeURIComponent(variant);
              console.log('[ContentController] Decoded variant:', decodedVariant);
            } catch (decodeError) {
              console.error('[ContentController] Failed to decode variant:', variant, decodeError);
              throw new BadRequestException(`Invalid variant parameter: ${variant}`);
            }
            
            // Trim any whitespace that might have been introduced
            const cleanVariant = decodedVariant.trim();
            
            if (!cleanVariant || !cleanVariant.endsWith('.m3u8')) {
              console.error('[ContentController] Invalid variant format:', {
                cleanVariant,
                endsWithM3u8: cleanVariant.endsWith('.m3u8'),
                isEmpty: !cleanVariant,
              });
              throw new BadRequestException(`Invalid variant format: ${cleanVariant}`);
            }
            
            // Construct variant playlist URL
            // Extract the directory path from the master playlist URL
            // Master URL format: https://customer-xxx.cloudflarestream.com/manifest/video.m3u8?token=...
            // Variant URL should be: https://customer-xxx.cloudflarestream.com/manifest/stream_xxx.m3u8?token=...
            try {
              const masterUrlObj = new URL(cloudflareUrl);
              const masterPathParts = masterUrlObj.pathname.split('/');
              // Remove the filename (video.m3u8) and keep the directory path
              masterPathParts.pop();
              const manifestDir = masterPathParts.join('/');
              
              // Construct variant URL with same query params (token) as master
              manifestUrl = `${masterUrlObj.origin}${manifestDir}/${cleanVariant}${masterUrlObj.search}`;
              
              console.log('[ContentController] Constructed variant URL:', {
                masterUrl: cloudflareUrl,
                variant: cleanVariant,
                variantUrl: manifestUrl,
              });
            } catch (urlError) {
              console.error('[ContentController] Failed to parse master URL:', cloudflareUrl, urlError);
              // Fallback to simple base extraction
              const baseMatch = cloudflareUrl.match(/^(https:\/\/[^\/]+\/[^\/]+)/);
              const base = baseMatch ? baseMatch[1] : '';
              
              if (!base) {
                console.error('[ContentController] Failed to extract base URL from:', cloudflareUrl);
                throw new InternalServerErrorException('Failed to construct variant URL');
              }
              
              manifestUrl = `${base}/${cleanVariant}`;
            }
            console.log('[ContentController] Fetching variant playlist:', {
              originalVariant: variant,
              decodedVariant: cleanVariant,
              manifestUrl,
            });
          } else {
            console.log('[ContentController] Fetching master playlist:', manifestUrl);
          }
          
          let response;
          try {
            console.log('[ContentController] Attempting to fetch manifest:', manifestUrl);
            response = await axios.get(manifestUrl, {
              responseType: 'text',
              timeout: 30000,
              headers: {
                'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0',
              },
            });
            console.log('[ContentController] Successfully fetched manifest, status:', response.status);
          } catch (fetchError: any) {
            const errorStatus = fetchError.response?.status;
            const errorData = fetchError.response?.data;
            
            console.error('[ContentController] Failed to fetch manifest:', {
              manifestUrl,
              variant: variant || 'master',
              status: errorStatus,
              statusText: fetchError.response?.statusText,
              message: fetchError.message,
              errorData: typeof errorData === 'string' ? errorData.substring(0, 200) : errorData,
            });
            
            // If it's a 404 and we're fetching a variant, the variant might not exist
            if (errorStatus === 404 && variant) {
              console.error('[ContentController] Variant playlist not found, returning 400');
              throw new BadRequestException(`Variant playlist not found: ${variant}`);
            }
            
            // If it's a 400, pass it through
            if (errorStatus === 400) {
              const errorMessage = typeof errorData === 'string' ? errorData : errorData?.message || 'Bad request';
              throw new BadRequestException(`Failed to fetch variant: ${errorMessage}`);
            }
            
            // Re-throw to be handled by outer retry logic
            throw fetchError;
          }

          // Rewrite manifest URLs to use Next.js proxy
          // Use frontend URL for Next.js API routes
          const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
          const manifestContent = response.data as string;
          
          console.log('[ContentController] Successfully fetched manifest, length:', manifestContent.length, 'variant:', variant || 'master');
          
          // Rewrite URLs in manifest to point to Next.js proxy
          // If variant is specified, we're rewriting a variant playlist (only segments)
          // If no variant, we're rewriting the master playlist (variants and segments)
          const rewrittenManifest = manifestContent
            .split('\n')
            .map(line => {
              const trimmedLine = line.trim();
              
              // Handle EXT-X-MEDIA URI tags (audio track playlists)
              if (trimmedLine.startsWith('#EXT-X-MEDIA') && trimmedLine.includes('URI=')) {
                // Extract URI from EXT-X-MEDIA tag
                const uriMatch = trimmedLine.match(/URI="([^"]+)"/);
                if (uriMatch && uriMatch[1]) {
                  const uriValue = uriMatch[1].trim();
                  // If it's a variant playlist file, rewrite it
                  if (uriValue.endsWith('.m3u8') && uriValue !== 'video.m3u8' && (uriValue.includes('stream_') || uriValue.match(/^stream[^_]/))) {
                    const encodedVariant = encodeURIComponent(uriValue);
                    const newUri = `${frontendUrl}/api/content/${contentId}/stream/hls?variant=${encodedVariant}`;
                    return trimmedLine.replace(/URI="[^"]+"/, `URI="${newUri}"`);
                  }
                }
                return line;
              }
              
              // Skip other comments and empty lines
              if (trimmedLine.startsWith('#') || !trimmedLine) {
                return line;
              }
              
              // If we're processing a variant playlist, only rewrite segments (not variant URLs)
              if (variant) {
                // Variant playlist - only rewrite segment URLs
                if (trimmedLine.startsWith('http://') || trimmedLine.startsWith('https://')) {
                  // Absolute segment URL - rewrite to segment proxy
                  try {
                    const urlObj = new URL(trimmedLine);
                    const pathParts = urlObj.pathname.split('/');
                    const tokenIndex = pathParts.findIndex(p => p.length > 50);
                    if (tokenIndex >= 0 && tokenIndex < pathParts.length - 1) {
                      const segmentPath = pathParts.slice(tokenIndex + 1).join('/');
                      return `${frontendUrl}/api/content/${contentId}/stream/segment?path=${encodeURIComponent(segmentPath)}`;
                    }
                  } catch (urlError) {
                    console.warn('[ContentController] Failed to parse segment URL:', trimmedLine);
                  }
                } else if (trimmedLine && !trimmedLine.startsWith('/') && !trimmedLine.endsWith('.m3u8')) {
                  // Relative segment URL
                  return `${frontendUrl}/api/content/${contentId}/stream/segment?path=${encodeURIComponent(trimmedLine)}`;
                }
                // Keep variant URLs and other lines as-is in variant playlists
                return line;
              } else {
                // Master playlist - rewrite both variant URLs and segment URLs
                if (trimmedLine.startsWith('http://') || trimmedLine.startsWith('https://')) {
                  // Check if it's a variant playlist (ends with .m3u8) or segment
                  if (trimmedLine.includes('/manifest/video.m3u8') || trimmedLine.endsWith('.m3u8')) {
                    // It's a variant playlist - extract variant name and rewrite to Next.js HLS proxy with variant param
                    try {
                      const urlObj = new URL(trimmedLine);
                      const pathParts = urlObj.pathname.split('/');
                      const variantFile = pathParts[pathParts.length - 1]?.trim();
                      if (variantFile && variantFile.endsWith('.m3u8') && variantFile !== 'video.m3u8') {
                        // Trim and encode the variant filename
                        const cleanVariant = variantFile.trim();
                        return `${frontendUrl}/api/content/${contentId}/stream/hls?variant=${encodeURIComponent(cleanVariant)}`;
                      }
                      return `${frontendUrl}/api/content/${contentId}/stream/hls`;
                    } catch (urlError) {
                      return `${frontendUrl}/api/content/${contentId}/stream/hls`;
                    }
                  } else {
                    // It's a segment URL - extract path and rewrite to Next.js segment proxy
                    try {
                      const urlObj = new URL(trimmedLine);
                      const pathParts = urlObj.pathname.split('/');
                      const tokenIndex = pathParts.findIndex(p => p.length > 50);
                      if (tokenIndex >= 0 && tokenIndex < pathParts.length - 1) {
                        const segmentPath = pathParts.slice(tokenIndex + 1).join('/');
                        return `${frontendUrl}/api/content/${contentId}/stream/segment?path=${encodeURIComponent(segmentPath)}`;
                      }
                    } catch (urlError) {
                      console.warn('[ContentController] Failed to parse URL:', trimmedLine);
                    }
                  }
                } else if (trimmedLine && !trimmedLine.startsWith('/')) {
                  // Relative URL (segment or variant playlist)
                  if (trimmedLine.endsWith('.m3u8')) {
                    // Variant playlist
                    // Handle both stream_ format and any .m3u8 file that's not video.m3u8
                    if (trimmedLine !== 'video.m3u8' && (trimmedLine.includes('stream_') || trimmedLine.match(/^stream[^_]/))) {
                      // Ensure we properly encode the variant filename
                      const encodedVariant = encodeURIComponent(trimmedLine.trim());
                      return `${frontendUrl}/api/content/${contentId}/stream/hls?variant=${encodedVariant}`;
                    }
                    return `${frontendUrl}/api/content/${contentId}/stream/hls`;
                  } else {
                    // Segment - trim and encode
                    const cleanSegment = trimmedLine.trim();
                    return `${frontendUrl}/api/content/${contentId}/stream/segment?path=${encodeURIComponent(cleanSegment)}`;
                  }
                }
              }
              
              return line;
            })
            .join('\n');

          console.log('[ContentController] ✅ Rewritten manifest, length:', rewrittenManifest.length);
          
          // Set appropriate headers
          res.set({
            'Content-Type': 'application/vnd.apple.mpegurl',
            'Cache-Control': 'private, no-cache, no-store, must-revalidate',
            'Access-Control-Allow-Origin': this.configService.getOrThrow<string>('FRONTEND_URL'),
            'Access-Control-Allow-Credentials': 'true',
            'X-Content-Type-Options': 'nosniff',
          });

          console.log('[ContentController] ✅ Sending HLS manifest response');
          res.send(rewrittenManifest);
          return; // Important: return to prevent further execution
        } else {
          // For DASH, proxy directly (DASH URLs are usually absolute)
          const response = await axios.get(cloudflareUrl, {
            responseType: 'stream',
            timeout: 30000,
            headers: {
              'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0',
            },
          });

          // Set appropriate headers
          res.set({
            'Content-Type': 'application/dash+xml',
            'Cache-Control': 'private, no-cache, no-store, must-revalidate',
            'Access-Control-Allow-Origin': this.configService.getOrThrow<string>('FRONTEND_URL'),
            'Access-Control-Allow-Credentials': 'true',
            'X-Content-Type-Options': 'nosniff',
          });

          // Pipe the stream to response
          response.data.pipe(res);
        }

        console.log('[ContentController] ✅ Proxying Cloudflare stream:', {
          contentId,
          streamType,
          attempt: attempt + 1,
        });

        return;
      } catch (error: any) {
        lastError = error;
        
        // If it's a 403/401 (expired token), try regenerating
        if (error.response?.status === 403 || error.response?.status === 401) {
          console.log('[ContentController] ⚠️ Token expired, regenerating...', {
            attempt: attempt + 1,
            status: error.response?.status,
          });
          
          if (attempt < maxRetries - 1) {
            // Wait a bit before retry
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
          }
        }

        // For other errors or max retries reached
        if (attempt === maxRetries - 1) {
          console.error('[ContentController] ❌ Failed to proxy stream:', error.message);
          throw new InternalServerErrorException('Failed to load video stream');
        }
      }
    }

    throw new InternalServerErrorException('Failed to load video stream after retries');
  }
 
  // ========================================
  // 🔧 Helper: Get Real Client IP
  // ========================================
  private getClientIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (req.headers['x-real-ip'] as string) ||
      req.socket.remoteAddress ||
      'unknown'
    );
  }
}
