import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Repository, LessThanOrEqual, In } from 'typeorm';
import { Subscription } from '../domain/subscription.entity';
@Injectable()
export class SubscriptionExpirationService {

  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleExpiredSubscriptions() {

    try {
      const now = new Date();
      const expiredSubscriptions = await this.subscriptionRepo.find({
        where: {
          status: 'active',
          endDate: LessThanOrEqual(now),
        },
      });
      if (expiredSubscriptions.length === 0) {
        return;
      }
      const subscriptionIds = expiredSubscriptions.map((s) => s.id);
      const updateResult = await this.subscriptionRepo.update(
        {
          id: In(subscriptionIds),
        },
        {
          status: 'expired',
        },
      );

    } catch (error) {
      console.error(`Error during subscription expiration check: ${error instanceof Error ? error.message : 'Unknown error'}`, error instanceof Error ? error.stack : undefined);
    }
  }
  async expireSubscriptionsManually(): Promise<number> {    
    const now = new Date();
    const expiredSubscriptions = await this.subscriptionRepo.find({
      where: {
        status: 'active',
        endDate: LessThanOrEqual(now),
      },
    });

    if (expiredSubscriptions.length === 0) {
      return 0;
    }
    const subscriptionIds = expiredSubscriptions.map((s) => s.id);
    const updateResult = await this.subscriptionRepo.update(
      {
        id: In(subscriptionIds),
      },
      {
        status: 'expired',
      },
    );
    return updateResult.affected || 0;
  }
}

