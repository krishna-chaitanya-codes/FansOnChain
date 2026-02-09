import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailService } from './application/email.service';
import { ContactService } from './application/contact.service';
import { ContactController } from './infra/contact.controller';

@Module({
  imports: [ConfigModule],
  providers: [EmailService, ContactService],
  controllers: [ContactController],
  exports: [EmailService],
})
export class EmailModule {}

