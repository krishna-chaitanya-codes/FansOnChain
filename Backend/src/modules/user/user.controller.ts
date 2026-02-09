import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Patch,
  Query,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { UserService } from './application/user.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type { Response, Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import type { Multer } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { EditProfileDto } from './dto/edit-profile.dto';
import { UpdateWalletAddressDto } from './dto/update-wallet-address.dto';
import { Throttle } from '@nestjs/throttler';
import { StorageService } from 'src/storage/application/storage.service';
 import { ConfigService } from '@nestjs/config';
@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(
     private readonly configService: ConfigService,
     private readonly userService: UserService,
    private readonly storageService: StorageService,
  ) { }
 
  @Get('me')
  async getProfile(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.userService.getProfile(jwt.sub);
  }
 
@Get('token/user/profileimage')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  async getImageToken(
    @Query() query: { userId: string },
    @Req() req: Request
  ) {
    const jwt = req.user as JwtPayload;
   
    let targetUser: any;
    if (query.userId) {
      targetUser = await this.userService.findById(query.userId);
      if (!targetUser || !targetUser.profileImage) {
        throw new NotFoundException('Profile image not found');
      }
    } else {
      targetUser = await this.userService.findById(jwt.sub);
      if (!targetUser || !targetUser?.profileImage) {
        throw new NotFoundException('Profile image not found');
      }
    }
 
    const parts = targetUser.profileImage.split('/').filter(part => part.length > 0);
    const imagesIndex = parts.indexOf('images');
   
    if (imagesIndex === -1 || imagesIndex === 0) {
      throw new InternalServerErrorException('Invalid profile image URL');
    }
 
    const storageId = parts[imagesIndex - 1];
    const filename = parts.slice(imagesIndex + 1).join('/');
   
    // Remove query parameters from filename if present
    const cleanFilename = filename.split('?')[0];
   
    if (!storageId || !cleanFilename) {
      throw new InternalServerErrorException('Invalid profile image URL');
    }
   
    const filePath = `uploads/users/${storageId}/images/${cleanFilename}`;
    const clientIp = this.getClientIp(req);
    const userAgent = req.headers['user-agent'] || '';
   
    const token = this.storageService.generateImageorvideoToken(
      filePath,
      query.userId || jwt.sub,
      clientIp,
      userAgent
    );
    
    const secureImageUrl = this.storageService.convertToSecureMediaUrl(
      targetUser.profileImage,
      'image'
    );
    return {
      token,
      expiresIn: 60,
      imageUrl: secureImageUrl,
      expiresAt: Date.now() + (60 * 1000)
    };
  }
 
  @Get('user/profileimage')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  async getUserProfileImage(
    @Query() query: { userId: string },
    @Req() req: Request,
    @Headers('referer') referer: string,
    @Headers('x-image-token') token: string,
    @Headers('user-agent') userAgent: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const jwt = req.user as JwtPayload;
    const clientIp = this.getClientIp(req);
 
    const allowedOrigins = [
      process.env.FRONTEND_URL,
    ].filter((origin): origin is string => Boolean(origin));
 
    if (!referer || !allowedOrigins.some((origin) => referer.startsWith(origin))) {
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
      throw new ForbiddenException('Image token required');
    }
    let targetUser: any;
    if (query.userId) {
      targetUser = await this.userService.findById(query.userId);
      if (!targetUser || !targetUser.profileImage) {
        throw new NotFoundException('Profile image not found');
      }
    } else {
      targetUser = await this.userService.findById(jwt.sub);
      if (!targetUser || !targetUser.profileImage) {
        throw new NotFoundException('Profile image not found');
      }
    }
    const imageUrlExpiryCheck = this.storageService.verifyImageorvideoUrlExpiry(targetUser.profileImage);
    if (!imageUrlExpiryCheck.valid) {
      throw new ForbiddenException(`Image URL expired: ${imageUrlExpiryCheck.reason}`);
    }
    const parts = targetUser.profileImage.split('/').filter(part => part.length > 0);
    const imagesIndex = parts.indexOf('images');

    if (imagesIndex === -1 || imagesIndex === 0) {
      throw new NotFoundException('Invalid profile image');
    }
    const storageId = parts[imagesIndex - 1];
    const filename = parts.slice(imagesIndex + 1).join('/');
    const cleanFilename = filename.split('?')[0];

    if (!storageId || !cleanFilename) {
      throw new NotFoundException('Invalid profile image');
    }
    const filePath = `uploads/users/${storageId}/images/${cleanFilename}`;
    const verification = this.storageService.verifyImageorvideoToken(
      filePath,
      token,
      clientIp,
      userAgent
    );
    if (!verification.valid) {
      throw new ForbiddenException(`Token validation failed: ${verification.reason}`);
    }
 
    const isUsed = await this.storageService.isTokenUsed(token);
    if (isUsed) {
      throw new ForbiddenException('Token has already been used');
    }
    await this.storageService.markTokenAsUsed(token);
    try {
      const { stream, contentType, contentLength } =
        await this.storageService.getImageStream(filePath);
      res.set({
        'Content-Type': contentType,
        'Content-Length': contentLength,
        'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': "default-src 'none'; img-src 'self'",
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Content-Disposition': 'inline',
        'Access-Control-Allow-Origin': this.configService.get('FRONTEND_URL') ,
        'Access-Control-Allow-Credentials': 'true',
        'Vary': 'Referer, User-Agent, Authorization',
      });
      return new StreamableFile(stream);
    } catch (error) {
      throw new NotFoundException('Failed to load image');
    }
  }

  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const ips = (forwarded as string).split(',');
      return ips[0].trim();
    }
   
    return req.ip ||
           req.socket.remoteAddress ||
           'unknown';
  }
  @Patch('me')
  @UseInterceptors(
    FileInterceptor('profileImage', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const tmp = join(process.cwd(), 'uploads', 'tmp');
          if (!existsSync(tmp)) mkdirSync(tmp, { recursive: true });
          cb(null, tmp);
        },
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(
            file.originalname,
          )}`;
          cb(null, unique);
        },
      }),
      fileFilter: (_req, file, cb) => { 
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return cb(new Error('Only image files are allowed'), false);
        }
        cb(null, true);
      },
    }),
  )
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false }))
  async editProfile(
    @Req() req: Request,
    @Body() body: EditProfileDto,
    @UploadedFile() profileImage?: Multer.File,
  ) {
    const jwt = req.user as JwtPayload;
    return this.userService.editProfile(jwt.sub, body, profileImage);
  }
 
  @Patch('wallet-address')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }))
  async updateWalletAddress(@Req() req: Request, @Body() body: UpdateWalletAddressDto) {
    const jwt = req.user as JwtPayload;
    return this.userService.updateWalletAddress(jwt.sub, body);
  }
}