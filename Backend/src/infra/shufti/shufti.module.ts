import { Module } from '@nestjs/common';
import { ShuftiService } from './shufti.service';
import { ShuftiController } from './shufti.controller';
import { ShuftiWebhookController } from './shufti-webhook.controller';
import { KycReferenceStorageService } from './kyc-reference-storage.service';
import { UserModule } from '../../modules/user/user.module';

@Module({
  imports: [UserModule],
  providers: [ShuftiService, KycReferenceStorageService],
  controllers: [ShuftiController, ShuftiWebhookController],
  exports: [ShuftiService, KycReferenceStorageService],
})
export class ShuftiModule {}

