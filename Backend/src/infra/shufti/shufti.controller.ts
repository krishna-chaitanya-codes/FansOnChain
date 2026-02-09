import { Controller, Post, Get, Query, Body, UploadedFiles, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { UserService } from '../../modules/user/application/user.service';
import { UserKycStatus } from '../../modules/user/domain/user.entity';
import { ShuftiService } from './shufti.service';
import { KycReferenceStorageService } from './kyc-reference-storage.service';
import type { Request } from 'express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import type { StorageEngine } from 'multer';
import type { Multer } from 'multer';

type UploadedFileInfo = {
  path: string;
  originalname: string;
};

type KycUploadFiles = {
  documentImage?: UploadedFileInfo[];
  selfieImage?: UploadedFileInfo[];
};

type MulterIncomingFile = UploadedFileInfo & {
  originalname: string;
};
const kycUploadStorage: StorageEngine = diskStorage({
  destination: (
    _req: Request,
    _file: MulterIncomingFile,
    cb: (error: Error | null, destination: string) => void,
  ) => {
    const uploadPath = join(process.cwd(), 'uploads', 'tmp');
    if (!existsSync(uploadPath)) {
      mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (
    _req: Request,
    file: MulterIncomingFile,
    cb: (error: Error | null, filename: string) => void,
  ) => {
    const uniqueName = `${Date.now()}-${Math.round(
      Math.random() * 1e9,
    )}${extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});
@Controller('kyc')
export class ShuftiController {
  constructor(
    private readonly userService: UserService,
    private readonly shuftiService: ShuftiService,
    private readonly kycReferenceStorage: KycReferenceStorageService,
  ) {}
  
  @Post('submit')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'documentImage', maxCount: 1 },
        { name: 'selfieImage', maxCount: 1 },
      ],
      {
        storage: kycUploadStorage,
      },
    ),
  )
  async submitKyc(
    @UploadedFiles() files: KycUploadFiles,
    @Body('userId') userId: string,
    @Body('country') country: string,
    @Body('documentType') documentType?: string,
  ) {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new BadRequestException('User not found');
    }
    if (!country) {
      throw new BadRequestException('Country is required');
    }
    const documentFile = files?.documentImage?.[0];
    const selfieFile = files?.selfieImage?.[0];
    if (!documentFile) {
      throw new BadRequestException('Document image is required');
    }
    if (!selfieFile) {
      throw new BadRequestException('Selfie image is required');
    }
    try {
      const kyc = await this.shuftiService.startFaceAndDocumentKyc(
        user.email,
        country,
        documentFile as Multer.File,
        selfieFile as Multer.File,
        undefined, 
        user.role, 
      );
      if (kyc.reference) {
        this.kycReferenceStorage.storeReference(kyc.reference, user.email);
      }
      if (kyc.reference) {
        await this.userService.updateKycReferenceId(userId, kyc.reference);
      }
      return {
        success: true,
        verificationUrl: kyc.verification_url,
        reference: kyc.reference,
        message: 'KYC verification submitted successfully',
      };
    } catch (error: any) {
      throw new BadRequestException(
        error.message || 'Failed to submit KYC verification',
      );
    }
  }
  @Get('start-kyc')
  async startKyc(
    @Query('country') country: string,
    @Query('email') email: string,
    @Query('redirectUrl') redirectUrl?: string,
    @Query('role') role?: string,
  ) {
    if (!country) {
      throw new BadRequestException('Country is required');
    }
    if (!email) {
      throw new BadRequestException('Email is required');
    }
    let userRole = role;
    if (!userRole) {
      try {
        const user = await this.userService.findByEmail(email);
        if (user) {
          userRole = user.role;
        }
      } catch (error) {
      }
    }
    const kyc = await this.shuftiService.startFaceAndDocumentKyc(
      email,
      country,
      undefined, 
      undefined, 
      redirectUrl, 
      userRole, 
    );
    this.kycReferenceStorage.storeReference(kyc.reference, email);
    try {
      const user = await this.userService.findByEmail(email);
      if (user && kyc.reference) {
        await this.userService.updateKycReferenceId(user.id, kyc.reference);
      }
    } catch (error) {
      console.error('user not found in db', error);
    }

    return {
      success: true,
      verificationUrl: kyc.verification_url,
      reference: kyc.reference, 
      message: 'KYC verification started successfully',
    };
  }
  @Post('store-data')
  async storePreSignupData(
    @Body('reference') reference: string,
    @Body('firstName') firstName?: string,
    @Body('lastName') lastName?: string,
    @Body('username') username?: string,
    @Body('walletAddress') walletAddress?: string,
    @Body('networkType') networkType?: string,
    @Body('role') role?: string,
    @Body('password') password?: string, 
    @Body('referredBy') referredBy?: string,
    @Body('termsAccepted') termsAccepted?: boolean,
    @Body('country') country?: string,
  ) {
    if (!reference) {
      throw new BadRequestException('Reference is required');
    }
    const refData = this.kycReferenceStorage.getReference(reference);
    if (!refData) {
      throw new BadRequestException('Invalid KYC reference. Please start KYC first.');
    }
    this.kycReferenceStorage.storeUserData(reference, {
      firstName,
      lastName,
      username,
      walletAddress,
      networkType,
      role: role as any,
      password, 
      referredBy,
      termsAccepted,
      country,
    });
    return {
      success: true,
      message: 'User data stored successfully. Account will be created automatically when KYC is verified.',
      reference,
    };
  }
  @Get('stored-data')
  async getStoredData(@Query('reference') reference: string) {
    if (!reference) {
      throw new BadRequestException('Reference is required');
    }
    const refData = this.kycReferenceStorage.getReference(reference);
    if (!refData) {
      throw new BadRequestException('Reference not found');
    }
    return {
      email: refData.email,
      status: refData.status,
      hasUserData: !!refData.userData,
      userData: refData.userData ? {
        firstName: refData.userData.firstName,
        lastName: refData.userData.lastName,
        username: refData.userData.username,
        role: refData.userData.role,
      } : null,
    };
  }
  @Get('status')
  async getKycStatus(@Query('reference') reference: string) {
    if (!reference) {
      throw new BadRequestException('Reference is required');
    }
    const kycReference = reference;
    const statusResponse = await this.shuftiService.checkKycStatus(kycReference);
    if (!statusResponse) {
      throw new BadRequestException('Failed to retrieve KYC status from Shufti');
    }
    const event = statusResponse.event;
    let status: 'pending' | 'verified' | 'rejected' | 'timeout' | 'cancelled' | 'unknown' = 'unknown';
    if (event === 'verification.accepted') {
      status = 'verified';
    } else if (event === 'verification.declined') {
      status = 'rejected';
    } else if (event === 'request.pending' || event === 'review.pending') {
      status = 'pending';
    } else if (event === 'request.timeout') {
      status = 'timeout';
    } else if (event === 'verification.cancelled') {
      status = 'cancelled';
    }
    const refData = this.kycReferenceStorage.getReference(kycReference);
    if (refData?.status) {
      if (refData.status === 'verified') status = 'verified';
      else if (refData.status === 'rejected') status = 'rejected';
      else if (refData.status === 'timeout') status = 'timeout';
      else if (refData.status === 'cancelled') status = 'cancelled';
      else if (refData.status === 'pending') status = 'pending';
    }
    return {
      status,
      event,
      reference: statusResponse.reference || kycReference,
      declined_reason: statusResponse.declined_reason || statusResponse.verification_result?.declined_reason,
      declined_codes: statusResponse.declined_codes || statusResponse.services_declined_codes,
      ...statusResponse, 
    };
  }

  @Get('sync-status')
  async syncKycStatus(@Query('reference') reference: string) {
    if (!reference) {
      throw new BadRequestException('Reference is required');
    }
    const user = await this.userService.findByKycReferenceId(reference);
    
    if (!user) {
      throw new BadRequestException(`No user found with KYC reference: ${reference}`);
    }
    const statusResponse = await this.shuftiService.checkKycStatus(reference);

    if (!statusResponse) {
      throw new BadRequestException('Failed to retrieve KYC status from Shufti');
    }
    const event = statusResponse.event;
    let newStatus: 'pending' | 'verified' | 'rejected' | 'timeout' | 'cancelled' | 'unknown' = 'unknown';
    if (event === 'verification.accepted') {
      newStatus = 'verified';
      await this.userService.updateKycStatus(user.id, UserKycStatus.VERIFIED);
    } else if (event === 'verification.declined') {
      newStatus = 'rejected';
      await this.userService.updateKycStatus(user.id, UserKycStatus.REJECTED);
    } else if (event === 'request.pending' || event === 'review.pending') {
      newStatus = 'pending';
      await this.userService.updateKycStatus(user.id, UserKycStatus.PENDING);
    } else if (event === 'request.timeout') {
      newStatus = 'timeout';
      await this.userService.updateKycStatus(user.id, UserKycStatus.PENDING);
    } else if (event === 'verification.cancelled') {
      newStatus = 'cancelled';
      await this.userService.updateKycStatus(user.id, UserKycStatus.PENDING);
    }
    if (newStatus !== 'unknown') {
      this.kycReferenceStorage.updateStatus(reference, newStatus);
    }

    return {
      success: true,
      message: 'KYC status synced successfully',
      userId: user.id,
      email: user.email,
      previousStatus: user.kycStatus,
      newStatus,
      event,
      reference,
      declined_reason: statusResponse.declined_reason || statusResponse.verification_result?.declined_reason,
      declined_codes: statusResponse.declined_codes || statusResponse.services_declined_codes,
    };
  }
}

