
import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { StorageService } from './application/storage.service';
import { UserModule } from 'src/modules/user/user.module';

@Module({
  imports: [ConfigModule, forwardRef(() => UserModule)],
  providers: [StorageService],
  exports: [StorageService], // Export so UserModule can use it
})
export class StorageModule {}