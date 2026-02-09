import { 
  BadRequestException,
  forwardRef, 
  Inject, 
  Injectable, 
  InternalServerErrorException, 
  NotFoundException 
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  S3Client, 
  PutObjectCommand, 
  GetObjectCommand, 
  HeadObjectCommand, 
  DeleteObjectCommand 
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { 
  existsSync, 
  mkdirSync, 
  renameSync, 
  unlinkSync, 
  createReadStream, 
  statSync 
} from 'fs';
import { join, extname } from 'path';
import { Readable } from 'stream';
import * as crypto from 'crypto';
import type { Multer } from 'multer';
import { UserService } from 'src/modules/user/application/user.service';
import * as https from 'https';
import * as tus from 'tus-js-client';
import axios from 'axios';
export interface UploadResult {
  url: string; 
  filename: string; 
  storage: 'local' | 's3' | 'cloudflare';
  cloudflareUid?: string; 
}
export interface StreamResult {
  stream: Readable;
  contentType: string;
  contentLength?: number;
  acceptRanges?: string;
  contentRange?: string;
  statusCode?: number;
}

export interface CloudflareSignedUrlResult {
  playbackUrl: string;
  thumbnailUrl: string;
  dashUrl: string;
  expiresAt: number;
}

interface TokenPayload {
  filePath: string;
  userId?: string;
  ip?: string;
  userAgent?: string;
  exp: number;
}

interface TokenVerification {
  valid: boolean;
  reason?: string;
}

interface CloudflareStreamResponse {
  result: {
    uid: string;
    status: {
      state: string;
      pctComplete?: string;
    };
    playback?: {
      hls: string;
      dash: string;
    };
    preview?: string;
    thumbnail?: string;
    thumbnailTimestampPct?: number;
    readyToStream?: boolean;
    requireSignedURLs?: boolean;
    allowedOrigins?: string[];
    created?: string;
    modified?: string;
    size?: number;
    duration?: number;
  };
  success: boolean;
  errors: any[];
  messages: any[];
}

@Injectable()
export class StorageService {
  private s3: S3Client;
  private cloudflareUrlCache = new Map<string, { result: CloudflareSignedUrlResult; timestamp: number }>();
  private readonly CACHE_TTL = 30000; // 30 seconds cache
  private readonly storageMode: 'local' | 's3';
  private readonly secret = process.env.IMAGE_TOKEN_SECRET;
  private readonly tokenExpiry = 60; // 1 minute
  private readonly imageExpiry = 60; // 1 minute in seconds
  private usedTokens = new Map<string, number>();
  private imageIdMap = new Map<string, { 
    filePath: string; 
    expiresAt: number; 
    mediaType: 'image' | 'video' | 'audio'; 
    cloudflareUid?: string 
  }>();
  private readonly cloudflareAccountId: string;
  private readonly cloudflareApiToken: string;
  constructor(
    private configService: ConfigService,
    @Inject(forwardRef(() => UserService))
    private readonly userService: UserService,
  ) {
    const nodeEnv = this.configService.get('NODE_ENV');
    this.storageMode = nodeEnv === 'production' ? 's3' : 'local';
    this.cloudflareAccountId = this.configService.get('CLOUDFLARE_ACCOUNT_ID')!;
    this.cloudflareApiToken = this.configService.get('CLOUDFLARE_API_TOKEN')!;
    if (this.storageMode === 's3') {
      this.s3 = new S3Client({
        region: this.configService.get('AWS_REGION')!,
        credentials: {
          accessKeyId: this.configService.get('AWS_ACCESS_KEY_ID')!,
          secretAccessKey: this.configService.get('AWS_SECRET_ACCESS_KEY')!,
        },
      });
    }
setInterval(() => {
      this.cleanupUsedTokens();
      this.cleanupExpiredMediaIds();
    }, 30000); 
  }
  async uploadToCloudflareStream(s3Key: string): Promise<string> {
    const maxRetries = 3;
    const baseRetryDelay = 2000;
    let lastError: Error | null = null;
    const bucket = this.configService.get<string>('S3_BUCKET');
    if (!bucket) {
      throw new InternalServerErrorException('S3_BUCKET not configured');
    }
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      let uploadUid: string | null = null;
      let uploadSucceeded = false;
      try {
        const result = await new Promise<{ uid: string }>(async (resolve, reject) => {
          const s3Object = await this.s3.send(
            new GetObjectCommand({ Bucket: bucket, Key: s3Key }),
          );
          if (!s3Object.Body) {
            reject(new Error('Empty S3 object body'));
            return;
          }
          const chunks: Buffer[] = [];
          for await (const chunk of s3Object.Body as Readable) {
            chunks.push(chunk as Buffer);
          }
          const fileBuffer = Buffer.concat(chunks);
          let completed = false;
          const upload = new tus.Upload(fileBuffer, {
            endpoint: `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream`,
            headers: {
              Authorization: `Bearer ${this.cloudflareApiToken}`,
            },
            chunkSize: 50 * 1024 * 1024, // 50MB
            retryDelays: [0, 1000, 3000, 5000],
            metadata: {
              name: s3Key,
              filetype: s3Object.ContentType || 'video/mp4',
              requiresignedurls: 'true', 
            },
            onError: (error) => {
              if (completed) return;
              completed = true;
              reject(new Error(`TUS upload failed: ${error.message}`));
            },
            onProgress: (bytesUploaded, bytesTotal) => {
              const pct = ((bytesUploaded / bytesTotal) * 100).toFixed(2);
            },
            onSuccess: () => {
              if (completed) return;
              completed = true;
              const uploadUrl = upload.url;
              const uid = uploadUrl?.split('/').pop();
              if (!uid) {
                reject(new Error('Upload completed but UID not found'));
                return;
              }
              uploadUid = uid;
              uploadSucceeded = true;
              resolve({ uid });
            },
          });
          upload.start();
        });
        await this.enableSignedURLs(result.uid);
        return result.uid;

      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (!uploadSucceeded && uploadUid) {
          try {
            await axios.delete(
              `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uploadUid}`,
              {
                headers: {
                  Authorization: `Bearer ${this.cloudflareApiToken}`,
                },
              },
            );
          } catch (deleteError) {
            console.warn(
              `[StorageService] ⚠️ Failed to delete incomplete upload ${uploadUid}`,
            );
          }
        }
        if (attempt === maxRetries) {
          break;
        }
        const delay =
          baseRetryDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw new InternalServerErrorException(
      `Failed to upload to Cloudflare Stream after ${maxRetries} attempts: ${
        lastError?.message || 'Unknown error'
      }`,
    );
  }
  private async enableSignedURLs(uid: string): Promise<void> {
    try {
      await axios.post(
        `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uid}`,
        {
          requireSignedURLs: true,
        },
        {
          headers: {
            Authorization: `Bearer ${this.cloudflareApiToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
    } catch (error: any) {
      console.error('[StorageService] ⚠️ Failed to enable signed URLs:', error.message);
    }
  }
async generateCloudflareSignedUrl(
  uid: string,
  expiresInSeconds: number = 60,
): Promise<CloudflareSignedUrlResult> {
  try {
    uid = uid.replace('cloudflare://', '').split('?')[0].trim();
    
    // Check cache first - use UID only as key since expiry time varies
    const cacheKey = uid;
    const cached = this.cloudflareUrlCache.get(cacheKey);
    if (cached) {
      const age = Date.now() - cached.timestamp;
      // Use cached URL if it's still valid and not expired (with 5 second buffer)
      if (age < this.CACHE_TTL && cached.result.expiresAt && Date.now() < cached.result.expiresAt - 5000) {
        
        return cached.result;
      } else {
         this.cloudflareUrlCache.delete(cacheKey);
      }
    }
    
    
    
    // Step 1: Get video details to find the customer subdomain
    let videoDetailsResponse;
    try {
      videoDetailsResponse = await axios.get(
        `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uid}`,
        {
          headers: {
            Authorization: `Bearer ${this.cloudflareApiToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
    } catch (error: any) {
     
      if (error.response?.status === 404 || error.response?.status === 400) {
        
        const processingError = new Error('Video is still being processed') as any;
        processingError.isProcessing = true;
        processingError.statusCode = 202;
        throw processingError;
      }
      throw error;
    }

    if (!videoDetailsResponse.data.success) {
      throw new Error('Failed to get video details from Cloudflare');
    }
    const videoData = videoDetailsResponse.data.result;
    let customerSubdomain = '';
    if (videoData.playback?.hls) {
      const match = videoData.playback.hls.match(/customer-([a-z0-9]+)\.cloudflarestream\.com/);
      if (match) {
        customerSubdomain = match[1];
      }
    }

    if (!customerSubdomain) {
      throw new Error('Could not extract customer subdomain from video data');
    }
    const tokenResponse = await axios.post(
      `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uid}/token`,
      {
        exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
      },
      {
        headers: {
          Authorization: `Bearer ${this.cloudflareApiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );
    if (!tokenResponse.data.success) {
      throw new Error(
        `Cloudflare token API error: ${JSON.stringify(tokenResponse.data.errors)}`
      );
    }
    const signedToken = tokenResponse.data.result?.token;
    
    if (!signedToken) {
      console.error('[StorageService] ❌ No token received from Cloudflare API:', {
        response: tokenResponse.data,
        result: tokenResponse.data.result,
        uid,
      });
      throw new Error('Failed to get signed token from Cloudflare API');
    }
    
    console.log('[StorageService] ✅ Received signed token:', {
      tokenLength: signedToken.length,
      tokenPreview: signedToken.substring(0, 30) + '...',
    });
    
    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const playbackUrl = `https://customer-${customerSubdomain}.cloudflarestream.com/${signedToken}/manifest/video.m3u8`;
    const dashUrl = `https://customer-${customerSubdomain}.cloudflarestream.com/${signedToken}/manifest/video.mpd`;
    const thumbnailUrl = `https://customer-${customerSubdomain}.cloudflarestream.com/${signedToken}/thumbnails/thumbnail.jpg`;


    const result: CloudflareSignedUrlResult = {
      playbackUrl,
      thumbnailUrl,
      dashUrl,
      expiresAt: exp * 1000,
    };
    
    // Cache the result
    this.cloudflareUrlCache.set(cacheKey, {
      result,
      timestamp: Date.now(),
    });
    
    // Clean up old cache entries periodically (keep cache size reasonable)
    if (this.cloudflareUrlCache.size > 100) {
      const now = Date.now();
      for (const [key, value] of this.cloudflareUrlCache.entries()) {
        if (now - value.timestamp > this.CACHE_TTL) {
          this.cloudflareUrlCache.delete(key);
        }
      }
    }
    
    return result;
  } catch (error: any) {
    console.error(
      '[StorageService] ❌ Failed to generate signed URL:',
      error.message,
      error.response?.status,
      error.response?.data
    );
    
    // If video doesn't exist yet (404) or not ready (400), it's still being processed
    if (error.response?.status === 404 || error.response?.status === 400) {

      const processingError = new Error('Video is still being processed') as any;
      processingError.isProcessing = true;
      processingError.statusCode = 202;
      processingError.state = 'uploading';
      throw processingError;
    }
    
    // If the video doesn't require signed URLs, return unsigned URLs (shouldn't happen with requireSignedURLs enabled)
    if (error.response?.status === 403) {
      console.log('[StorageService] 🔓 Token error, but video might exist');
      // Don't fallback - just throw the error so controller can handle it
    }
    
    throw new InternalServerErrorException(`Failed to generate Cloudflare signed URL: ${error.message}`);
  }
}
  private base64UrlEncode(data: string | Buffer): string {
    const base64 =
      typeof data === 'string'
        ? Buffer.from(data).toString('base64')
        : data.toString('base64');

    return base64
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }
  async getCloudflareVideoStatus(uid: string): Promise<{ 
    state: string; 
    pctComplete?: string 
  }> {
    try {
      const response = await axios.get<CloudflareStreamResponse>(
        `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uid}`,
        {
          headers: {
            Authorization: `Bearer ${this.cloudflareApiToken}`,
          },
        },
      );

      if (!response.data.success) {
        throw new NotFoundException('Video not found');
      }

      return response.data.result.status;
    } catch (error) {
      console.error(
        '[StorageService] ❌ Failed to get Cloudflare video status:',
        error,
      );
      throw new InternalServerErrorException('Failed to get video status');
    }
  }
  async getCloudflareVideoDetails(
    uid: string,
  ): Promise<CloudflareStreamResponse['result']> {
    try {
      const response = await axios.get<CloudflareStreamResponse>(
        `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uid}`,
        {
          headers: {
            Authorization: `Bearer ${this.cloudflareApiToken}`,
          },
        },
      );
      if (!response.data.success) {
        throw new NotFoundException('Video not found');
      }
      return response.data.result;
    } catch (error: any) {
      console.error(
        '[StorageService] ❌ Failed to fetch Cloudflare video details:',
        error?.message || error,
      );
      if (error.response?.status === 404) {
        throw new NotFoundException('Video not found');
      }
      throw new InternalServerErrorException('Failed to get video details');
    }
  }
  async deleteFromCloudflare(uid: string): Promise<void> {
    try {
      await axios.delete(
        `https://api.cloudflare.com/client/v4/accounts/${this.cloudflareAccountId}/stream/${uid}`,
        {
          headers: {
            Authorization: `Bearer ${this.cloudflareApiToken}`,
          },
        },
      );
    } catch (error) {
      console.error('[StorageService] ❌ Cloudflare deletion failed:', error);
      throw new InternalServerErrorException('Failed to delete from Cloudflare Stream');
    }
  }
  async getMediaStream(filePath: string, range?: string): Promise<StreamResult | CloudflareSignedUrlResult> {
    const cleanPath = filePath.split('?')[0];
    if (cleanPath.startsWith('cloudflare://')) {
      return this.generateCloudflareSignedUrl(cleanPath)
    }
    if (this.storageMode === 's3' && cleanPath.startsWith('uploads')) {
      return this.getFromS3(cleanPath, range);
    }
    return this.getFromLocal(cleanPath, range);
  }
  async deleteFromS3(key: string): Promise<void> {
    try {
      const bucket = this.configService.get<string>('S3_BUCKET');
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
    } catch (error) {
      console.error('[StorageService] ❌ S3 deletion failed:', error);
    }
  }
  async getProfileImageStreamByUserId(userId: string): Promise<StreamResult> {
    const user = await this.userService.findById(userId);

    if (!user || !user.profileImage) {
      throw new NotFoundException('Profile image not found');
    }
    const filePath = this.extractFilePathFromUrl(user.profileImage);
    return this.getImageStream(filePath);
  }
  private extractFilePathFromUrl(imageUrl: string): string {
    const match = imageUrl.match(/\/([^\/]+)\/images\/(.+)/);
    if (!match) {
      throw new NotFoundException('Invalid image URL format');
    }
    const [, storageId, filename] = match;
    return `uploads/users/${storageId}/images/${filename}`;
  }
  async uploadProfileImage(
    storageId: string,
    file: Multer.File,
  ): Promise<UploadResult> {
    const extension = extname(file.originalname) || extname(file.filename);
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    if (this.storageMode === 's3') {
      return this.uploadToS3(storageId, filename, file);
    } else {
      return this.uploadToLocal(storageId, filename, file);
    }
  }
  private async uploadToS3(
    storageId: string,
    filename: string,
    file: Multer.File,
  ): Promise<UploadResult> {
    const key = `uploads/users/${storageId}/images/${filename}`;
    try {
      const bucket = this.configService.get<string>('S3_BUCKET');
      if (!bucket) {
        throw new InternalServerErrorException('S3_BUCKET not configured');
      }
      
      const body = file.buffer || createReadStream(file.path);
      await this.s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: file.mimetype,
          ACL: 'private',
        }),
      );
      
      if (file.path && existsSync(file.path)) {
        unlinkSync(file.path);
      }
      return {
        url: key,
        filename: key,
        storage: 's3',
      };
    } catch (error) {
      console.error('[StorageService] ❌ S3 upload failed:', error);
      throw new InternalServerErrorException('Failed to upload to S3');
    }
  }

  private uploadToLocal(
    storageId: string,
    filename: string,
    file: Multer.File,
  ): UploadResult {
    const targetPath = join(process.cwd(), 'uploads', 'users', storageId);
    if (!existsSync(targetPath)) {
      mkdirSync(targetPath, { recursive: true });
    }
    const destination = join(targetPath, filename);
    renameSync(file.path, destination);
    return {
      url: `uploads/users/${storageId}/images/${filename}`,
      filename: `uploads/users/${storageId}/images/${filename}`,
      storage: 'local',
    };
  } 
  async getImageStream(filePath: string): Promise<StreamResult> {
    if (this.storageMode === 's3') {
      return this.getFromS3(filePath);
    } else {
      return this.getFromLocal(filePath);
    }
  }
  private async getFromS3(key: string, range?: string): Promise<StreamResult> {
    const bucket = this.configService.get<string>('S3_BUCKET');
    if (!bucket) {
      throw new InternalServerErrorException('S3_BUCKET not configured');
    }
    try {
      const head = await this.s3.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      );
      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
        ...(range && { Range: range }),
      });
      const signedUrl = await getSignedUrl(this.s3, command, {
        expiresIn: 60,
      });
      return await new Promise<StreamResult>((resolve, reject) => {
        https
          .get(signedUrl, (res) => {
            if (res.statusCode !== 200 && res.statusCode !== 206) {
              reject(new NotFoundException('File not found'));
              return;
            }
            const stream = Readable.from(res);
            const contentType = head.ContentType || 'application/octet-stream';
            const contentLength = res.headers['content-length']
              ? parseInt(res.headers['content-length'], 10)
              : head.ContentLength;
            const acceptRanges = res.headers['accept-ranges'];
            const contentRange = res.headers['content-range'];
            resolve({
              stream,
              contentType,
              contentLength,
              acceptRanges,
              contentRange,
              statusCode: res.statusCode,
            });
          })
          .on('error', (err) => {
            reject(
              new InternalServerErrorException(
                `Failed to fetch from S3: ${err.message}`,
              ),
            );
          });
      });
    } catch (error: any) {
      if (error.code === 'NoSuchKey' || error.name === 'NotFound') {
        console.error(
          `[StorageService] ❌ S3 object not found - Bucket: ${bucket}, Key: ${key}`,
        );
        throw new NotFoundException('File not found');
      }
      if (
        error.name === 'CredentialsProviderError' ||
        error.name === 'InvalidAccessKeyId'
      ) {
        console.error(
          '[StorageService] ❌ S3 credentials error:',
          error.message,
        );
        throw new InternalServerErrorException(
          'AWS credentials are invalid or not configured',
        );
      }
      console.error('[StorageService] ❌ S3 fetch failed:', {
        error: error.message,
        code: error.code,
        name: error.name,
        key,
        bucket,
      });
      throw new InternalServerErrorException(
        `Failed to fetch from S3: ${error.message || 'Unknown error'}`,
      );
    }
  }
  private getFromLocal(filePath: string, range?: string): StreamResult {
    const fullPath = join(process.cwd(), filePath);
    if (!existsSync(fullPath)) {
      throw new NotFoundException('File not found');
    }
    const stats = statSync(fullPath);
    const contentType = this.getContentType(filePath);
    if (range && contentType.startsWith('audio/')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
      const chunksize = end - start + 1;
      const stream = createReadStream(fullPath, { start, end });
      return {
        stream,
        contentType,
        contentLength: chunksize,
        acceptRanges: 'bytes',
        contentRange: `bytes ${start}-${end}/${stats.size}`,
        statusCode: 206,
      };
    }
    const stream = createReadStream(fullPath);
    return {
      stream,
      contentType,
      contentLength: stats.size,
      acceptRanges: 'bytes',
    };
  }
  private getContentType(filename: string): string {
    const ext = extname(filename).toLowerCase();
    const types: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.jfif': 'image/jfif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
    };
    return types[ext] || 'application/octet-stream';
  }
  generateImageorvideoToken(
    filePath: string,
    userId?: string,
    ip?: string,
    userAgent?: string,
  ): string {
    const exp = Date.now() + this.tokenExpiry * 1000;
    const payload: TokenPayload = {
      filePath,
      userId,
      ip,
      userAgent,
      exp,
    };
    const data = JSON.stringify(payload);
    const hmac = crypto.createHmac('sha256', this.secret!);
    hmac.update(data);
    const signature = hmac.digest('hex');
    const token = Buffer.from(JSON.stringify({ data, signature })).toString(
      'base64',
    );
    return token;
  }
  verifyImageorvideoToken(
    filePath: string,
    token: string,
    currentIp?: string,
    currentUserAgent?: string,
  ): TokenVerification {
    try {
      const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
      const { data, signature } = decoded;
      const hmac = crypto.createHmac('sha256', this.secret!);
      hmac.update(data);
      const expectedSignature = hmac.digest('hex');
      if (signature !== expectedSignature) {
        return { valid: false, reason: 'Invalid signature' };
      }
      const payload: TokenPayload = JSON.parse(data);
      if (Date.now() > payload.exp) {
        return { valid: false, reason: 'Token expired' };
      }
      if (payload.filePath !== filePath) {
        return { valid: false, reason: 'File path mismatch' };
      }

      if (payload.ip && currentIp && payload.ip !== currentIp) {
        console.warn('[Security] IP mismatch detected', {
          tokenIp: payload.ip,
          currentIp,
        });
      }
      if (
        payload.userAgent &&
        currentUserAgent &&
        payload.userAgent !== currentUserAgent
      ) {
        console.warn('[Security] User-Agent mismatch detected');
      }
      return { valid: true };
    } catch (error) {
      return { valid: false, reason: 'Token parsing failed' };
    }
    }
  async isTokenUsed(token: string): Promise<boolean> {
    return this.usedTokens.has(token);
  }
  async markTokenAsUsed(token: string): Promise<void> {
    this.usedTokens.set(token, Date.now() + this.tokenExpiry * 1000);
  }
  private cleanupUsedTokens(): void {
    const now = Date.now();
    for (const [token, expiry] of this.usedTokens.entries()) {
      if (now > expiry) {
        this.usedTokens.delete(token);
      }
    }
  }
  generateImageUrlWithExpiry(baseUrl: string): { 
    url: string; 
    expiresAt: number 
  } {
    const expiresAt = Date.now() + this.imageExpiry * 1000;
    const urlWithoutExpiry = baseUrl.split('?')[0];
    const url = `${urlWithoutExpiry}?expires=${expiresAt}`;
    return { url, expiresAt };
  }
  verifyImageorvideoUrlExpiry(imageUrl: string): { 
    valid: boolean; 
    reason?: string 
  } {
    try {
      const urlParts = imageUrl.split('?');
      if (urlParts.length < 2) {
        return { valid: true };
      }
      const queryParams = new URLSearchParams(urlParts[1]);
      const expiresParam = queryParams.get('expires');
      
      if (!expiresParam) {
        return { valid: true };
      }
      
      const expiresAt = parseInt(expiresParam, 10);
      if (isNaN(expiresAt)) {
        return { valid: false, reason: 'Invalid expiration timestamp' };
      }
      
      if (Date.now() > expiresAt) {
        return { valid: false, reason: 'Image URL has expired' };
      }
      
      return { valid: true };
    } catch (error) {
      return { valid: false, reason: 'Invalid URL format' };
    }
  }
  generateSecureMediaId(
    filePath: string,
    mediaType: 'image' | 'video' | 'audio' = 'image',
    cloudflareUid?: string,
  ): string {
    const expiresAt = Date.now() + this.imageExpiry * 1000;
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    const data = `${filePath}:${timestamp}:${random}:${mediaType}`;
    const hash = crypto
      .createHmac('sha256', this.secret!)
      .update(data)
      .digest('hex')
      .substring(0, 32);
    const mediaId = `${hash}${timestamp.toString(36)}`;
    this.imageIdMap.set(mediaId, {
      filePath,
      expiresAt,
      mediaType,
      cloudflareUid,
    });
    return mediaId;
  }
  getFilePathFromMediaId(mediaId: string): {
    filePath: string | null;
    valid: boolean;
    reason?: string;
    mediaType?: 'image' | 'video' | 'audio';
    cloudflareUid?: string;
  } {
    const mapping = this.imageIdMap.get(mediaId);
    
    if (!mapping) {
      return { filePath: null, valid: false, reason: 'Invalid media ID' };
    }
    
    if (Date.now() > mapping.expiresAt) {
      this.imageIdMap.delete(mediaId);
      return { filePath: null, valid: false, reason: 'Media ID expired' };
    }
    return {
      filePath: mapping.filePath,
      valid: true,
      mediaType: mapping.mediaType,
      cloudflareUid: mapping.cloudflareUid,
    };
  }
  convertToSecureMediaUrl(
    filePath: string,
    mediaType: 'image' | 'video' | 'audio' = 'image',
  ): string {
    if (!filePath) return '';
    let cleanPath = filePath;
    if (filePath.startsWith('/uploads/')) {
      cleanPath = filePath;
    } else if (filePath.includes('/uploads/')) {
      const parts = filePath.split('/uploads/');
      cleanPath = `/uploads/${parts[1]}`;
    } 
    cleanPath = cleanPath.split('?')[0];
    const mediaId = this.generateSecureMediaId(cleanPath, mediaType);
    const baseUrl = process.env.BACKEND_URL ;
    return `${baseUrl}/api/media/${mediaId}`;
  }
  private cleanupExpiredMediaIds(): void {
    const now = Date.now();
    for (const [mediaId, mapping] of this.imageIdMap.entries()) {
      if (now > mapping.expiresAt) {
        this.imageIdMap.delete(mediaId);
      }
    }
  }
  public async uploadContentMedia(
    storageId: string,
    folder: string,
    file: Multer.File,
  ): Promise<UploadResult> {
    const extension = extname(file.originalname) || extname(file.filename);
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    if (this.storageMode === 's3') {
      return this.uploadToS3Generic(storageId, folder, filename, file);
    } else {
      return this.uploadToLocalGeneric(storageId, folder, filename, file);
    }
  }
  private async uploadToS3Generic(
    storageId: string,
    folder: string,
    filename: string,
    file: Multer.File,
  ): Promise<UploadResult> {
    const key = `uploads/users/${storageId}/${folder}/${filename}`;
    try {
      const bucket = this.configService.get<string>('S3_BUCKET');
      if (!bucket) {
        throw new InternalServerErrorException('S3_BUCKET not configured');
      }
      const body = file.buffer || createReadStream(file.path);
      await this.s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: file.mimetype,
          ACL: 'private',
        }),
      );
      if (file.path && existsSync(file.path)) {
        unlinkSync(file.path);
      }
      return {
        url: `uploads/users/${storageId}/${folder}/${filename}`,
        filename: key,
        storage: 's3',
      };
    } catch (error) {
      console.error('[StorageService] ❌ S3 upload failed:', error);
      throw new InternalServerErrorException('Failed to upload to S3');
    }
  }
  private uploadToLocalGeneric(
    storageId: string,
    folder: string,
    filename: string,
    file: Multer.File,
  ): UploadResult {
    const targetPath = join(
      process.cwd(),
      'uploads',
      'users',
      storageId,
      folder,
    );
    if (!existsSync(targetPath)) {
      mkdirSync(targetPath, { recursive: true });
    }
    const destination = join(targetPath, filename);
    renameSync(file.path, destination);
    return {
      url: `uploads/users/${storageId}/${folder}/${filename}`,
      filename: `uploads/users/${storageId}/${folder}/${filename}`,
      storage: 'local',
    };
  }
}