import { Controller, Post, Get, Body, Req, UnauthorizedException} from '@nestjs/common';
import { UserService } from '../../modules/user/application/user.service';
import { User, UserKycStatus, UserRole, UserStatus } from '../../modules/user/domain/user.entity';
import { KycReferenceStorageService } from './kyc-reference-storage.service';
import type { Request } from 'express';
import * as crypto from 'crypto';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';

@Controller('shufti')
export class ShuftiWebhookController {
  constructor(
    private readonly userService: UserService,
    private readonly kycReferenceStorage: KycReferenceStorageService,
  ) {}
@Post('webhook')
  async handleWebhook(@Body() payload: any, @Req() req: Request) {
    const enableSignatureVerification = process.env.ENABLE_WEBHOOK_SIGNATURE_VERIFICATION === 'true';
    if (enableSignatureVerification) {
      try {
        this.verifyWebhookSignature(req.headers, payload);
      } catch (error: any) {
        console.error('❌ Signature verification failed:', error?.message || error);
        throw error;
      }
    } 
    const event = payload.event || payload.verification_result?.event;
    const reference = payload.reference;
    const declined_reason = payload.declined_reason || payload.verification_result?.declined_reason;
    const declined_codes = payload.declined_codes || payload.verification_result?.declined_codes;
    if (!reference) {
      return { ok: true };
    }
    let currentUser: User | null = null;
    try {
      currentUser = await this.userService.findByKycReferenceId(reference);
    } catch (error: any) {
      console.error(`❌ ERROR finding user by kycReferenceId ${reference}: ${error.message}`, error.stack);
    }
    const email = this.kycReferenceStorage.getEmailByReference(reference);
    const webhookEmail = payload.email; 
    if (!currentUser && email) {
      try {
        currentUser = await this.userService.findByEmail(email);
      } catch (error: any) {
        console.error(`❌ ERROR finding user by email (storage) ${email}: ${error.message}`, error.stack);
      }
    }
    if (!currentUser && webhookEmail && webhookEmail !== email) {
      try {
        currentUser = await this.userService.findByEmail(webhookEmail);
      } catch (error: any) {
        console.error(`❌ ERROR finding user by email (webhook) ${webhookEmail}: ${error.message}`, error.stack);
      }
    }

    if (!currentUser && !email) {
      const extractedEmail = reference.startsWith('KYC_') && !reference.includes('-')
        ? reference.replace('KYC_', '')
        : null;
      
      if (extractedEmail && extractedEmail.includes('@')) {
        // Old format: KYC_email@example.com
        try {
          currentUser = await this.userService.findByEmail(extractedEmail);
        } catch (error: any) {
          console.error(`Error finding user by extracted email ${extractedEmail}: ${error.message}`);
        }
      }
    }

    if (!currentUser) {
      console.error(
        `❌❌❌ USER NOT FOUND - Cannot update KYC status! ` +
        `Reference: ${reference}, Event: ${event}, ` +
        `Email from storage: ${email || 'none'}, ` +
        `Email from webhook: ${webhookEmail || 'none'}`,
      );
      console.error(
        `⚠️  ACTION REQUIRED: Check if user exists in database with kyc_reference_id = "${reference}" ` +
        `OR email = "${email || webhookEmail || 'N/A'}"`,
      );
    }
    const userEmail = currentUser?.email || email;
    if (event === 'verification.accepted') {
      this.kycReferenceStorage.updateStatus(reference, 'verified');
    } else if (event === 'verification.declined') {
      this.kycReferenceStorage.updateStatus(reference, 'rejected');
    } else if (event === 'request.timeout') {
      this.kycReferenceStorage.updateStatus(reference, 'timeout');
    } else if (event === 'verification.cancelled') {
      this.kycReferenceStorage.updateStatus(reference, 'cancelled');
    } else if (event === 'request.pending' || event === 'review.pending') {
      this.kycReferenceStorage.updateStatus(reference, 'pending');
    }

    if (currentUser) {
      if (currentUser.kycReferenceId !== reference) {
        try {
          await this.userService.updateKycReferenceId(currentUser.id, reference);
          const refreshedUser = await this.userService.findById(currentUser.id);
          if (refreshedUser) {
            currentUser = refreshedUser;
          }
        } catch (error: any) {
          console.error(
            `❌ Failed to update kyc_reference_id for user ${currentUser.id}: ${error.message}`,
            error.stack,
          );
        }
      }
      if (event === 'verification.accepted') {
        if (currentUser.kycStatus !== UserKycStatus.VERIFIED) {
          try {
            await this.userService.updateKycStatus(currentUser.id, UserKycStatus.VERIFIED);
          } catch (error: any) {
            console.error(
              `❌ FAILED: Update KYC status to VERIFIED for user ${currentUser.id}: ${error.message}`,
              error.stack,
            );
          }
        } 
      } else if (event === 'verification.declined') {
        if (currentUser.kycStatus !== UserKycStatus.REJECTED) {
          try {
            await this.userService.updateKycStatus(currentUser.id, UserKycStatus.REJECTED);
          } catch (error: any) {
            console.error(
              `Failed to update KYC status to REJECTED for user ${currentUser.id}: ${error.message}`,
              error.stack,
            );
          }
        }
      } else if (event === 'request.pending' || event === 'review.pending') {
        if (currentUser.kycStatus !== UserKycStatus.PENDING) {
          try {
            await this.userService.updateKycStatus(currentUser.id, UserKycStatus.PENDING);
          } catch (error: any) {
            console.error(
              `Failed to update KYC status to PENDING for user ${currentUser.id}: ${error.message}`,
              error.stack,
            );
          }
        }
      }
    } else if (event === 'verification.accepted' && userEmail) {
      const referenceData = this.kycReferenceStorage.getReference(reference);
      const userData = referenceData?.userData;

      if (userData && userData.password) {
        try {
          const hashedPassword = userData.password.startsWith('$2')
            ? userData.password
            : await bcrypt.hash(userData.password, 10);

          let referralCode: string | null = null;
          try {
            while (true) {
              const candidate = randomBytes(4).toString('hex');
              const existing = await this.userService.findByReferralCode(candidate).catch(() => null);
              if (!existing) {
                referralCode = candidate;
                break;
              }
            }
          } catch (error) {
            referralCode = null;
          }

          const newUser = await this.userService.createUser({
            email: userEmail,
            password: hashedPassword,
            firstName: userData.firstName || null,
            lastName: userData.lastName || null,
            role: (userData.role as UserRole) || UserRole.USER,
            username: userData.username || null,
            walletAddress: userData.walletAddress || null,
            networkType: userData.networkType || null,
            referredBy: userData.referredBy || null,
            termsAccepted: userData.termsAccepted || false,
            kycReferenceId: reference,
            referralCode,
            status: UserStatus.ACTIVE,
          });


          await this.userService.updateKycStatus(newUser.id, UserKycStatus.VERIFIED);

        } catch (error: any) {
          console.error(
            `Failed to auto-create user for ${userEmail} after KYC verification: ${error.message}`,
          );
        }
      }
    }

    return { ok: true };
  }
  private verifyWebhookSignature(headers: any, body: any): void {
    const spSignature = headers['signature'] || headers['sp_signature'];
    const rawBody = JSON.stringify(body);
    const secretKey = process.env.SHUFTI_SECRET_KEY;
    if (!secretKey) {
      throw new UnauthorizedException('SHUFTI_SECRET_KEY not configured');
    }
    const hashedSecret = crypto
      .createHash('sha256')
      .update(secretKey)
      .digest('hex');

    const calculated = crypto
      .createHash('sha256')
      .update(rawBody + hashedSecret)
      .digest('hex');

    if (spSignature !== calculated) {
      throw new UnauthorizedException('Invalid Shufti webhook signature');
    }
  }
}

