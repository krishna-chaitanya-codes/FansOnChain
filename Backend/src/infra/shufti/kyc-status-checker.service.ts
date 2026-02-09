import { Injectable } from '@nestjs/common';
import { ShuftiService } from './shufti.service';
import { UserService } from '../../modules/user/application/user.service';
import { UserKycStatus } from '../../modules/user/domain/user.entity';

@Injectable()
export class KycStatusCheckerService {
  private isProcessing = false;

  constructor(
    private readonly shuftiService: ShuftiService,
    private readonly userService: UserService,
  ) {}
  async checkPendingKycStatus() {
    if (this.isProcessing) {
      return;
    }
    this.isProcessing = true;

    try {
      const pendingUsers = await this.userService.findPendingKycUsers();
      if (pendingUsers.length === 0) {
        return;
      }
      let updatedCount = 0;
      let errorCount = 0;
      for (const user of pendingUsers) {
        try {
          const reference = `KYC_USER_${user.id}`;
          const statusResponse = await this.shuftiService.checkKycStatus(reference);
          if (!statusResponse) {
            errorCount++;
            continue;
          }
          const event = statusResponse.event;
          if (event === 'verification.accepted') {
            await this.userService.updateKycStatus(
              user.id,
              UserKycStatus.VERIFIED,
            );
            updatedCount++;
          } else if (event === 'verification.declined') {
            await this.userService.updateKycStatus(
              user.id,
              UserKycStatus.REJECTED,
            );
            updatedCount++;
          }
          await this.delay(500);
        } catch (error: any) {
          errorCount++;
        }
      }
    } catch (error: any) {
      console.error(`Error in KYC status check: ${error.message}`, error.stack);
    } finally {
      this.isProcessing = false;
    }
  }
  async triggerManualCheck() {
    
    await this.checkPendingKycStatus();
  }
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

